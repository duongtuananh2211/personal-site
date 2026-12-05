import type { Social } from "@/content/profile";

/** Màu nhấn của từng liên kết (lớp .k-* trong profile.css). */
export function tone(s: Social) {
  if (s.kind === "youtube") return "k-yt";
  if (s.kind === "hoantien") return "k-ht";
  return s.label === "Fanpage" ? "k-pg" : "k-fb";
}
