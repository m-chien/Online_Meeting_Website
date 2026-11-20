import { ImageResponse } from "next/og";

export const alt = "MeetSpace — Phòng họp trực tuyến ấm áp và tập trung";
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = "image/png";

export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          backgroundColor: "#F4EEE3",
          color: "#1F1B16",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "72px 84px",
          border: "12px solid #1F1B16",
          fontFamily: "Georgia, serif",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            fontSize: 22,
            letterSpacing: 3,
            textTransform: "uppercase",
            fontFamily: "monospace",
            color: "#5C5348",
          }}
        >
          <span>MEETSPACE · NHÀ GA HỌP TRỰC TUYẾN</span>
          <span style={{ color: "#C4502B" }}>● TRỰC TIẾP</span>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          <div style={{ display: "flex", flexWrap: "wrap", fontSize: 76, fontWeight: 500, lineHeight: 1.08 }}>
            <span>Vào phòng họp, nói chuyện&nbsp;</span>
            <span style={{ color: "#C4502B", fontStyle: "italic" }}>tự nhiên.</span>
          </div>
          <div
            style={{
              display: "flex",
              fontSize: 28,
              color: "#5C5348",
              fontFamily: "sans-serif",
            }}
          >
            Không gian gọn gàng, âm thanh rõ, gửi mã phòng là vào được ngay.
          </div>
        </div>

        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            borderTop: "2px solid #D6CAB6",
            paddingTop: 24,
            fontSize: 20,
            fontFamily: "monospace",
            color: "#5C5348",
          }}
        >
          <span>WEBRTC · PHÒNG HỌP MÃ HÓA</span>
          <span>MEETSPACE</span>
        </div>
      </div>
    ),
    { ...size }
  );
}
