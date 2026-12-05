"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { profile } from "@/content/profile";
import { track } from "@/lib/analytics";
import { siteUrl } from "@/lib/site";
import { FINAL_STAGE, type PreviewMessage, type StudioMessage } from "./bridge";
import { answer, PLAN, PROMPT, SCRIPT, SUGGESTIONS, type Verb } from "./script";

type Entry =
  | { id: number; kind: "user"; text: string }
  | { id: number; kind: "say"; text: string; shown: number }
  | { id: number; kind: "plan" }
  | { id: number; kind: "tool"; verb: Verb; target: string; note?: string; diff?: [number, number]; busy: boolean };

/** intro: chỉ có ô chat ở giữa, chờ người xem gửi. running: agent đang dựng. done: dựng xong, hỏi tiếp được. */
type Phase = "idle" | "intro" | "running" | "done";

/** Màn splash hiện ít nhất chừng này (ms) để người xem kịp đọc, và tối đa chừng này nếu preview tải chậm. */
const SPLASH_MIN_MS = 1600;
const SPLASH_MAX_MS = 8000;
/** Màn mở đầu: gõ xong prompt thì chờ chừng này (ms) rồi tự gửi. */
const AUTO_SEND_MS = 1100;
/** Thời gian màn splash mờ đi. */
const SPLASH_FADE_MS = 650;

/** Dòng trạng thái trên màn splash theo tiến độ tải. */
function bootLine(p: number) {
  if (p < 0.3) return "Nạp thông tin cá nhân";
  if (p < 0.6) return "Khởi động khung preview";
  if (p < 0.97) return "Chuẩn bị agent";
  return "Sẵn sàng";
}
const sleep = (ms: number) => new Promise<void>((resolve) => window.setTimeout(resolve, ms));

/** Toàn bộ phiên làm việc ở trạng thái đã xong, dùng khi bỏ qua phần mô phỏng. */
function finishedFeed(): Entry[] {
  const feed: Entry[] = [{ id: 0, kind: "user", text: PROMPT }];
  SCRIPT.forEach((a, i) => {
    const id = i + 1;
    if (a.kind === "say") feed.push({ id, kind: "say", text: a.text, shown: a.text.length });
    else if (a.kind === "plan") feed.push({ id, kind: "plan" });
    else feed.push({ id, kind: "tool", verb: a.verb, target: a.target, note: a.note, diff: a.diff, busy: false });
  });
  return feed;
}

const VERB_LABEL: Record<Verb, string> = { Read: "Đọc", Write: "Tạo", Edit: "Sửa", Bash: "Chạy" };

function VerbIcon({ verb }: { verb: Verb }) {
  const d =
    verb === "Read"
      ? "M4 5.5h6a3 3 0 0 1 2 1 3 3 0 0 1 2-1h6v13h-6a3 3 0 0 0-2 1 3 3 0 0 0-2-1H4v-13ZM12 6.5v13"
      : verb === "Bash"
        ? "m5 8 4 4-4 4M12 16h7"
        : verb === "Edit"
          ? "m4 20 1-4L16 5l3 3L8 19l-4 1ZM14 7l3 3"
          : "M7 3.5h7l4 4v13H7v-17ZM14 3.5v4h4M12.5 11v6M9.5 14h6";
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={d} />
    </svg>
  );
}

