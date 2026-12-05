import type { Social } from "@/content/profile";

/** Biểu tượng của từng kênh liên kết. Màu tô lấy từ biến --k của lớp .k-* bọc ngoài (xem globals.css). */
export function SocialIcon({ kind }: { kind: Social["kind"] }) {
  if (kind === "youtube") {
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M23 7.2a3 3 0 0 0-2.1-2.1C19 4.6 12 4.6 12 4.6s-7 0-8.9.5A3 3 0 0 0 1 7.2 31 31 0 0 0 .5 12 31 31 0 0 0 1 16.8a3 3 0 0 0 2.1 2.1c1.9.5 8.9.5 8.9.5s7 0 8.9-.5a3 3 0 0 0 2.1-2.1 31 31 0 0 0 .5-4.8 31 31 0 0 0-.5-4.8Z" />
        <path className="in-w" d="m9.8 15.1 5.8-3.1-5.8-3.1v6.2Z" />
      </svg>
    );
  }
  if (kind === "hoantien") {
    // Logo của app Hoàn Tiền: mũi tên vòng quanh ký hiệu đồng.
    return (
      <svg viewBox="0 0 100 100" aria-hidden="true">
        <rect width="100" height="100" rx="26" />
        <g className="st-w" strokeWidth="9" strokeLinecap="round" strokeLinejoin="round">
          <path d="M75.98 35A30 30 0 1 0 75.98 65" />
          <polyline points="64.69,66.56 78.98,59.8 80.27,75.56" />
        </g>
        <g className="st-w" strokeWidth="6" strokeLinecap="round" transform="translate(48 50) scale(0.85) translate(-50.5 -50)">
          <circle cx="48" cy="52.5" r="9" />
          <path d="M57 30V61.5M52 35H62M40 70H58" />
        </g>
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="12" cy="12" r="11.5" />
      <path
        className="in-w"
        d="M13.4 23.4v-8.2h2.8l.4-3.3h-3.2V9.8c0-.9.3-1.6 1.6-1.6h1.7V5.3c-.3 0-1.3-.1-2.5-.1-2.5 0-4.2 1.5-4.2 4.3v2.4H7.2v3.3H10v8.2c1.1.2 2.3.2 3.4 0Z"
      />
    </svg>
  );
}

/** Biểu tượng nét mảnh dùng trong nút và nhãn. */
export function MailIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="3" y="5" width="18" height="14" rx="3" />
      <path d="m4 7 8 6 8-6" />
    </svg>
  );
}

export function PinIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M12 21s7-6.1 7-11.5a7 7 0 1 0-14 0C5 14.9 12 21 12 21Z" />
      <circle cx="12" cy="9.5" r="2.5" />
    </svg>
  );
}

/** Chiếc cặp, dùng cho thẻ công việc. */
export function BriefcaseIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <rect x="3" y="7" width="18" height="13" rx="3" />
      <path d="M9 7V5.5A1.5 1.5 0 0 1 10.5 4h3A1.5 1.5 0 0 1 15 5.5V7M3 12.5h18M10.5 12.5v1.5h3v-1.5" />
    </svg>
  );
}
