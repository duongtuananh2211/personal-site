"use client";

import { useEffect } from "react";
import { FINAL_STAGE, GLASS_STAGE, STAGE_ANCHOR, STAGE_EVENT, type StageEvent, type PreviewMessage, type StudioMessage } from "@/components/studio/bridge";

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));

/** Hiệu ứng cuộn, con trỏ và hiện dần của trang hồ sơ, cùng cầu nối với khung agent khi trang nằm trong iframe. */
export function GlassRuntime() {
  // Cuộn: thanh tiến độ, lời giới thiệu sáng dần.
  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const $ = (id: string) => document.getElementById(id);
    const hero = $("top");
    if (!hero) return;
    // Thanh tiến độ và lời giới thiệu có thể đang bị ẩn (SHOW_SECTIONS trong glass-profile.tsx).
    const progress = $("progress");
    const statement = $("statement");
    const words = statement ? Array.from(statement.querySelectorAll<HTMLElement>(".w")) : [];

    const onScroll = () => {
      const y = window.scrollY;
      const vh = window.innerHeight;
      const max = document.documentElement.scrollHeight - vh;
      if (progress) progress.style.transform = `scaleX(${clamp01(max > 0 ? y / max : 0)})`;
      if (reduce || !statement) return;
      const r = statement.getBoundingClientRect();
      const n = clamp01((vh * 0.85 - r.top) / (r.height + vh * 0.25)) * words.length;
      words.forEach((w, i) => (w.style.opacity = String(0.22 + 0.78 * clamp01(n - i))));
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    onScroll();

    // Màn Hello: nền lệch theo con trỏ, vệt sáng đi theo chuột.
    const fine = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
    const onMove = (e: PointerEvent) => {
      const r = hero.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width;
      const yy = (e.clientY - r.top) / r.height;
      hero.style.setProperty("--px", (x * 2 - 1).toFixed(3));
      hero.style.setProperty("--py", (yy * 2 - 1).toFixed(3));
      hero.style.setProperty("--sx", `${x * 100}%`);
      hero.style.setProperty("--sy", `${yy * 100}%`);
      hero.classList.add("live");
    };
    const onLeave = () => hero.classList.remove("live");
    if (!reduce && fine) {
      hero.addEventListener("pointermove", onMove);
      hero.addEventListener("pointerleave", onLeave);
    }

    // Hiện dần khi cuộn tới, số liệu đếm lên.
    const io = new IntersectionObserver(
      (entries) =>
        entries.forEach((e) => {
          if (!e.isIntersecting) return;
          e.target.classList.add("in");
          io.unobserve(e.target);
          const dd = e.target.querySelector<HTMLElement>("[data-to]");
          if (dd && !reduce) {
            const to = Number(dd.dataset.to);
            let t0 = 0;
            const step = (ts: number) => {
              t0 ||= ts;
              const p = clamp01((ts - t0) / 1300);
              dd.textContent = String(Math.round((1 - (1 - p) ** 3) * to));
              if (p < 1) requestAnimationFrame(step);
            };
            requestAnimationFrame(step);
          }
        }),
      { threshold: 0.15 },
    );
    document.querySelectorAll(".reveal").forEach((el) => io.observe(el));

    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      hero.removeEventListener("pointermove", onMove);
      hero.removeEventListener("pointerleave", onLeave);
      io.disconnect();
    };
  }, []);

  // Nằm trong iframe của trang chủ: nhận lệnh dựng từng bước từ khung agent.
  useEffect(() => {
    if (window.parent === window) return;
    const root = document.documentElement;
    let timer = 0;

    const setClasses = (stage: number, instant?: boolean) => {
      const building = stage < FINAL_STAGE;
      root.dataset.stage = String(stage);
      // Báo cho thẻ nổi ở màn chào (floaters.tsx) để chúng hiện và gõ chữ đúng lúc.
      const detail: StageEvent = { stage, instant };
      window.dispatchEvent(new CustomEvent(STAGE_EVENT, { detail }));
      root.classList.toggle("building", building);
      for (let i = 1; i <= FINAL_STAGE; i++) root.classList.toggle(`b${i}`, building && i <= stage);
    };
    const scrollTo = (id: string, instant?: boolean) => {
      const behavior: ScrollBehavior = instant ? "instant" : "smooth";
      if (id === "top") window.scrollTo({ top: 0, behavior });
      else document.getElementById(id)?.scrollIntoView({ behavior, block: "start" });
    };

    const onMessage = (e: MessageEvent<StudioMessage>) => {
      if (e.origin !== window.location.origin || e.data?.source !== "anhdt-studio") return;
      const msg = e.data;
      window.clearTimeout(timer);
      if (msg.type === "goto") {
        scrollTo(msg.id);
        return;
      }
      const anchor = STAGE_ANCHOR[msg.stage];
      if (msg.instant || !anchor) {
        setClasses(msg.stage, msg.instant);
        scrollTo("top", true);
      } else if (msg.stage === GLASS_STAGE && window.scrollY > 40) {
        // Bước phủ kính: cuộn về màn Hello trước rồi mới đổi, để người xem thấy lúc chuyển.
        scrollTo("top");
        timer = window.setTimeout(() => setClasses(msg.stage), 750);
      } else {
        setClasses(msg.stage);
        requestAnimationFrame(() => scrollTo(anchor));
      }
    };

    setClasses(0);
    window.addEventListener("message", onMessage);
    const ready: PreviewMessage = { source: "anhdt-preview", type: "ready" };
    window.parent.postMessage(ready, window.location.origin);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("message", onMessage);
      setClasses(FINAL_STAGE);
    };
  }, []);

  return null;
}
