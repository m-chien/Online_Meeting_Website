import { ImageResponse } from "next/og";

export const size = {
  width: 180,
  height: 180,
};
export const contentType = "image/png";

export default function AppleIcon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: "#F4EEE3",
          border: "8px solid #1F1B16",
        }}
      >
        <div
          style={{
            width: 84,
            height: 68,
            border: "7px solid #1F1B16",
            backgroundColor: "#EAE1D0",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <div
            style={{
              width: 24,
              height: 24,
              borderRadius: 999,
              backgroundColor: "#C4502B",
            }}
          />
        </div>
      </div>
    ),
    { ...size }
  );
}
