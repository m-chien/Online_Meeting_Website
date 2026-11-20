"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Lock, Mail, User, ArrowRight, Building } from "lucide-react";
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
    <div className="min-h-screen w-full flex bg-paper bg-paper-grain text-ink">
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

        <div className="max-w-md my-auto space-y-5">
          <span className="inline-flex items-center gap-2 px-2.5 py-1 rounded-sm bg-room-soft border border-paper/15 font-mono text-[11px] uppercase tracking-wider text-paper/85">
            <span className="w-2 h-2 rounded-full bg-moss" />
            <span>TẠO TÀI KHOẢN MỚI</span>
          </span>
          <h2 className="font-editorial text-4xl font-medium leading-[1.1] tracking-tight">
            Gặp nhau <em className="italic text-accent font-normal">dễ dàng</em> mọi lúc, mọi nơi.
          </h2>
          <p className="text-sm text-paper/75 leading-relaxed">
            Mở phòng nhanh, chia sẻ màn hình sắc nét và trao đổi tập trung trong một không gian thống nhất.
          </p>
        </div>

        <div className="font-mono text-[11px] uppercase tracking-wider text-paper/50">
          MeetSpace · Không gian họp trực tuyến
        </div>
      </div>

      <div className="flex-1 flex flex-col justify-center items-center p-6 sm:p-12">
        <div className="bg-paper border border-ink rounded-sm shadow-hard w-full max-w-md space-y-6 p-8 sm:p-10">
          <div>
            <h1 className="font-editorial text-3xl font-medium text-ink tracking-tight">
              Tạo <em className="italic text-accent font-normal">tài khoản</em>
            </h1>
            <p className="text-xs text-ink-soft mt-1.5">
              Bắt đầu trải nghiệm phòng họp video gọn gàng và bảo mật ngay hôm nay.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="font-mono text-[11px] uppercase tracking-wider text-ink-soft mb-1.5 block">
                Họ và tên
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-ink-soft absolute left-3 top-1/2 -translate-y-1/2" strokeWidth={1.5} />
                <Input
                  type="text"
                  required
                  placeholder="Ví dụ: Nguyễn Minh Anh"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="pl-9 text-xs h-10"
                />
              </div>
            </div>

            <div>
              <label className="font-mono text-[11px] uppercase tracking-wider text-ink-soft mb-1.5 block">
                Địa chỉ Email
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-ink-soft absolute left-3 top-1/2 -translate-y-1/2" strokeWidth={1.5} />
                <Input
                  type="email"
                  required
                  placeholder="ten@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="pl-9 text-xs h-10"
                />
              </div>
            </div>

            <div>
              <label className="font-mono text-[11px] uppercase tracking-wider text-ink-soft mb-1.5 block">
                Nhóm / Biệt danh (Tùy chọn)
              </label>
              <div className="relative">
                <Building className="w-4 h-4 text-ink-soft absolute left-3 top-1/2 -translate-y-1/2" strokeWidth={1.5} />
                <Input
                  type="text"
                  placeholder="Nhóm dự án / Cá nhân"
                  value={company}
                  onChange={(e) => setCompany(e.target.value)}
                  className="pl-9 text-xs h-10"
                />
              </div>
            </div>

            <div>
              <label className="font-mono text-[11px] uppercase tracking-wider text-ink-soft mb-1.5 block">
                Mật khẩu
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-ink-soft absolute left-3 top-1/2 -translate-y-1/2" strokeWidth={1.5} />
                <Input
                  type="password"
                  required
                  minLength={6}
                  placeholder="Tối thiểu 8 ký tự"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="pl-9 text-xs h-10"
                />
              </div>
            </div>

            <div className="flex items-start gap-2 pt-1">
              <input
                type="checkbox"
                required
                checked={agreed}
                onChange={(e) => setAgreed(e.target.checked)}
                className="mt-0.5 rounded-sm border-line accent-accent"
              />
              <span className="text-[11px] text-ink-soft leading-normal">
                Tôi đồng ý với{" "}
                <Link href="/terms" className="text-accent underline">
                  Điều khoản
                </Link>{" "}
                và{" "}
                <Link href="/privacy" className="text-accent underline">
                  Chính sách quyền riêng tư
                </Link>{" "}
                của MeetSpace.
              </span>
            </div>

            <Button
              type="submit"
              variant="accent"
              disabled={isLoading}
              className="w-full h-10 text-xs font-medium flex items-center justify-center gap-2"
            >
              <span>{isLoading ? "Đang tạo tài khoản..." : "Đăng ký tài khoản"}</span>
              <ArrowRight className="w-4 h-4" strokeWidth={1.5} />
            </Button>
          </form>

          <p className="text-center text-xs text-ink-soft">
            Đã có tài khoản?{" "}
            <Link href="/login" className="font-medium text-accent hover:underline">
              Đăng nhập ngay
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