/** Trang chủ: bên trái là phiên chat với agent, bên phải là preview trang hồ sơ đang được dựng. */
export function Studio() {
  const [feed, setFeed] = useState<Entry[]>([]);
  const [stage, setStage] = useState(0);
  const [phase, setPhase] = useState<Phase>("idle");
  const [draft, setDraft] = useState("");
  const [device, setDevice] = useState<"desktop" | "mobile">("desktop");
  const [frameReady, setFrameReady] = useState(false);
  const [boot, setBoot] = useState<"loading" | "leaving" | "done">("loading");
  const [progress, setProgress] = useState(0);
  /** Đã rời màn mở đầu: bật hiệu ứng preview trượt vào. */
  const [entered, setEntered] = useState(false);

  const frameRef = useRef<HTMLIFrameElement>(null);
  const boxRef = useRef<HTMLDivElement>(null);
  const appRef = useRef<HTMLDivElement>(null);
  /** Xem preview toàn màn hình: ẩn khung chat và thanh địa chỉ. */
  const [full, setFull] = useState(false);
  const feedRef = useRef<HTMLDivElement>(null);
  const runRef = useRef(0);
  const idRef = useRef(1000);
  const stageRef = useRef(0);
  const readyRef = useRef(false);

  const post = useCallback((msg: StudioMessage) => {
    if (readyRef.current) frameRef.current?.contentWindow?.postMessage(msg, window.location.origin);
  }, []);

  const goStage = useCallback(
    (next: number, instant = false) => {
      stageRef.current = next;
      setStage(next);
      post({ source: "anhdt-studio", type: "build", stage: next, instant });
    },
    [post],
  );

  const finish = useCallback(() => {
    runRef.current += 1;
    setFeed(finishedFeed());
    setDraft("");
    setPhase("done");
    goStage(FINAL_STAGE, true);
  }, [goStage]);

  /** Chạy phiên agent. Có prompt (người xem vừa gửi ở màn mở đầu) thì dùng luôn, không thì tự gõ prompt mặc định. */
  const run = useCallback(async (sent?: string) => {
    const me = ++runRef.current;
    const alive = () => runRef.current === me;
    const patch = (id: number, change: Partial<Entry>) =>
      setFeed((f) => f.map((e) => (e.id === id ? ({ ...e, ...change } as Entry) : e)));

    setFeed([]);
    setPhase("running");
    goStage(0, true);

    setDraft("");
    if (!sent) {
      // Chạy lại: gõ sẵn prompt mặc định vào ô nhập rồi gửi.
      await sleep(500);
      for (let i = 1; i <= PROMPT.length; i++) {
        if (!alive()) return;
        setDraft(PROMPT.slice(0, i));
        await sleep(22);
      }
      await sleep(450);
      if (!alive()) return;
      setDraft("");
    }
    setFeed([{ id: 0, kind: "user", text: sent ?? PROMPT }]);
    await sleep(sent ? 900 : 600);

    for (let i = 0; i < SCRIPT.length; i++) {
      if (!alive()) return;
      const a = SCRIPT[i];
      const id = i + 1;
      if (a.kind === "say") {
        setFeed((f) => [...f, { id, kind: "say", text: a.text, shown: 0 }]);
        for (let c = 3; c < a.text.length + 3; c += 3) {
          await sleep(24);
          if (!alive()) return;
          patch(id, { shown: Math.min(c, a.text.length) });
        }
        await sleep(350);
      } else if (a.kind === "plan") {
        setFeed((f) => [...f, { id, kind: "plan" }]);
        await sleep(900);
      } else {
        setFeed((f) => [...f, { id, kind: "tool", verb: a.verb, target: a.target, note: a.note, diff: a.diff, busy: true }]);
        await sleep(a.ms);
        if (!alive()) return;
        patch(id, { busy: false });
        if (a.stage) goStage(a.stage);
        // Chờ preview hiện xong phần mới rồi mới sang việc kế tiếp.
        await sleep(a.hold ?? (a.stage ? 1500 : 350));
      }
    }
    if (!alive()) return;
    setPhase("done");
  }, [goStage]);

  /** Gửi ở màn mở đầu: chuyển sang giao diện chat + preview và cho agent bắt đầu dựng. */
  const start = useCallback(
    (text: string) => {
      const prompt = text.trim() || PROMPT;
      track("studio-start", { edited: prompt === PROMPT ? 0 : 1 });
      setEntered(true);
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) finish();
      else void run(prompt);
    },
    [finish, run],
  );

  /**
   * Màn mở đầu: gõ prompt mặc định vào ô chat ở giữa rồi tự gửi sau AUTO_SEND_MS.
   * Nếu người xem tự sửa prompt (runRef đổi) thì dừng, chờ họ nhấn Enter.
   */
  const intro = useCallback(async () => {
    const me = ++runRef.current;
    setFeed([]);
    setPhase("intro");
    goStage(0, true);
    setDraft("");
    if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      await sleep(450);
      for (let i = 1; i <= PROMPT.length; i++) {
        if (runRef.current !== me) return;
        setDraft(PROMPT.slice(0, i));
        await sleep(28);
      }
    } else {
      setDraft(PROMPT);
    }
    await sleep(AUTO_SEND_MS);
    if (runRef.current === me) start(PROMPT);
  }, [goStage, start]);


  // Màn splash: chờ font và khung preview tải xong (tối thiểu SPLASH_MIN_MS, tối đa SPLASH_MAX_MS) rồi mờ đi.
  useEffect(() => {
    const t0 = performance.now();
    let fonts = false;
    let p = 0;
    let fade = 0;
    void document.fonts?.ready.then(() => (fonts = true));
    const tick = window.setInterval(() => {
      const elapsed = performance.now() - t0;
      const ready = (fonts && readyRef.current && elapsed >= SPLASH_MIN_MS) || elapsed >= SPLASH_MAX_MS;
      // Chưa xong thì thanh tiến độ chạy chậm dần về 90%, xong rồi mới chạy nốt tới 100%.
      p += ((ready ? 1 : 0.9) - p) * (ready ? 0.25 : 0.045);
      if (ready && p > 0.995) {
        p = 1;
        window.clearInterval(tick);
        setBoot("leaving");
        fade = window.setTimeout(() => setBoot("done"), SPLASH_FADE_MS);
      }
      setProgress(p);
    }, 40);
    return () => {
      window.clearInterval(tick);
      window.clearTimeout(fade);
    };
  }, []);

  // Tải xong: hiện màn mở đầu, chỉ có ô chat ở giữa với prompt mặc định gõ sẵn.
  const booted = boot !== "loading";
  useEffect(() => {
    if (!booted) return;
    // Bắt đầu ở lượt sau để không đổi state ngay trong effect.
    const start = window.setTimeout(() => void intro(), 0);
    return () => {
      window.clearTimeout(start);
      runRef.current += 1;
    };
  }, [booted, intro]);

  // Trang hồ sơ trong iframe báo đã sẵn sàng: gửi lại bước hiện tại.
  useEffect(() => {
    const onMessage = (e: MessageEvent<PreviewMessage>) => {
      if (e.origin !== window.location.origin || e.data?.source !== "anhdt-preview") return;
      if (e.source !== frameRef.current?.contentWindow) return;
      readyRef.current = true;
      setFrameReady(true);
      post({ source: "anhdt-studio", type: "build", stage: stageRef.current, instant: true });
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [post]);

  /** Bật/tắt toàn màn hình. Trình duyệt hỗ trợ thì phóng luôn cả cửa sổ, không thì chỉ phủ kín trang (iPhone). */
  const toggleFull = useCallback((on: boolean) => {
    setFull(on);
    if (on) {
      track("studio-fullscreen");
      void appRef.current?.requestFullscreen?.()?.catch(() => {});
    } else if (document.fullscreenElement) {
      void document.exitFullscreen().catch(() => {});
    }
  }, []);

  // Thoát toàn màn hình bằng Esc, hoặc khi trình duyệt tự thoát chế độ toàn màn hình.
  useEffect(() => {
    if (!full) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") toggleFull(false);
    };
    const onChange = () => {
      if (!document.fullscreenElement) setFull(false);
    };
    window.addEventListener("keydown", onKey);
    document.addEventListener("fullscreenchange", onChange);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.removeEventListener("fullscreenchange", onChange);
    };
  }, [full, toggleFull]);

  // Màn hẹp: preview dựng ở khổ 1280 × 720 rồi thu nhỏ vừa khung 16:9 (xem studio.css).
  useEffect(() => {
    const box = boxRef.current;
    if (!box) return;
    const fit = () => box.style.setProperty("--s", String(box.clientWidth / 1280));
    const ro = new ResizeObserver(fit);
    ro.observe(box);
    fit();
    return () => ro.disconnect();
  }, []);

  // Luôn giữ dòng mới nhất của phiên chat trong tầm nhìn.
  useEffect(() => {
    const el = feedRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [feed, phase]);

  const ask = (question: string) => {
    const text = question.trim();
    if (!text || phase !== "done") return;
    const reply = answer(text);
    track("studio-ask", { goto: reply.goto ?? (reply.replay ? "replay" : "none") });
    setDraft("");
    if (reply.replay) {
      void run();
      return;
    }
    const base = idRef.current;
    idRef.current += 2;
    setFeed((f) => [...f, { id: base, kind: "user", text }, { id: base + 1, kind: "say", text: reply.text, shown: reply.text.length }]);
    if (reply.goto) post({ source: "anhdt-studio", type: "goto", id: reply.goto });
  };

  const isIntro = phase === "intro" || phase === "idle";
  const running = phase === "running";
  const done = phase === "done";
  const step = Math.min(stage + 1, FINAL_STAGE);
  const host = new URL(siteUrl).host;

  return (
    <div ref={appRef} className={`st-app${isIntro ? " st-intro" : ""}${full ? " st-full" : ""}${entered ? " st-reveal" : ""}`}>
      {boot !== "done" && (
        <div className="st-splash" data-state={boot} role="status" aria-label={`Loading ${profile.handle}'s Agent`}>
          <div className="st-splash-in">
            <span className="st-splash-mark" aria-hidden="true" />
            <p className="st-splash-title" aria-hidden="true">
              Loading <b>Anhdt&apos;s Agent</b>
              <span className="st-splash-dots">
                <i />
                <i />
                <i />
              </span>
            </p>
            <div className="st-splash-bar" aria-hidden="true">
              <i style={{ transform: `scaleX(${progress.toFixed(3)})` }} />
            </div>
            <p className="st-splash-log" aria-hidden="true">
              <span>{bootLine(progress)}</span>
              <span>{Math.round(progress * 100)}%</span>
            </p>
          </div>
        </div>
      )}
      <h1 className="st-sr">
        {profile.name} — {profile.title}
      </h1>
      <p className="st-sr">{profile.summary}</p>


      <section className="st-chat" id="st-chat" aria-label="Phiên làm việc với agent">
        {isIntro && (
          <div className="st-hello">
            <span className="st-hello-mark" aria-hidden="true" />
            <h2>Anhdt&apos;s Agent</h2>
            <p>Gửi yêu cầu, agent sẽ dựng trang hồ sơ ngay trước mắt bạn.</p>
          </div>
        )}
        <div className="st-feed" ref={feedRef} role="log" aria-live="off" tabIndex={0}>
          {feed.length === 0 && <p className="st-hint">Agent sẽ nhận yêu cầu bên dưới và dựng trang ở khung preview.</p>}
          {feed.map((e) => {
            if (e.kind === "user") {
              return (
                <p className="st-user" key={e.id}>
                  {e.text}
                </p>
              );
            }
            if (e.kind === "say") {
              const typing = e.shown < e.text.length;
              return (
                <p className={`st-say${typing ? " typing" : ""}`} key={e.id}>
                  {e.text.slice(0, e.shown)}
                </p>
              );
            }
            if (e.kind === "plan") {
              return (
                <ol className="st-plan" key={e.id} aria-label="Kế hoạch">
                  {PLAN.map((label, i) => {
                    const state = stage > i ? "ok" : running && stage === i ? "now" : "todo";
                    return (
                      <li key={label} data-state={state}>
                        <span className="st-box" aria-hidden="true" />
                        {label}
                        <span className="st-sr">{state === "ok" ? " (xong)" : state === "now" ? " (đang làm)" : ""}</span>
                      </li>
                    );
                  })}
                </ol>
              );
            }
            return (
              <div className={`st-tool${e.busy ? " busy" : ""}`} key={e.id}>
                <div className="st-tool-row">
                  <span className="st-tool-ic">
                    <VerbIcon verb={e.verb} />
                  </span>
                  <span className="st-verb">{VERB_LABEL[e.verb]}</span>
                  <code>{e.target}</code>
                  {e.diff && !e.busy && (
                    <span className="st-diff">
                      <b>+{e.diff[0]}</b>
                      {e.diff[1] > 0 && <i>−{e.diff[1]}</i>}
                    </span>
                  )}
                  <span className="st-state" aria-hidden="true" />
                  <span className="st-sr">{e.busy ? "đang chạy" : "xong"}</span>
                </div>
                {e.note && !e.busy && <p className="st-note">{e.note}</p>}
              </div>
            );
          })}
          {running && feed.length > 0 && <span className="st-think" aria-hidden="true" />}
        </div>

        {done && (
          <div className="st-sugs">
            {SUGGESTIONS.map((s) => (
              <button type="button" key={s.label} onClick={() => ask(s.ask)}>
                {s.label}
              </button>
            ))}
          </div>
        )}
        <form
          className="st-composer"
          onSubmit={(e) => {
            e.preventDefault();
            if (phase === "intro") start(draft);
            else ask(draft);
          }}
        >
          <label className="st-sr" htmlFor="st-input">
            Nhắn cho agent
          </label>
          <textarea
            id="st-input"
            rows={2}
            value={draft}
            readOnly={!done && phase !== "intro"}
            placeholder={done ? "Hỏi về dự án, hành trình, liên hệ…" : phase === "intro" ? "Nhắn cho agent…" : ""}
            onChange={(e) => {
              // Người xem tự sửa prompt ở màn mở đầu: dừng phần gõ sẵn.
              if (phase === "intro") runRef.current += 1;
              setDraft(e.target.value);
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                e.preventDefault();
                if (phase === "intro") start(draft);
                else ask(draft);
              }
            }}
          />
          <div className="st-composer-bar">
            <span className="st-run" role="status">
              {phase === "intro" && "Enter để gửi"}
              {running && (
                <>
                  {stage > 0 ? `Đang dựng · bước ${step}/${FINAL_STAGE}` : "Agent đang làm việc…"}
                  <button
                    type="button"
                    className="st-link"
                    onClick={() => {
                      track("studio-skip");
                      finish();
                    }}
                  >
                    Bỏ qua
                  </button>
                </>
              )}
              {done && (
                <button
                  type="button"
                  className="st-link"
                  onClick={() => {
                    track("studio-replay");
                    void run();
                  }}
                >
                  Chạy lại từ đầu
                </button>
              )}
            </span>
            <button type="submit" className="st-send" disabled={(!done && phase !== "intro") || !draft.trim()} aria-label="Gửi">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M12 19V5M6 11l6-6 6 6" />
              </svg>
            </button>
          </div>
        </form>
      </section>

      <section className="st-preview" aria-label="Preview trang hồ sơ">
        <div className="st-bar">
          <span className="st-url">
            <i aria-hidden="true" />
            {host}
          </span>
          <div className="st-seg" role="group" aria-label="Kích thước preview">
            <button type="button" aria-pressed={device === "desktop"} onClick={() => setDevice("desktop")}>
              Máy tính
            </button>
            <button type="button" aria-pressed={device === "mobile"} onClick={() => setDevice("mobile")}>
              Điện thoại
            </button>
          </div>
        </div>
        <div className={`st-stage ${device}`}>
          <span className="st-flash" key={stage} data-on={stage > 0 && running ? "" : undefined} aria-hidden="true" />
          <div className="st-frame" ref={boxRef}>
            <iframe ref={frameRef} src="/profile" title={`Trang hồ sơ của ${profile.name}`} />
            {(stage === 0 || !frameReady) && (
              <div className="st-empty">
                <span className="st-empty-ic" aria-hidden="true" />
                <p>{stage === 0 ? "Chưa có gì để xem" : "Đang tải preview…"}</p>
                <small>{stage === 0 ? "Agent sẽ dựng trang hồ sơ ở khung này." : ""}</small>
              </div>
            )}
          </div>
          <button
            type="button"
            className="st-full-btn"
            aria-pressed={full}
            aria-label={full ? "Thoát toàn màn hình" : "Xem preview toàn màn hình"}
            title={full ? "Thoát toàn màn hình (Esc)" : "Toàn màn hình"}
            onClick={() => toggleFull(!full)}
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d={full ? "M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5" : "M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"} />
            </svg>
          </button>
        </div>
        <noscript>
          <p className="st-noscript">
            Trang này cần JavaScript để chạy phần mô phỏng. <a href="/profile">Xem thẳng trang hồ sơ</a>.
          </p>
        </noscript>
      </section>
    </div>
  );
}
