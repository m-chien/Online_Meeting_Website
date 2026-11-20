"use client";

import * as React from "react";
import Link from "next/link";
import { Mail, ArrowLeft, ArrowRight, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { MeetSpaceLogo } from "@/components/ui/brand-icons";

export default function ForgotPasswordPage() {
  const [email, setEmail] = React.useState("");
  const [isSent, setIsSent] = React.useState(false);
  const [loading, setLoading] = React.useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) return;
    setLoading(true);
    window.setTimeout(() => {
      setLoading(false);
      setIsSent(true);
    }, 600);
  };

  return (
    <div className="min-h-screen w-full flex items-center justify-center bg-paper bg-paper-grain p-6 text-ink">
      <div className="bg-paper border border-ink w-full max-w-md p-8 sm:p-10 rounded-sm shadow-hard space-y-6">
        <div className="flex items-center gap-2.5">
          <MeetSpaceLogo className="w-9 h-9" />
          <span className="font-editorial font-medium text-lg text-ink">MeetSpace</span>
        </div>

        <div>
          <h1 className="font-editorial text-2xl font-medium text-ink">
            Đặt lại <em className="italic text-accent font-normal">mật khẩu</em>
          </h1>
          <p className="text-xs text-ink-soft mt-1.5 leading-relaxed">
            Nhập địa chỉ email của bạn, chúng tôi sẽ gửi liên kết hướng dẫn để đặt lại mật khẩu tài khoản.
          </p>
        </div>

        {isSent ? (
          <div className="p-4 rounded-sm bg-moss/10 border border-moss/40 text-ink space-y-2">
            <div className="flex items-center gap-2 font-medium text-xs text-moss">
              <CheckCircle2 className="w-4 h-4" strokeWidth={1.5} />
              <span>Đã ghi nhận yêu cầu khôi phục</span>
            </div>
            <p className="text-xs leading-relaxed text-ink-soft">
              Nếu email <strong className="text-ink">{email}</strong> đã đăng ký và hệ thống gửi thư đang hoạt động, liên kết đặt lại mật khẩu sẽ được gửi tới hộp thư của bạn.
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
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

            <Button
              type="submit"
              variant="accent"
              disabled={loading}
              className="w-full h-10 text-xs font-medium flex items-center justify-center gap-2"
            >
              <span>{loading ? "Đang gửi liên kết..." : "Gửi liên kết đặt lại"}</span>
              <ArrowRight className="w-4 h-4" strokeWidth={1.5} />
            </Button>
          </form>
        )}

        <div className="pt-2 text-center">
          <Link
            href="/login"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-accent hover:underline"
          >
            <ArrowLeft className="w-3.5 h-3.5" strokeWidth={1.5} />
            <span>Quay lại trang đăng nhập</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
