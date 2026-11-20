"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Mail, ArrowLeft, ArrowRight, CheckCircle2, KeyRound, Lock } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { MeetSpaceLogo } from "@/components/ui/brand-icons";
import { authApi } from "@/lib/api";

function ForgotPasswordForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const tokenFromQuery = searchParams.get("token") || "";

  const [step, setStep] = React.useState<"request" | "reset" | "done">(
    tokenFromQuery ? "reset" : "request"
  );
  const [email, setEmail] = React.useState("");
  const [resetToken, setResetToken] = React.useState(tokenFromQuery);
  const [devHintToken, setDevHintToken] = React.useState<string | null>(null);
  const [newPassword, setNewPassword] = React.useState("");
  const [confirmPassword, setConfirmPassword] = React.useState("");
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null);
  const [loading, setLoading] = React.useState(false);

  const handleRequestSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    setErrorMsg(null);
    setLoading(true);
    try {
      const res = await authApi.forgotPassword(email.trim());
      if (res?.devResetToken) {
        setDevHintToken(res.devResetToken);
        setResetToken(res.devResetToken);
      }
      setStep("reset");
      toast.success("Đã gửi mã khôi phục mật khẩu");
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Không thể gửi yêu cầu lúc này.";
      setErrorMsg(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  const handleResetSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    if (!resetToken.trim()) {
      setErrorMsg("Vui lòng nhập mã xác nhận.");
      return;
    }
    if (newPassword.length < 6) {
      setErrorMsg("Mật khẩu mới cần tối thiểu 6 ký tự.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setErrorMsg("Mật khẩu xác nhận không khớp.");
      return;
    }

    setLoading(true);
    try {
      await authApi.resetPassword(resetToken.trim(), newPassword);
      setStep("done");
      toast.success("Đặt lại mật khẩu thành công");
      window.setTimeout(() => router.push("/login"), 2200);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Mã xác nhận không hợp lệ hoặc đã hết hạn.";
      setErrorMsg(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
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
            {step === "request"
              ? "Nhập địa chỉ email của bạn, hệ thống sẽ tạo mã xác nhận khôi phục mật khẩu (có hiệu lực 15 phút)."
              : step === "reset"
              ? "Nhập mã xác nhận từ email và thiết lập mật khẩu mới cho tài khoản."
              : "Mật khẩu tài khoản của bạn đã được cập nhật an toàn."}
          </p>
        </div>

        {errorMsg && (
          <div className="p-3 rounded-sm bg-danger/10 border border-danger/40 text-danger text-xs">
            {errorMsg}
          </div>
        )}

        {step === "done" ? (
          <div className="p-4 rounded-sm bg-moss/10 border border-moss/40 text-ink space-y-2">
            <div className="flex items-center gap-2 font-medium text-xs text-moss">
              <CheckCircle2 className="w-4 h-4" strokeWidth={1.5} />
              <span>Đặt lại mật khẩu thành công</span>
            </div>
            <p className="text-xs leading-relaxed text-ink-soft">
              Mật khẩu của bạn đã được cập nhật. Đang chuyển hướng về trang đăng nhập...
            </p>
          </div>
        ) : step === "reset" ? (
          <form onSubmit={handleResetSubmit} className="space-y-4">
            {devHintToken && (
              <div className="p-3 rounded-sm bg-paper-deep border border-line text-xs space-y-1">
                <span className="font-mono text-[10px] uppercase tracking-wider text-ink-soft block">
                  Chế độ phát triển (SMTP chưa cấu hình)
                </span>
                <p className="text-ink-soft">
                  Mã khôi phục: <strong className="font-mono text-ink select-all">{devHintToken}</strong>
                </p>
              </div>
            )}

            <div>
              <label className="font-mono text-[11px] uppercase tracking-wider text-ink-soft mb-1.5 block">
                Mã xác nhận khôi phục
              </label>
              <div className="relative">
                <KeyRound className="w-4 h-4 text-ink-soft absolute left-3 top-1/2 -translate-y-1/2" strokeWidth={1.5} />
                <Input
                  type="text"
                  required
                  placeholder="VD: A1B2C3D4E5"
                  value={resetToken}
                  onChange={(e) => setResetToken(e.target.value)}
                  className="pl-9 text-xs h-10 font-mono uppercase"
                />
              </div>
            </div>

            <div>
              <label className="font-mono text-[11px] uppercase tracking-wider text-ink-soft mb-1.5 block">
                Mật khẩu mới
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-ink-soft absolute left-3 top-1/2 -translate-y-1/2" strokeWidth={1.5} />
                <Input
                  type="password"
                  required
                  minLength={6}
                  placeholder="Tối thiểu 6 ký tự"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="pl-9 text-xs h-10"
                />
              </div>
            </div>

            <div>
              <label className="font-mono text-[11px] uppercase tracking-wider text-ink-soft mb-1.5 block">
                Xác nhận mật khẩu mới
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-ink-soft absolute left-3 top-1/2 -translate-y-1/2" strokeWidth={1.5} />
                <Input
                  type="password"
                  required
                  minLength={6}
                  placeholder="Nhập lại mật khẩu mới"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="pl-9 text-xs h-10"
                />
              </div>
            </div>

            <div className="flex flex-col gap-2">
              <Button
                type="submit"
                variant="accent"
                disabled={loading}
                className="w-full h-10 text-xs font-medium flex items-center justify-center gap-2"
              >
                <span>{loading ? "Đang cập nhật..." : "Xác nhận đặt lại mật khẩu"}</span>
                <ArrowRight className="w-4 h-4" strokeWidth={1.5} />
              </Button>
              <button
                type="button"
                onClick={() => setStep("request")}
                className="text-xs text-ink-soft hover:text-ink py-1 cursor-pointer"
              >
                Gửi lại mã cho email khác
              </button>
            </div>
          </form>
        ) : (
          <form onSubmit={handleRequestSubmit} className="space-y-4">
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
              <span>{loading ? "Đang gửi mã..." : "Gửi mã đặt lại mật khẩu"}</span>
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

export default function ForgotPasswordPage() {
  return (
    <React.Suspense
      fallback={
        <div className="min-h-screen w-full flex items-center justify-center bg-paper text-ink font-mono text-xs">
          Đang tải...
        </div>
      }
    >
      <ForgotPasswordForm />
    </React.Suspense>
  );
}
