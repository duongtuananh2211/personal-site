import type { ThumbKind } from "@/content/profile";

/** Hình minh họa nhỏ cho từng dự án. Màu lấy từ biến --c của thẻ .work. */
export function ProjectArt({ kind }: { kind: ThumbKind }) {
  if (kind === "cashback") {
    return (
      <svg viewBox="0 0 200 120" aria-hidden="true">
        <rect className="t-node" x="22" y="38" width="56" height="44" rx="8" />
        <path className="t-line" d="M22 50 H78" />
        <circle className="t-c" cx="64" cy="66" r="4" />
        <rect className="t-node" x="122" y="38" width="56" height="44" rx="8" />
        <path className="t-line" d="M136 52 H164 M136 62 H158 M136 72 H150" />
        <path className="t-line" d="M84 48 H116" strokeDasharray="3 5" />
        <path className="t-line" d="M150 76 C120 108 80 108 50 76" strokeDasharray="3 5" />
        <circle className="t-c" r="7">
          <animateMotion dur="2.6s" repeatCount="indefinite" path="M150 76 C120 108 80 108 50 76" />
        </circle>
        <text className="t-pct" x="100" y="28" textAnchor="middle">
          1–5%
        </text>
      </svg>
    );
  }
  if (kind === "workflow") {
    return (
      <svg viewBox="0 0 200 120" aria-hidden="true">
        <path className="t-line" d="M30 62 L100 32 L170 62 L100 94 Z" />
        <circle className="t-node" cx="30" cy="62" r="9" />
        <circle className="t-node" cx="100" cy="32" r="9" />
        <circle className="t-node" cx="170" cy="62" r="9" />
        <circle className="t-node" cx="100" cy="94" r="9" />
        <circle className="t-c" r="5">
          <animateMotion dur="4s" repeatCount="indefinite" path="M30 62 L100 32 L170 62 L100 94 Z" />
        </circle>
      </svg>
    );
  }
  if (kind === "storefront") {
    return (
      <svg viewBox="0 0 200 120" aria-hidden="true">
        <rect className="t-node" x="16" y="12" width="168" height="96" rx="10" />
        <path className="t-line" d="M16 30 H184" />
        <circle className="t-c" cx="28" cy="21" r="2.6" />
        <circle className="t-c" cx="38" cy="21" r="2.6" opacity=".5" />
        <circle className="t-c" cx="48" cy="21" r="2.6" opacity=".25" />
        <rect className="t-pop t-c" x="28" y="40" width="68" height="26" rx="5" />
        <rect className="t-pop t-c" x="104" y="40" width="68" height="26" rx="5" opacity=".25" />
        <rect className="t-pop t-c" x="28" y="72" width="68" height="26" rx="5" opacity=".25" />
        <rect className="t-pop t-c" x="104" y="72" width="68" height="26" rx="5" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 200 120" aria-hidden="true">
      <rect className="t-track" x="24" y="28" width="152" height="12" rx="6" />
      <rect className="t-bar t-c" x="24" y="28" width="152" height="12" rx="6" />
      <rect className="t-track" x="24" y="54" width="152" height="12" rx="6" />
      <rect className="t-bar t-c" x="24" y="54" width="110" height="12" rx="6" opacity=".6" />
      <rect className="t-track" x="24" y="80" width="152" height="12" rx="6" />
      <rect className="t-bar t-c" x="24" y="80" width="70" height="12" rx="6" opacity=".35" />
    </svg>
  );
}
