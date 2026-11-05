"use client";

import * as React from "react";
import Link from "next/link";
import { Mail, ArrowLeft, ArrowRight, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export default function ForgotPasswordPage() {
  const [email, setEmail] = React.useState("");
  const [isSent, setIsSent] = React.useState(false);
  const [loading, setLoading] = React.useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) return;
    setLoading(true);
    setTimeout(() => {
      setLoading(false);
      setIsSent(true);
    }, 600);
  };

  return (
    <div className="min-h-screen w-full flex items-center justify-center bg-[#F5F6F4] p-6">
      <div className="w-full max-w-md bg-white p-8 sm:p-10 rounded-3xl border border-[#E5E9EE] shadow-xl space-y-6">
        <div className="flex items-center gap-2.5">
          <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-[#293B52] text-white font-bold text-sm">
            M
          </div>
          <span className="font-bold text-lg text-[#263345]">MeetSpace</span>
        </div>

        <div>
          <h1 className="text-xl font-extrabold text-[#263345] tracking-tight">
            Reset your password
          </h1>
          <p className="text-xs text-[#7B8795] mt-1.5 leading-relaxed">
            Enter your verified email address and we&apos;ll send you an encrypted link to reset your account password.
          </p>
        </div>

        {isSent ? (
          <div className="p-4 rounded-2xl bg-[#EBF2EE] border border-[#739B85]/20 text-[#4A725D] space-y-2">
            <div className="flex items-center gap-2 font-semibold text-xs">
              <CheckCircle2 className="w-4 h-4" />
              <span>Reset link sent!</span>
            </div>
            <p className="text-xs leading-relaxed text-[#4A725D]/90">
              Please check your inbox at <strong>{email}</strong> for instructions to reset your password.
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="text-xs font-semibold text-[#263345] mb-1.5 block">
                Work Email Address
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-[#7B8795] absolute left-3 top-1/2 -translate-y-1/2" />
                <Input
                  type="email"
                  required
                  placeholder="name@company.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="pl-9 text-xs h-10"
                />
              </div>
            </div>

            <Button
              type="submit"
              disabled={loading}
              className="w-full bg-[#293B52] text-white hover:bg-[#1E2D3E] h-10 text-xs font-semibold shadow-xs flex items-center justify-center gap-2"
            >
              <span>{loading ? "Sending reset link..." : "Send Reset Link"}</span>
              <ArrowRight className="w-4 h-4" />
            </Button>
          </form>
        )}

        <div className="pt-2 text-center">
          <Link
            href="/login"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#293B52] hover:underline"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to sign in</span>
          </Link>
        </div>
      </div>
    </div>
  );
}

