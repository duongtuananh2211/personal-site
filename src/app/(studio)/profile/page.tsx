import type { Metadata } from "next";
import { GlassProfile } from "@/components/glass/glass-profile";
import "./profile.css";

export const metadata: Metadata = {
  title: "Hồ sơ",
  alternates: { canonical: "/profile" },
};

// Trang hồ sơ kính mờ. Trang chủ nhúng trang này vào khung preview; mở trực tiếp thì hiện đầy đủ.
export default function ProfilePage() {
  return <GlassProfile />;
}
