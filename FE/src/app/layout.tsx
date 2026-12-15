import type { Metadata } from "next";
import { Plus_Jakarta_Sans, JetBrains_Mono } from "next/font/google";
import { Toaster } from "sonner";
import "./globals.css";
import { LanguageProvider } from "@/lib/i18n";
import { ThemeProvider } from "@/lib/theme";
import { ActiveMeetingProvider } from "@/lib/active-meeting";

const plusJakartaSans = Plus_Jakarta_Sans({
  variable: "--font-jakarta",
  subsets: ["latin", "vietnamese"],
  weight: ["400", "500", "600", "700"],
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-jetbrains-mono",
  subsets: ["latin", "vietnamese"],
  weight: ["400", "500", "600"],
});

const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/+$/, "");

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "MeetSpace — Họp trực tuyến",
    template: "%s · MeetSpace",
  },
  description: "Nền tảng họp trực tuyến HD rõ nét, đặt lịch họp, trò chuyện thời gian thực và lưu trữ bản ghi.",
  alternates: {
    canonical: "/",
  },
  openGraph: {
    type: "website",
    locale: "vi_VN",
    url: "/",
    siteName: "MeetSpace",
    title: "MeetSpace — Họp trực tuyến",
    description: "Họp trực tuyến nhanh, rõ nét, vào phòng ngay trên trình duyệt.",
  },
  twitter: {
    card: "summary_large_image",
    title: "MeetSpace — Họp trực tuyến",
    description: "Họp trực tuyến nhanh, rõ nét, vào phòng ngay trên trình duyệt.",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="vi"
      suppressHydrationWarning
      className={`${plusJakartaSans.variable} ${jetbrainsMono.variable} h-full antialiased`}
    >
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `try{var t=localStorage.getItem('meetspace_editorial_theme');var r=t==='room'?'room':t==='paper'?'paper':window.matchMedia('(prefers-color-scheme:dark)').matches?'room':'paper';document.documentElement.setAttribute('data-theme',r);}catch(e){}`,
          }}
        />
      </head>
      <body className="min-h-full flex flex-col bg-canvas text-ink selection:bg-accent/15 selection:text-ink">
        <ThemeProvider>
          <LanguageProvider>
            <ActiveMeetingProvider>
              {children}
            </ActiveMeetingProvider>
            <Toaster
              position="bottom-right"
              toastOptions={{
                unstyled: true,
                classNames: {
                  toast:
                    "flex items-center gap-3 w-full max-w-sm bg-paper text-ink border border-line rounded-xl shadow-lg px-4 py-3 text-sm",
                  title: "text-sm font-medium text-ink",
                  description: "text-xs text-ink-soft mt-0.5",
                  actionButton:
                    "px-2.5 py-1 rounded-lg bg-accent text-accent-ink text-xs font-medium",
                  cancelButton:
                    "px-2.5 py-1 rounded-lg bg-paper-deep text-ink border border-line text-xs",
                },
              }}
            />
          </LanguageProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
