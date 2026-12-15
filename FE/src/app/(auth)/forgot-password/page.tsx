"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Mail, ArrowLeft, CheckCircle2, KeyRound, Lock } from "lucide-react";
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
    <div className="min-h-screen w-full flex items-center justify-center studio-canvas p-6 text-ink">
      <div className="studio-card w-full max-w-md p-7 sm:p-9 rounded-2xl space-y-6">
        <Link href="/" className="flex items-center gap-2.5 w-fit">
          <MeetSpaceLogo className="w-8 h-8" />
          <span className="text-base font-semibold text-ink">MeetSpace</span>
        </Link>

        <div className="space-y-1.5">
          <h1 className="text-2xl font-bold text-ink tracking-tight">
            Đặt lại mật khẩu
          </h1>
          <p className="text-sm text-ink-soft leading-relaxed">
            {step === "request"
              ? "Nhập địa chỉ email của bạn để nhận mã khôi phục mật khẩu (có hiệu lực 15 phút)."
              : step === "reset"
              ? "Nhập mã xác nhận từ email và thiết lập mật khẩu mới cho tài khoản."
              : "Mật khẩu tài khoản của bạn đã được cập nhật."}
          </p>
        </div>

        {errorMsg && (
          <div className="p-3 rounded-lg bg-danger/10 border border-danger/25 text-danger text-xs">
            {errorMsg}
          </div>
        )}

        {step === "done" ? (
          <div className="p-4 rounded-xl bg-moss/10 border border-moss/25 text-ink space-y-1.5">
            <div className="flex items-center gap-2 font-medium text-sm text-moss">
              <CheckCircle2 className="w-4 h-4" />
              <span>Đặt lại mật khẩu thành công</span>
            </div>
            <p className="text-xs leading-relaxed text-ink-soft">
              Đang chuyển hướng về trang đăng nhập...
            </p>
          </div>
        ) : step === "reset" ? (
          <form onSubmit={handleResetSubmit} className="space-y-4">
            {devHintToken && (
              <div className="p-3 rounded-lg bg-paper-deep border border-line text-xs space-y-1">
                <span className="font-medium text-ink-soft block">
                  Chế độ phát triển (SMTP chưa cấu hình)
                </span>
                <p className="text-ink-soft">
                  Mã khôi phục: <strong className="font-mono text-ink select-all">{devHintToken}</strong>
                </p>
              </div>
            )}

            <div className="space-y-1.5">
              <label htmlFor="reset-token" className="text-xs font-medium text-ink block">
                Mã xác nhận khôi phục
              </label>
              <div className="relative">
                <KeyRound className="w-4 h-4 text-ink-soft absolute left-3 top-1/2 -translate-y-1/2" />
                <Input
                  id="reset-token"
                  type="text"
                  required
                  placeholder="Ví dụ: A1B2C3D4E5"
                  value={resetToken}
                  onChange={(e) => setResetToken(e.target.value)}
                  className="pl-9 h-10 font-mono uppercase"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="reset-new-pw" className="text-xs font-medium text-ink block">
                Mật khẩu mới
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-ink-soft absolute left-3 top-1/2 -translate-y-1/2" />
                <Input
                  id="reset-new-pw"
                  type="password"
                  required
                  minLength={6}
                  placeholder="Tối thiểu 6 ký tự"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="pl-9 h-10"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="reset-confirm-pw" className="text-xs font-medium text-ink block">
                Xác nhận mật khẩu mới
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-ink-soft absolute left-3 top-1/2 -translate-y-1/2" />
                <Input
                  id="reset-confirm-pw"
                  type="password"
                  required
                  minLength={6}
                  placeholder="Nhập lại mật khẩu mới"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="pl-9 h-10"
                />
              </div>
            </div>

            <div className="flex flex-col gap-2 pt-1">
              <Button
                type="submit"
                variant="accent"
                disabled={loading}
                className="w-full h-10 text-sm font-medium"
              >
                {loading ? "Đang cập nhật..." : "Xác nhận đặt lại mật khẩu"}
              </Button>
              <button
                type="button"
                onClick={() => setStep("request")}
                className="text-xs text-ink-soft hover:text-ink py-1.5 cursor-pointer"
              >
                Gửi lại mã cho email khác
              </button>
            </div>
          </form>
        ) : (
          <form onSubmit={handleRequestSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <label htmlFor="forgot-email" className="text-xs font-medium text-ink block">
                Địa chỉ email
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-ink-soft absolute left-3 top-1/2 -translate-y-1/2" />
                <Input
                  id="forgot-email"
                  type="email"
                  required
                  placeholder="ban@congty.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="pl-9 h-10"
                />
              </div>
            </div>

            <Button
              type="submit"
              variant="accent"
              disabled={loading}
              className="w-full h-10 text-sm font-medium"
            >
              {loading ? "Đang gửi mã..." : "Gửi mã đặt lại mật khẩu"}
            </Button>
          </form>
        )}

        <div className="pt-1 text-center">
          <Link
            href="/login"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-accent hover:underline"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Quay lại đăng nhập</span>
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
        <div className="min-h-screen w-full flex items-center justify-center bg-canvas text-ink-soft text-sm">
          Đang tải...
        </div>
      }
    >
      <ForgotPasswordForm />
    </React.Suspense>
  );
}
