"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Lock, Mail, Eye, EyeOff, ShieldCheck, Video, Users } from "lucide-react";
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
  const [loginError, setLoginError] = React.useState("");

  const redirectAfterLogin = (accountRole: string) => {
    router.replace(accountRole === "ADMIN" ? "/admin" : "/meetings");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setLoginError("");
    try {
      const result = await authApi.login(email, password);
      redirectAfterLogin(result.user.accountRole);
    } catch (error) {
      setLoginError(error instanceof Error ? error.message : "Email hoặc mật khẩu không chính xác.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleQuickDemo = async () => {
    setIsLoading(true);
    setLoginError("");
    try {
      const result = await authApi.login("sarah@meetspace.io", "Password123!");
      redirectAfterLogin(result.user.accountRole);
    } catch (error) {
      setLoginError(error instanceof Error ? error.message : "Không thể đăng nhập bằng tài khoản mẫu.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleOAuthLogin = async (provider: "google" | "github") => {
    setIsLoading(true);
    setLoginError("");
    try {
      const oauthEmail = provider === "google" ? "google.user@meetspace.io" : "github.dev@meetspace.io";
      const fullName = provider === "google" ? "Thành viên Google" : "Thành viên GitHub";
      const result = await authApi.loginOAuth(provider, {
        email: oauthEmail,
        fullName,
        providerId: `${provider}-oauth-id`,
      });
      redirectAfterLogin(result.user.accountRole);
    } catch (error) {
      setLoginError(error instanceof Error ? error.message : "Không thể đăng nhập bằng OAuth.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen w-full grid grid-cols-1 lg:grid-cols-12 studio-canvas text-ink">
      {/* Left Pistachio Architectural Column */}
      <div className="hidden lg:flex lg:col-span-5 flex-col justify-between bg-[#E3EDE8] dark:bg-[#222C28] text-ink p-10 xl:p-12 border-r border-line relative overflow-hidden">
        <div className="studio-blueprint-grid absolute inset-0 pointer-events-none opacity-65" />

        <Link href="/" className="relative z-10 flex items-center gap-2.5 w-fit">
          <MeetSpaceLogo className="w-9 h-9" />
          <div>
            <span className="text-base font-bold tracking-tight block leading-none text-ink">MeetSpace</span>
            <span className="text-[10px] font-mono font-semibold text-accent uppercase tracking-wider block mt-0.5">
              Meeting Studio
            </span>
          </div>
        </Link>

        {/* Clean Pistachio Architectural Blueprint Accent */}
        <div className="relative z-10 space-y-6 max-w-sm">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-paper border border-line text-xs font-semibold text-accent">
            <span className="w-2 h-2 rounded-full bg-moss tally-ready" />
            <span>Sẵn sàng kết nối trực tuyến</span>
          </div>

          <h2 className="text-3xl font-extrabold tracking-tight leading-tight text-ink">
            Mở phòng họp dịu mắt chỉ trong một chạm.
          </h2>
          <p className="text-sm text-ink-soft leading-relaxed">
            Quản lý lịch họp, gọi video HD trực tiếp, kết nối bạn bè và lưu trữ bản ghi trong cùng một không gian.
          </p>

          <div className="space-y-3 pt-2">
            <div className="p-3.5 rounded-xl bg-paper/92 border border-line flex items-start gap-3">
              <div className="w-9 h-9 rounded-lg bg-accent-soft text-accent flex items-center justify-center shrink-0">
                <Video className="w-4 h-4" />
              </div>
              <div>
                <p className="text-xs font-semibold text-ink">Video HD & chia sẻ màn hình</p>
                <p className="text-xs text-ink-soft mt-0.5">
                  Họp nhóm ổn định, chat trực tiếp và ghi hình ngay trong phòng.
                </p>
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-paper/92 border border-line flex items-start gap-3">
              <div className="w-9 h-9 rounded-lg bg-accent-soft text-accent flex items-center justify-center shrink-0">
                <ShieldCheck className="w-4 h-4" />
              </div>
              <div>
                <p className="text-xs font-semibold text-ink">Mã hóa kết nối DTLS-SRTP</p>
                <p className="text-xs text-ink-soft mt-0.5">
                  Kiểm soát phòng chờ, khóa phòng và phân quyền chủ phòng.
                </p>
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-paper/92 border border-line flex items-start gap-3">
              <div className="w-9 h-9 rounded-lg bg-coral-soft text-[#A34B42] dark:text-[#E59990] flex items-center justify-center shrink-0">
                <Users className="w-4 h-4" />
              </div>
              <div>
                <p className="text-xs font-semibold text-ink">Danh bạ & mời họp Gmail</p>
                <p className="text-xs text-ink-soft mt-0.5">
                  Kết bạn, gọi trực tiếp và gửi thư mời họp qua email.
                </p>
              </div>
            </div>
          </div>
        </div>

        <p className="relative z-10 text-xs text-ink-soft">
          © 2026 MeetSpace
        </p>
      </div>

      {/* Right Elevated Form Card */}
      <div className="lg:col-span-7 flex flex-col justify-center items-center p-6 sm:p-10">
        <div className="w-full max-w-md studio-card rounded-2xl p-7 sm:p-9 space-y-6">
          <div className="lg:hidden flex items-center gap-2.5">
            <MeetSpaceLogo className="w-8 h-8" />
            <span className="text-base font-bold text-ink">MeetSpace</span>
          </div>

          <div className="space-y-1.5">
            <h1 className="text-2xl font-bold text-ink tracking-tight">
              Đăng nhập
            </h1>
            <p className="text-sm text-ink-soft">
              Nhập tài khoản của bạn để quản lý lịch họp và bắt đầu cuộc gọi.
            </p>
          </div>

          {loginError && (
            <div role="alert" aria-live="polite" className="rounded-lg border border-line bg-paper-deep/60 px-3 py-2.5 text-sm text-ink">
              {loginError}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <label htmlFor="login-email" className="text-xs font-semibold text-ink block">
                Địa chỉ email
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-ink-soft absolute left-3 top-1/2 -translate-y-1/2" />
                <Input
                  id="login-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  placeholder="ban@congty.com"
                  className="pl-9 h-10"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label htmlFor="login-password" className="text-xs font-semibold text-ink">
                  Mật khẩu
                </label>
                <Link
                  href="/forgot-password"
                  className="text-xs font-semibold text-accent hover:underline"
                >
                  Quên mật khẩu?
                </Link>
              </div>
              <div className="relative">
                <Lock className="w-4 h-4 text-ink-soft absolute left-3 top-1/2 -translate-y-1/2" />
                <Input
                  id="login-password"
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  placeholder="Nhập mật khẩu"
                  className="pl-9 pr-10 h-10"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-ink-soft hover:text-ink cursor-pointer"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between pt-0.5">
              <label className="flex items-center gap-2 cursor-pointer select-none text-xs text-ink-soft">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="rounded border-line accent-accent"
                />
                <span>Ghi nhớ đăng nhập</span>
              </label>
            </div>

            <Button
              type="submit"
              variant="accent"
              disabled={isLoading}
              className="w-full h-10 text-sm"
            >
              {isLoading ? "Đang đăng nhập..." : "Đăng nhập"}
            </Button>
          </form>

          {process.env.NODE_ENV === "development" && (
            <Button
              type="button"
              variant="secondary"
              onClick={handleQuickDemo}
              disabled={isLoading}
              className="w-full h-9 text-xs"
            >
              Đăng nhập nhanh bằng tài khoản mẫu (Dev)
            </Button>
          )}

          <div className="relative text-center">
            <span className="absolute inset-x-0 top-1/2 -translate-y-1/2 h-px bg-line" />
            <span className="relative bg-paper px-3 text-xs text-ink-soft">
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
            <Link href="/register" className="font-semibold text-accent hover:underline">
              Đăng ký ngay
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
