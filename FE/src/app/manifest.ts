import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "MeetSpace — Phòng họp trực tuyến",
    short_name: "MeetSpace",
    description: "Phòng họp trực tuyến ấm áp, gọn gàng và tập trung vào cuộc trò chuyện.",
    start_url: "/",
    display: "standalone",
    background_color: "#F4EEE3",
    theme_color: "#F4EEE3",
    lang: "vi",
    icons: [
      {
        src: "/icon.svg",
        sizes: "any",
        type: "image/svg+xml",
      },
      {
        src: "/apple-icon",
        sizes: "180x180",
        type: "image/png",
      },
    ],
  };
}
