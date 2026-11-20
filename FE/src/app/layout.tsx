import type { Metadata } from "next";
import { Fraunces, Be_Vietnam_Pro, JetBrains_Mono } from "next/font/google";
import { Toaster } from "sonner";
import "./globals.css";
import { LanguageProvider } from "@/lib/i18n";
import { ThemeProvider } from "@/lib/theme";

const fraunces = Fraunces({
  variable: "--font-fraunces",
  subsets: ["latin", "vietnamese"],
  weight: ["400", "500", "600"],
  style: ["normal", "italic"],
});

const beVietnamPro = Be_Vietnam_Pro({
  variable: "--font-be-vietnam",
  subsets: ["latin", "vietnamese"],
  weight: ["400", "500", "600"],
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
    default: "MeetSpace — Phòng họp trực tuyến",
    template: "%s · MeetSpace",
  },
  description: "Phòng họp trực tuyến ấm áp, tĩnh lặng và tập trung vào cuộc trò chuyện.",
  alternates: {
    canonical: "/",
  },
  openGraph: {
    type: "website",
    locale: "vi_VN",
    url: "/",
    siteName: "MeetSpace",
    title: "MeetSpace — Phòng họp trực tuyến",
    description: "Phòng họp trực tuyến ấm áp, gọn gàng, vào phòng là nói chuyện ngay.",
  },
  twitter: {
    card: "summary_large_image",
    title: "MeetSpace — Phòng họp trực tuyến",
    description: "Phòng họp trực tuyến ấm áp, gọn gàng, vào phòng là nói chuyện ngay.",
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
      className={`${fraunces.variable} ${beVietnamPro.variable} ${jetbrainsMono.variable} h-full antialiased`}
    >
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `try{var t=localStorage.getItem('meetspace_editorial_theme');var r=t==='room'?'room':t==='paper'?'paper':window.matchMedia('(prefers-color-scheme:dark)').matches?'room':'paper';document.documentElement.setAttribute('data-theme',r);}catch(e){}`,
          }}
        />
      </head>
      <body className="min-h-full flex flex-col bg-paper bg-paper-grain text-ink selection:bg-accent/20 selection:text-ink">
        <ThemeProvider>
          <LanguageProvider>
            {children}
            <Toaster
              position="bottom-right"
              toastOptions={{
                unstyled: true,
                classNames: {
                  toast:
                    "flex items-center gap-3 w-full max-w-sm bg-paper text-ink border border-ink rounded-sm shadow-hard px-4 py-3 text-xs",
                  title: "font-mono text-[11px] uppercase tracking-wider font-medium text-ink",
                  description: "text-xs text-ink-soft mt-0.5",
                  actionButton:
                    "px-2.5 py-1 rounded-sm bg-accent text-accent-ink border border-ink font-mono text-[11px]",
                  cancelButton:
                    "px-2.5 py-1 rounded-sm bg-paper-deep text-ink border border-line font-mono text-[11px]",
                },
              }}
            />
          </LanguageProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
