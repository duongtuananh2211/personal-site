// Giao thức postMessage giữa khung agent (trang chủ) và trang hồ sơ nằm trong iframe preview.

/** Số bước dựng trang. Ở bước cuối trang hồ sơ hiện đầy đủ như khi mở trực tiếp. */
export const FINAL_STAGE = 4;

/** Bước phủ kính mờ: preview cuộn về màn chào trước khi đổi để người xem thấy lúc chuyển. */
export const GLASS_STAGE = 3;

export type StudioMessage =
  | { source: "anhdt-studio"; type: "build"; stage: number; instant?: boolean }
  | { source: "anhdt-studio"; type: "goto"; id: string };

export type PreviewMessage = { source: "anhdt-preview"; type: "ready" };

/** Phần của trang mà preview cuộn tới sau mỗi bước. */
export const STAGE_ANCHOR: Record<number, string> = {
  1: "top",
  2: "top",
  3: "top",
  4: "top",
};

/** Sự kiện trong trang hồ sơ (iframe) báo bước dựng hiện tại cho các thẻ nổi ở màn chào. */
export const STAGE_EVENT = "anhdt:stage";
export type StageEvent = { stage: number; instant?: boolean };
