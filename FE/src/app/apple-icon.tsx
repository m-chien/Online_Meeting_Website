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
          backgroundColor: "#DDECE6",
          borderRadius: 42,
          border: "6px solid #BBD6CB",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 8,
          }}
        >
          <div
            style={{
              width: 82,
              height: 70,
              borderRadius: 18,
              backgroundColor: "#2E6254",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              padding: "14px 16px",
            }}
          >
            <div
              style={{
                width: 28,
                height: 38,
                borderRadius: 8,
                backgroundColor: "#FCFBF8",
              }}
            />
            <div
              style={{
                width: 16,
                height: 16,
                borderRadius: 999,
                backgroundColor: "#C76D63",
                alignSelf: "flex-start",
              }}
            />
          </div>
          <div
            style={{
              width: 24,
              height: 46,
              borderRadius: 8,
              backgroundColor: "#2E6254",
            }}
          />
        </div>
      </div>
    ),
    { ...size }
  );
}
