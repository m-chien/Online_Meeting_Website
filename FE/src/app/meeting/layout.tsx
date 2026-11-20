import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Phòng họp",
  robots: {
    index: false,
    follow: false,
  },
};

export default function MeetingLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
