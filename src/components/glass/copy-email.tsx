"use client";

import { useRef, useState } from "react";

/** Nút copy email. Khi trình duyệt chặn clipboard thì bôi đen địa chỉ để người dùng tự copy. */
export function CopyEmail({ value, targetId }: { value: string; targetId: string }) {
  const [state, setState] = useState<"idle" | "done" | "manual">("idle");
  const timer = useRef(0);

  const flash = (next: "done" | "manual") => {
    setState(next);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setState("idle"), 1800);
  };

  const onClick = async () => {
    try {
      await navigator.clipboard.writeText(value);
      flash("done");
    } catch {
      const target = document.getElementById(targetId);
      if (target) window.getSelection()?.selectAllChildren(target);
      flash("manual");
    }
  };

  return (
    <button
      className="cp"
      type="button"
      data-state={state === "done" ? "done" : undefined}
      data-umami-event="copy-email"
      onClick={onClick}
    >
      {state === "done" ? "Đã copy" : state === "manual" ? "Chọn rồi Ctrl+C" : "Copy"}
    </button>
  );
}
