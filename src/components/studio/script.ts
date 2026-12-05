import { profile } from "@/content/profile";

// Kịch bản của phiên làm việc mô phỏng ở trang chủ: agent đọc dữ liệu rồi dựng trang hồ sơ từng bước.
// Tên file và số dòng chỉ để minh họa, không phải nhật ký thật.

export const PROMPT = "Xây dựng trang profile dựa trên thông tin cá nhân, style glassmorphism";

export type Verb = "Read" | "Write" | "Edit" | "Bash";

export type Action =
  | { kind: "say"; text: string }
  | { kind: "plan" }
  | {
      kind: "tool";
      verb: Verb;
      target: string;
      /** Dòng kết quả hiện dưới lệnh khi chạy xong. */
      note?: string;
      /** Số dòng thêm / bớt, hiện cạnh tên file. */
      diff?: [added: number, removed: number];
      /** Bước dựng mà preview chuyển sang khi lệnh chạy xong. */
      stage?: number;
      /** Thời gian chạy giả lập, tính bằng mili giây. */
      ms: number;
      /** Chờ thêm chừng này (ms) sau khi preview đổi, để thẻ ở màn chào kịp hiện và gõ chữ. */
      hold?: number;
    };

/** Các việc trong kế hoạch, theo đúng thứ tự bước dựng 1 → 4 (FINAL_STAGE trong bridge.ts). */
export const PLAN = [
  "Màn chào: ảnh, tên, công việc, nơi ở",
  "Liên kết bay quanh như vệ tinh",
  "Phủ kính mờ lên mọi bề mặt",
  "Thêm chuyển động và chữ gõ dần",
];

export const SCRIPT: Action[] = [
  { kind: "say", text: "Mình đọc thông tin cá nhân trước, rồi dựng từng phần của trang." },
  {
    kind: "tool",
    verb: "Read",
    target: "src/content/profile.ts",
    note: `${profile.name} · ${profile.headline.replace("\n", " ")} · ${profile.socials.length} liên kết`,
    ms: 900,
  },
  { kind: "tool", verb: "Read", target: "public/avatar-sticker.png", note: "Ảnh chân dung đã tách nền, 841 × 1099", ms: 700 },
  { kind: "say", text: "Đủ dữ liệu rồi. Mình dựng nội dung trước, kiểu dáng kính mờ làm sau cùng." },
  { kind: "plan" },
  { kind: "tool", verb: "Write", target: "src/components/hero.tsx", diff: [84, 0], stage: 1, ms: 1500, hold: 6000 },
  { kind: "say", text: "Ảnh nằm giữa, tên, công việc và nơi ở trên các thẻ quanh ảnh, mỗi lần tải trang xếp ngẫu nhiên." },
  { kind: "tool", verb: "Write", target: "src/components/satellites.tsx", diff: [61, 0], stage: 2, ms: 1400, hold: 9000 },
  { kind: "say", text: "Nội dung đã đủ nhưng còn phẳng. Giờ mình phủ kính mờ: nền nhòe, viền sáng, bề mặt trong suốt." },
  { kind: "tool", verb: "Edit", target: "src/app/profile.css", diff: [148, 26], stage: 3, ms: 2600 },
  { kind: "tool", verb: "Edit", target: "src/components/motion.tsx", diff: [92, 4], stage: 4, ms: 1600 },
  { kind: "tool", verb: "Bash", target: "npm run build", note: "✓ Build xong, không có lỗi", ms: 1400 },
  { kind: "say", text: "Xong. Trang hồ sơ nằm ở khung preview, bạn rê chuột lên đó hoặc chọn một gợi ý bên dưới." },
];

export type Reply = { text: string; goto?: string; replay?: boolean };

/** Gợi ý hiện sau khi dựng xong. */
export const SUGGESTIONS: { label: string; ask: string }[] = [
  { label: "Bạn là ai?", ask: "Bạn là ai?" },
  { label: "Dự án", ask: "Bạn đã làm những dự án nào?" },
  { label: "Liên hệ", ask: "Liên hệ bằng cách nào?" },
];

const plain = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d");

/**
 * Trả lời câu hỏi tiếp theo của người xem, ngay trong khung chat (trang hồ sơ hiện chỉ có màn chào).
 * Chỉ khớp từ khóa, không có mô hình nào chạy phía sau.
 */
export function answer(question: string): Reply {
  const q = plain(question);
  if (/chay lai|lam lai|dung lai|replay|restart/.test(q)) {
    return { text: "Mình dựng lại từ đầu.", replay: true };
  }
  if (/du an|san pham|project|hoan tien/.test(q)) {
    const list = profile.projects.map((p) => `“${p.title}” (${p.period})`).join(", ");
    return { text: `Có ${profile.projects.length} dự án: ${list}.` };
  }
  if (/hanh trinh|kinh nghiem|hoc|cong ty|lam nghe|journey/.test(q)) {
    const now = profile.journey[profile.journey.length - 1];
    return { text: `Làm web từ 2020. Hiện tại: ${now.title}, ${now.period}.` };
  }
  if (/lien he|email|mail|contact|nhan tin|goi/.test(q)) {
    return { text: `Bạn gửi email tới ${profile.contact.email}, hoặc bấm các thẻ liên kết quanh ảnh ở khung preview.` };
  }
  if (/gioi thieu|ky nang|skill|la ai|ban la|ve ban/.test(q)) {
    return { text: `${profile.name}, ${profile.headline.replace("\n", " ")}, ở ${profile.location}. ${profile.statement}` };
  }
  return {
    text: "Đây là bản mô phỏng nên mình không sửa trang theo yêu cầu mới được. Bạn thử hỏi về dự án, hành trình hoặc cách liên hệ nhé.",
  };
}
