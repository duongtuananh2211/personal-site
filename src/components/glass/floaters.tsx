"use client";

import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";
import { BriefcaseIcon, PinIcon, SocialIcon } from "@/components/social-icon";
import { profile } from "@/content/profile";
import { STAGE_EVENT, type StageEvent } from "@/components/studio/bridge";
import { tone } from "./tone";

type Slot = { side: "l" | "r"; x: number; y: number; mx: number; my: number };

/**
 * Chỗ đặt thẻ quanh ảnh chân dung, tính theo % khung chứa.
 * side: neo theo mép trái hay phải. x, y: máy tính. mx, my: điện thoại, nơi ảnh nằm dưới
 * nên thẻ thông tin dồn lên nửa trên và hai góc dưới để không che mặt.
 */
const INFO_SLOTS: Slot[] = [
  { side: "l", x: 3, y: 14, mx: 0, my: 6 },
  { side: "r", x: 2, y: 12, mx: 0, my: 18 },
  { side: "l", x: 5, y: 82, mx: 0, my: 30 },
  { side: "r", x: 4, y: 78, mx: 0, my: 90 },
];

/** Chỗ của các liên kết, như vệ tinh xen giữa thẻ thông tin. Trên điện thoại chỉ còn ô biểu tượng, nằm sát hai bên ảnh. */
const LINK_SLOTS: Slot[] = [
  { side: "l", x: 9, y: 38, mx: 1, my: 50 },
  { side: "r", x: 8, y: 34, mx: 1, my: 47 },
  { side: "l", x: 1, y: 60, mx: 0, my: 66 },
  { side: "r", x: 2, y: 56, mx: 0, my: 64 },
];

/** Độ nghiêng lúc render trên server, trước khi trình duyệt xáo ngẫu nhiên. */
const DEFAULT_TILT = [-5, 4, 3, -4, -3, 5, 4, -3, -4, 3];

/*
 * Nhịp xuất hiện (giây): thẻ thông tin hiện từng cái, chữ gõ ra từng ký tự,
 * gõ xong và nghỉ một chút mới tới thẻ sau. Cuối cùng tới cụm liên kết.
 */
const START = 0.4;
/** Chờ thẻ hiện hẳn rồi mới bắt đầu gõ. */
const BEFORE_TYPE = 0.7;
/** Thời gian gõ mỗi ký tự, mili giây. */
const CHAR_MS = 70;
/** Nghỉ sau khi gõ xong một thẻ. */
const AFTER_TYPE = 0.9;
const LINK_GAP = 0.5;
/** Mỗi thẻ được làm nổi bật trong bao lâu, mili giây. */
const CYCLE_MS = 5000;

/** Giờ xuất hiện mặc định khi render trên server (trang chưa chạy JS thì không dùng tới). */
const appearAt = (group: "info" | "link", i: number) => START + (group === "info" ? i : INFO_SLOTS.length + i) * LINK_GAP;

/** Chữ gõ dần: phần .tw bị xóa rồi gõ lại trong effect; trình đọc màn hình đọc bản đầy đủ. */
function typed(text: string) {
  return (
    <>
      <span className="sr">{text}</span>
      <span className="tw" data-text={text} aria-hidden="true">
        {text}
      </span>
    </>
  );
}

type Card = { key: string; group: "info" | "link"; cycle: boolean; node: ReactNode };

function placement(slot: Slot, tilt: number, depth: number, t: number, dx = 0, dy = 0) {
  return {
    "--x": `${(slot.x + dx).toFixed(1)}%`,
    "--y": `${(slot.y + dy).toFixed(1)}%`,
    "--mx": `${(slot.mx + dx / 2).toFixed(1)}%`,
    "--my": `${(slot.my + dy / 2).toFixed(1)}%`,
    "--r": `${tilt}deg`,
    "--d": String(depth),
    "--t": `${t.toFixed(2)}s`,
  } as CSSProperties;
}

const rand = (min: number, max: number) => min + Math.random() * (max - min);

