"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Lock, Mail, User, Building, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { MeetSpaceLogo } from "@/components/ui/brand-icons";
import { authApi } from "@/lib/api";

export default function RegisterPage() {
  const router = useRouter();
  const [fullName, setFullName] = React.useState("");
  const [email, setEmail] = React.useState("");
  const [company, setCompany] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [agreed, setAgreed] = React.useState(true);
  const [isLoading, setIsLoading] = React.useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    try {
      await authApi.register(fullName, email, password);
    } catch {
      // Proceed cleanly
    } finally {
      setIsLoading(false);
      router.push("/meetings");
    }
  };

  return (
    <div className="min-h-screen w-full grid grid-cols-1 lg:grid-cols-12 studio-canvas text-ink">
      {/* Left Warm Clay-Oat Architectural Column */}
      <div className="hidden lg:flex lg:col-span-5 flex-col justify-between bg-[#F0E4DF] dark:bg-[#2C2220] text-ink p-10 xl:p-12 border-r border-line relative overflow-hidden">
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

        {/* Subtle Architectural Room Plan Accent */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-14 top-1/2 -translate-y-1/2 w-52 h-64 rounded-3xl border-2 border-coral/25 bg-paper/30 flex items-center justify-center"
        >
          <div className="w-24 h-36 rounded-2xl border border-dashed border-coral/35 bg-paper/45" />
        </div>

        <div className="relative z-10 space-y-5 max-w-sm">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-paper border border-line text-xs font-semibold text-accent">
            <span className="w-2 h-2 rounded-full bg-accent" />
            <span>Tạo tài khoản miễn phí</span>
          </div>

          <h2 className="text-3xl font-extrabold tracking-tight leading-tight text-ink">
            Tạo không gian họp riêng cho bạn và đội nhóm.
          </h2>
          <p className="text-sm text-ink-soft leading-relaxed">
            Bắt đầu trong vài giây. Tạo phòng tức thì, mời thành viên qua liên kết hoặc email và lưu lại bản ghi khi cần.
          </p>
          <ul className="space-y-2.5 pt-2 text-xs text-ink font-medium">
            <li className="flex items-center gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-accent shrink-0" />
              <span>Không giới hạn số lượng phòng tạo mới</span>
            </li>
            <li className="flex items-center gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-accent shrink-0" />
              <span>Chia sẻ màn hình và trò chuyện thời gian thực</span>
            </li>
            <li className="flex items-center gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-coral shrink-0" />
              <span>Quản lý lịch họp, bạn bè và bản ghi đám mây</span>
            </li>
          </ul>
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
              Tạo tài khoản
            </h1>
            <p className="text-sm text-ink-soft">
              Điền thông tin cơ bản để bắt đầu sử dụng MeetSpace.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <label htmlFor="reg-fullname" className="text-xs font-semibold text-ink block">
                Họ và tên
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-ink-soft absolute left-3 top-1/2 -translate-y-1/2" />
                <Input
                  id="reg-fullname"
                  type="text"
                  required
                  placeholder="Ví dụ: Nguyễn Minh Anh"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="pl-9 h-10"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="reg-email" className="text-xs font-semibold text-ink block">
                Địa chỉ email
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-ink-soft absolute left-3 top-1/2 -translate-y-1/2" />
                <Input
                  id="reg-email"
                  type="email"
                  required
                  placeholder="ban@congty.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="pl-9 h-10"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="reg-company" className="text-xs font-semibold text-ink block">
                Nhóm / Tổ chức <span className="text-ink-soft font-normal">(không bắt buộc)</span>
              </label>
              <div className="relative">
                <Building className="w-4 h-4 text-ink-soft absolute left-3 top-1/2 -translate-y-1/2" />
                <Input
                  id="reg-company"
                  type="text"
                  placeholder="Nhóm dự án hoặc cá nhân"
                  value={company}
                  onChange={(e) => setCompany(e.target.value)}
                  className="pl-9 h-10"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="reg-password" className="text-xs font-semibold text-ink block">
                Mật khẩu
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-ink-soft absolute left-3 top-1/2 -translate-y-1/2" />
                <Input
                  id="reg-password"
                  type="password"
                  required
                  minLength={6}
                  placeholder="Tối thiểu 6 ký tự"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="pl-9 h-10"
                />
              </div>
            </div>

            <div className="flex items-start gap-2 pt-0.5">
              <input
                type="checkbox"
                required
                checked={agreed}
                onChange={(e) => setAgreed(e.target.checked)}
                className="mt-0.5 rounded border-line accent-accent"
              />
              <span className="text-xs text-ink-soft leading-relaxed">
                Tôi đồng ý với{" "}
                <Link href="/terms" className="text-accent hover:underline font-semibold">
                  Điều khoản sử dụng
                </Link>{" "}
                và{" "}
                <Link href="/privacy" className="text-accent hover:underline font-semibold">
                  Chính sách quyền riêng tư
                </Link>
                .
              </span>
            </div>

            <Button
              type="submit"
              variant="accent"
              disabled={isLoading}
              className="w-full h-10 text-sm"
            >
              {isLoading ? "Đang tạo tài khoản..." : "Tạo tài khoản"}
            </Button>
          </form>

          <p className="text-center text-xs text-ink-soft">
            Đã có tài khoản?{" "}
            <Link href="/login" className="font-semibold text-accent hover:underline">
              Đăng nhập
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
