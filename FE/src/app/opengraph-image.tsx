import { ImageResponse } from "next/og";

export const alt = "MeetSpace — Không gian phòng họp trực tuyến tinh gọn và ổn định";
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
          backgroundColor: "#F5F1EB",
          color: "#352B27",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "72px 84px",
          border: "12px solid #DED4C7",
          fontFamily: "sans-serif",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            fontSize: 22,
            letterSpacing: 2,
            textTransform: "uppercase",
            fontFamily: "monospace",
            color: "#756861",
          }}
        >
          <span>MEETSPACE · MEETING STUDIO</span>
          <span style={{ color: "#C76D63", fontWeight: 700 }}>● PHÒNG HỌP TRỰC TUYẾN</span>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          <div style={{ display: "flex", flexWrap: "wrap", fontSize: 68, fontWeight: 800, lineHeight: 1.1 }}>
            <span>Mở phòng họp, kết nối&nbsp;</span>
            <span style={{ color: "#2E6254" }}>tự nhiên.</span>
          </div>
          <div
            style={{
              display: "flex",
              fontSize: 28,
              color: "#756861",
            }}
          >
            Sơ đồ phòng họp trực quan, video HD WebRTC, lịch họp và bản ghi đám mây ngay trên trình duyệt.
          </div>
        </div>

        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            borderTop: "2px solid #DED4C7",
            paddingTop: 24,
            fontSize: 20,
            fontFamily: "monospace",
            color: "#756861",
          }}
        >
          <span>WEBRTC · DTLS-SRTP ENCRYPTED</span>
          <span style={{ color: "#2E6254", fontWeight: 700 }}>MEETSPACE</span>
        </div>
      </div>
    ),
    { ...size }
  );
}