function shuffle<T>(items: T[]) {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/**
 * Tên, công việc, nơi ở và các liên kết trên những thẻ kính nổi quanh ảnh chân dung.
 * Mỗi lần tải trang, chỗ đặt và độ nghiêng được xáo ngẫu nhiên trong từng nhóm.
 */
export function Floaters() {
  const ref = useRef<HTMLDivElement>(null);

  const cards: Card[] = [
    {
      key: "name",
      group: "info",
      cycle: false,
      node: (
        <h1 className="fcard fc-name">
          <span>@{profile.handle}</span>
          {typed(profile.name)}
        </h1>
      ),
    },
    {
      key: "headline",
      group: "info",
      cycle: true,
      node: (
        <p className="fcard fc-job">
          <BriefcaseIcon />
          {typed(profile.headline)}
        </p>
      ),
    },
    {
      key: "where",
      group: "info",
      cycle: true,
      node: (
        <p className="fcard fc-where">
          <PinIcon />
          {typed(profile.location)}
        </p>
      ),
    },
    ...profile.socials.map((s) => ({
      key: s.url,
      group: "link" as const,
      cycle: true,
      node: (
        <a
          className={`fcard fc-link ${tone(s)}`}
          href={s.url}
          target="_blank"
          rel="noopener noreferrer"
          data-umami-event="click-external-link"
        >
          <span className="lk-ic">
            <SocialIcon kind={s.kind} />
          </span>
          <span className="lk-tx">
            <b>{typed(s.label)}</b>
            <span>{typed(s.sub)}</span>
          </span>
          <span className="sr"> (mở tab mới)</span>
        </a>
      ),
    })),
  ];

  // Chỗ mặc định khi render trên server: thẻ thứ i của mỗi nhóm vào chỗ thứ i của nhóm đó.
  const counter = { info: 0, link: 0 };
  const initial = cards.map((c) => {
    const i = counter[c.group]++;
    return { slot: (c.group === "info" ? INFO_SLOTS : LINK_SLOTS)[i], t: appearAt(c.group, i) };
  });

  // Xáo chỗ đặt, độ nghiêng và độ trôi của từng thẻ; lên lịch cho thẻ hiện lần lượt và gõ chữ.
  useEffect(() => {
    const box = ref.current;
    if (!box) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const narrow = window.matchMedia("(max-width: 600px)").matches;
    const els = Array.from(box.querySelectorAll<HTMLElement>(".fslot"));
    const groupOf = (el: HTMLElement) => (el.dataset.group === "link" ? "link" : "info");

    // Chỗ đặt ngẫu nhiên trong từng nhóm.
    const pools = { info: shuffle(INFO_SLOTS), link: shuffle(LINK_SLOTS) };
    const used = { info: 0, link: 0 };
    els.forEach((el, k) => {
      const slot = pools[groupOf(el)][used[groupOf(el)]++];
      const vars = placement(slot, Math.round(rand(-7, 7)), Math.round(rand(6, 20)), 0, rand(-2, 2), rand(-1.5, 1.5));
      el.classList.toggle("l", slot.side === "l");
      el.classList.toggle("r", slot.side === "r");
      for (const [name, value] of Object.entries(vars)) el.style.setProperty(name, String(value));
      el.style.setProperty("--dur", `${rand(6.5, 9.5).toFixed(2)}s`);
      el.style.setProperty("--delay", `${(-rand(0, 6) - k * 0.3).toFixed(2)}s`);
    });

    let timers: number[] = [];
    let cycleTimer = 0;
    const played = { info: false, link: false };
    const later = (fn: () => void, ms: number) => timers.push(window.setTimeout(fn, ms));
    const tws = (el: HTMLElement) => Array.from(el.querySelectorAll<HTMLElement>(".tw"));

    /** Về trạng thái chưa hiện: thẻ ẩn, chữ đầy đủ, dừng mọi lịch hẹn và vòng làm nổi bật. */
    const reset = () => {
      timers.forEach((id) => window.clearTimeout(id));
      timers = [];
      window.clearInterval(cycleTimer);
      box.classList.remove("cycling");
      played.info = played.link = false;
      for (const el of els) {
        el.classList.add("wait");
        el.classList.remove("on");
        for (const tw of tws(el)) {
          tw.textContent = tw.dataset.text ?? "";
          tw.classList.remove("typing");
        }
      }
    };

    /** Hiện ngay mọi thẻ, không hiệu ứng (bỏ qua phần mô phỏng hoặc giảm chuyển động). */
    const showAll = () => {
      reset();
      played.info = played.link = true;
      for (const el of els) {
        el.style.setProperty("--t", "0s");
        el.classList.remove("wait");
        el.classList.add("now");
      }
      startCycle(0);
    };

    /** Làm nổi bật lần lượt từng thẻ (thẻ tên luôn nổi nên không nằm trong vòng). */
    const startCycle = (afterMs: number) => {
      if (reduce) return;
      const cycle = els.filter((el) => el.dataset.cycle === "1");
      let i = -1;
      const next = () => {
        cycle[i]?.classList.remove("on");
        i = (i + 1) % cycle.length;
        cycle[i].classList.add("on");
      };
      later(() => {
        window.clearInterval(cycleTimer);
        box.classList.add("cycling");
        next();
        cycleTimer = window.setInterval(next, CYCLE_MS);
      }, afterMs);
    };

    /**
     * Cho một nhóm thẻ hiện lần lượt, bắt đầu sau `from` giây kể từ bây giờ.
     * Thẻ nào có chữ thì gõ từng ký tự, gõ xong và nghỉ một chút mới tới thẻ sau. Trả về lúc nhóm xong (giây).
     */
    const play = (group: "info" | "link", from: number) => {
      played[group] = true;
      let t = from;
      for (const el of els.filter((x) => groupOf(x) === group)) {
        el.classList.remove("now");
        el.style.setProperty("--t", `${t.toFixed(2)}s`);
        // Bỏ lớp chờ để hiệu ứng hiện ra chạy lại từ đầu với độ trễ mới.
        el.classList.add("wait");
        void el.offsetWidth;
        el.classList.remove("wait");
        // Trên điện thoại thẻ liên kết chỉ còn ô biểu tượng, chữ bị ẩn nên không cần gõ.
        const lines = reduce || (group === "link" && narrow) ? [] : tws(el);
        if (!lines.length) {
          t += LINK_GAP;
          continue;
        }
        let at = t + BEFORE_TYPE;
        lines.forEach((tw, n) => {
          const text = tw.dataset.text ?? "";
          const last = n === lines.length - 1;
          tw.textContent = "";
          tw.classList.toggle("typing", n === 0);
          later(() => tw.classList.add("typing"), at * 1000);
          for (let c = 1; c <= text.length; c++) later(() => (tw.textContent = text.slice(0, c)), at * 1000 + c * CHAR_MS);
          // Dòng cuối của thẻ: con trỏ nhấp nháy thêm một lúc rồi tắt. Dòng khác: tắt ngay để con trỏ nhảy xuống dòng sau.
          later(() => tw.classList.remove("typing"), at * 1000 + text.length * CHAR_MS + (last ? 1400 : 0));
          at += (text.length * CHAR_MS) / 1000;
        });
        t = at + AFTER_TYPE;
      }
      return t;
    };

    reset();
    box.classList.add("ready");

    // Mở trang trực tiếp: chạy luôn cả hai nhóm nối tiếp nhau.
    if (window.parent === window) {
      if (reduce) showAll();
      else startCycle((play("link", play("info", START)) + 1.5) * 1000);
      return () => reset();
    }

    // Nằm trong khung preview của trang chủ: chờ từng bước dựng của agent (glass-runtime.tsx báo qua sự kiện).
    let infoStart = 0;
    let infoEnd = 0;
    const onStage = (e: Event) => {
      const { stage, instant } = (e as CustomEvent<StageEvent>).detail;
      if (stage <= 0) return reset();
      if (instant || reduce) return showAll();
      if (!played.info) {
        infoStart = performance.now();
        infoEnd = play("info", START);
      }
      // Bước liên kết thường tới khi thẻ thông tin còn đang gõ: xếp liên kết nối tiếp ngay sau đó.
      if (stage >= 2 && !played.link) {
        const from = Math.max(0.2, infoEnd - (performance.now() - infoStart) / 1000);
        startCycle((play("link", from) + 1.5) * 1000);
      }
    };
    window.addEventListener(STAGE_EVENT, onStage);
    const current = Number(document.documentElement.dataset.stage ?? 0);
    if (current > 0) onStage(new CustomEvent(STAGE_EVENT, { detail: { stage: current, instant: true } }));
    return () => {
      window.removeEventListener(STAGE_EVENT, onStage);
      reset();
    };
  }, []);

  return (
    <div className="floaters" ref={ref}>
      {cards.map((c, i) => (
        <div
          key={c.key}
          className={`fslot ${initial[i].slot.side}`}
          data-group={c.group}
          data-cycle={c.cycle ? "1" : undefined}
          style={placement(initial[i].slot, DEFAULT_TILT[i % DEFAULT_TILT.length], 12, initial[i].t)}
        >
          {c.node}
        </div>
      ))}
    </div>
  );
}
