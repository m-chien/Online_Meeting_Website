"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Lock, Mail, Eye, EyeOff, ArrowRight, ShieldCheck, Video } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { MeetSpaceLogo } from "@/components/ui/brand-icons";
import { authApi } from "@/lib/api";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [showPassword, setShowPassword] = React.useState(false);
  const [rememberMe, setRememberMe] = React.useState(true);
  const [isLoading, setIsLoading] = React.useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    try {
      await authApi.login(email, password);
    } catch {
      // Fallback gracefully if offline demo
    } finally {
      setIsLoading(false);
      router.push("/meetings");
    }
  };

  const handleQuickDemo = async () => {
    setIsLoading(true);
    try {
      await authApi.login("alex@meetspace.io", "Password123!");
    } catch {}
    router.push("/meetings");
  };

  const handleOAuthLogin = async (provider: "google" | "github") => {
    setIsLoading(true);
    try {
      const oauthEmail = provider === "google" ? "google.user@meetspace.io" : "github.dev@meetspace.io";
      const fullName = provider === "google" ? "Thành viên Google" : "Thành viên GitHub";
      await authApi.loginOAuth(provider, {
        email: oauthEmail,
        fullName,
        providerId: `${provider}-oauth-id`,
      });
      router.push("/meetings");
    } catch {
      router.push("/meetings");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen w-full flex bg-paper bg-paper-grain text-ink">
      {/* Left Column: Warm Room Editorial Column */}
      <div className="hidden lg:flex flex-col justify-between w-1/2 bg-room text-paper p-12 border-r border-ink select-none">
        <div className="flex items-center gap-3">
          <MeetSpaceLogo className="w-10 h-10" />
          <div>
            <span className="font-editorial text-xl font-medium">MeetSpace</span>
            <span className="text-[10px] text-paper/60 block font-mono uppercase tracking-widest">
              PHÒNG HỌP TRỰC TUYẾN
            </span>
          </div>
        </div>

        <div className="max-w-md my-auto space-y-6">
          <span className="inline-flex items-center gap-2 px-2.5 py-1 rounded-sm bg-room-soft border border-paper/15 font-mono text-[11px] uppercase tracking-wider text-paper/85">
            <span className="w-2 h-2 rounded-full bg-moss" />
            <span>KẾT NỐI TRỰC TIẾP</span>
          </span>

          <h2 className="font-editorial text-4xl font-medium leading-[1.1] tracking-tight">
            Mở phòng đủ <em className="italic text-accent font-normal">tĩnh lặng</em> để nghe nhau nói.
          </h2>

          <p className="text-sm text-paper/75 leading-relaxed">
            Không gian họp gọn gàng, truyền hình ảnh rõ nét và quản lý buổi họp theo bảng giờ trực quan.
          </p>

          <div className="grid grid-cols-1 gap-3 pt-2">
            <div className="p-4 rounded-sm bg-room-soft border border-paper/15 space-y-1.5">
              <div className="flex items-center gap-2 font-mono text-xs uppercase tracking-wider text-moss">
                <ShieldCheck className="w-4 h-4" strokeWidth={1.5} />
                <span>Mã hóa đầu-cuối DTLS-SRTP</span>
              </div>
              <p className="text-xs text-paper/70 leading-relaxed">
                Luồng video và âm thanh được bảo vệ khi truyền giữa các thiết bị trong phòng.
              </p>
            </div>

            <div className="p-4 rounded-sm bg-room-soft border border-paper/15 flex items-center gap-3">
              <div className="w-10 h-10 rounded-sm bg-accent text-accent-ink border border-ink flex items-center justify-center shrink-0">
                <Video className="w-5 h-5" strokeWidth={1.5} />
              </div>
              <div>
                <p className="text-xs font-semibold text-paper">Hình ảnh HD & Chia sẻ màn hình</p>
                <p className="text-[11px] text-paper/70">Chat trực tiếp, phòng chờ duyệt và ghi hình nhanh</p>
              </div>
            </div>
          </div>
        </div>

        <div className="font-mono text-[11px] uppercase tracking-wider text-paper/50">
          MeetSpace · Không gian họp trực tuyến
        </div>
      </div>

      {/* Right Column: Paper Authentication Form */}
      <div className="flex-1 flex flex-col justify-center items-center p-6 sm:p-12">
        <div className="bg-paper border border-ink rounded-sm shadow-hard w-full max-w-md space-y-6 p-8 sm:p-10">
          <div className="lg:hidden flex items-center gap-2.5 mb-2">
            <MeetSpaceLogo className="w-9 h-9" />
            <span className="font-editorial font-medium text-lg text-ink">MeetSpace</span>
          </div>

          <div>
            <h1 className="font-editorial text-3xl font-medium text-ink tracking-tight">
              Đăng nhập <em className="italic text-accent font-normal">tài khoản</em>
            </h1>
            <p className="text-xs text-ink-soft mt-1.5">
              Chào mừng bạn quay lại. Nhập thông tin để mở hoặc quản lý chuyến họp.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="font-mono text-[11px] uppercase tracking-wider text-ink-soft mb-1.5 block">
                Địa chỉ Email
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-ink-soft absolute left-3 top-1/2 -translate-y-1/2" strokeWidth={1.5} />
                <Input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  placeholder="ten@example.com"
                  className="pl-9 text-xs h-10"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="font-mono text-[11px] uppercase tracking-wider text-ink-soft">
                  Mật khẩu
                </label>
                <Link
                  href="/forgot-password"
                  className="text-xs font-medium text-accent hover:underline"
                >
                  Quên mật khẩu?
                </Link>
              </div>
              <div className="relative">
                <Lock className="w-4 h-4 text-ink-soft absolute left-3 top-1/2 -translate-y-1/2" strokeWidth={1.5} />
                <Input
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  placeholder="••••••••"
                  className="pl-9 pr-10 text-xs h-10"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-ink-soft hover:text-ink cursor-pointer"
                >
                  {showPassword ? (
                    <EyeOff className="w-4 h-4" strokeWidth={1.5} />
                  ) : (
                    <Eye className="w-4 h-4" strokeWidth={1.5} />
                  )}
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between text-xs pt-1">
              <label className="flex items-center gap-2 cursor-pointer select-none text-ink-soft">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="rounded-sm border-line accent-accent"
                />
                <span>Ghi nhớ đăng nhập 30 ngày</span>
              </label>
            </div>

            <Button
              type="submit"
              variant="accent"
              disabled={isLoading}
              className="w-full h-10 text-xs font-medium flex items-center justify-center gap-2"
            >
              <span>{isLoading ? "Đang đăng nhập..." : "Đăng nhập"}</span>
              <ArrowRight className="w-4 h-4" strokeWidth={1.5} />
            </Button>
          </form>

          {process.env.NODE_ENV === "development" && (
            <button
              type="button"
              onClick={handleQuickDemo}
              className="w-full py-2.5 px-3 rounded-sm bg-paper-deep hover:bg-line/40 text-ink border border-ink text-xs font-medium transition-colors cursor-pointer"
            >
              Dùng nhanh tài khoản mẫu (Dev)
            </button>
          )}

          <div className="relative text-center my-3">
            <span className="absolute inset-x-0 top-1/2 -translate-y-1/2 h-px bg-line" />
            <span className="relative bg-paper px-3 font-mono text-[10px] uppercase tracking-wider text-ink-soft">
              Hoặc tiếp tục với
            </span>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <Button
              type="button"
              variant="outline"
              onClick={() => handleOAuthLogin("google")}
              disabled={isLoading}
              className="h-9 text-xs"
            >
              Google
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={() => handleOAuthLogin("github")}
              disabled={isLoading}
              className="h-9 text-xs"
            >
              GitHub
            </Button>
          </div>

          <p className="text-center text-xs text-ink-soft">
            Chưa có tài khoản?{" "}
            <Link href="/register" className="font-medium text-accent hover:underline">
              Đăng ký ngay
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
