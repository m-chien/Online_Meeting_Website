"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Lock,
  Mail,
  Eye,
  EyeOff,
  ArrowRight,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = React.useState("alex.morgan@meetspace.io");
  const [password, setPassword] = React.useState("••••••••••••");
  const [showPassword, setShowPassword] = React.useState(false);
  const [rememberMe, setRememberMe] = React.useState(true);
  const [isLoading, setIsLoading] = React.useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setTimeout(() => {
      setIsLoading(false);
      router.push("/dashboard");
    }, 600);
  };

  const handleQuickDemo = () => {
    setEmail("alex.morgan@meetspace.io");
    setPassword("MeetSpace2026!");
    router.push("/dashboard");
  };

  return (
    <div className="min-h-screen w-full flex bg-[#F5F6F4]">
      {/* Left Column: Visual Brand & High-concurrency collaboration showcase */}
      <div className="hidden lg:flex flex-col justify-between w-1/2 bg-[#293B52] text-white p-12 relative overflow-hidden select-none">
        {/* Subtle geometric background shapes */}
        <div className="absolute top-0 right-0 w-96 h-96 rounded-full bg-white/5 blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 left-0 w-96 h-96 rounded-full bg-[#D4A477]/10 blur-3xl pointer-events-none" />

        {/* Brand Logo */}
        <div className="relative z-10 flex items-center gap-3">
          <div className="flex items-center justify-center w-10 h-10 rounded-xl bg-[#D4A477] text-[#293B52] font-black text-lg shadow-md">
            M
          </div>
          <div>
            <span className="font-extrabold text-xl tracking-tight">MeetSpace</span>
            <span className="text-[10px] text-[#D4A477] block font-mono">ENTERPRISE CLOUD</span>
          </div>
        </div>

        {/* Center Testimonial / Product Showcase Card */}
        <div className="relative z-10 max-w-md my-auto space-y-6">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 text-xs font-semibold text-white/90 backdrop-blur-md border border-white/10">
            <Sparkles className="w-3.5 h-3.5 text-[#D4A477]" />
            <span>Next-Generation Online Meetings</span>
          </div>

          <h2 className="text-3xl lg:text-4xl font-extrabold leading-tight tracking-tight">
            Clear audio, crisp 4K video, and zero latency team sync.
          </h2>

          <p className="text-sm text-white/75 leading-relaxed">
            Designed for modern remote product teams who value elegance, focus, and effortless video collaboration.
          </p>

          <div className="p-4 rounded-2xl bg-white/10 backdrop-blur-md border border-white/15 space-y-2">
            <div className="flex items-center gap-2 text-xs text-[#739B85] font-semibold">
              <ShieldCheck className="w-4 h-4" />
              <span>Enterprise Grade Security</span>
            </div>
            <p className="text-xs text-white/70">
              SOC2 Type II certified, ISO 27001 compliant, and DTLS-SRTP end-to-end encrypted streams.
            </p>
          </div>
        </div>

        {/* Bottom copyright */}
        <div className="relative z-10 text-xs text-white/50">
          © 2026 MeetSpace Collaboration Systems Inc. All rights reserved.
        </div>
      </div>

      {/* Right Column: Authentication Form */}
      <div className="flex-1 flex flex-col justify-center items-center p-6 sm:p-12">
        <div className="w-full max-w-md space-y-7 bg-white p-8 sm:p-10 rounded-3xl border border-[#E5E9EE] shadow-xl">
          {/* Mobile Brand Mark */}
          <div className="lg:hidden flex items-center gap-2.5 mb-2">
            <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-[#293B52] text-white font-bold text-sm">
              M
            </div>
            <span className="font-bold text-lg text-[#263345]">MeetSpace</span>
          </div>

          <div>
            <h1 className="text-2xl font-extrabold text-[#263345] tracking-tight">
              Sign in to your account
            </h1>
            <p className="text-xs text-[#7B8795] mt-1.5">
              Welcome back! Please enter your workspace credentials.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="text-xs font-semibold text-[#263345] mb-1.5 block">
                Work Email Address
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-[#7B8795] absolute left-3 top-1/2 -translate-y-1/2" />
                <Input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  placeholder="alex.morgan@meetspace.io"
                  className="pl-9 text-xs h-10"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-semibold text-[#263345]">
                  Password
                </label>
                <Link
                  href="/forgot-password"
                  className="text-xs font-semibold text-[#293B52] hover:underline"
                >
                  Forgot password?
                </Link>
              </div>
              <div className="relative">
                <Lock className="w-4 h-4 text-[#7B8795] absolute left-3 top-1/2 -translate-y-1/2" />
                <Input
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  className="pl-9 pr-10 text-xs h-10"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#7B8795] hover:text-[#263345]"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between text-xs pt-1">
              <label className="flex items-center gap-2 cursor-pointer select-none text-[#7B8795]">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="rounded border-[#E5E9EE] text-[#293B52] focus:ring-[#293B52]"
                />
                <span>Remember this computer for 30 days</span>
              </label>
            </div>

            <Button
              type="submit"
              disabled={isLoading}
              className="w-full bg-[#293B52] text-white hover:bg-[#1E2D3E] h-10 text-xs font-semibold shadow-xs flex items-center justify-center gap-2"
            >
              <span>{isLoading ? "Signing in..." : "Sign In to Workspace"}</span>
              <ArrowRight className="w-4 h-4" />
            </Button>
          </form>

          {/* Quick Demo Access Button */}
          <div className="pt-2">
            <button
              type="button"
              onClick={handleQuickDemo}
              className="w-full py-2.5 px-3 rounded-xl bg-[#E8EEF5] hover:bg-[#D9E4F0] text-[#293B52] text-xs font-semibold transition-colors flex items-center justify-center gap-1.5"
            >
              <Sparkles className="w-3.5 h-3.5 text-[#D4A477]" />
              <span>Quick Demo Sign-in (Alex Morgan)</span>
            </button>
          </div>

          {/* Social Sign-in Divider */}
          <div className="relative text-center my-4">
            <span className="absolute inset-x-0 top-1/2 -translate-y-1/2 h-px bg-[#E5E9EE]" />
            <span className="relative bg-white px-3 text-[11px] uppercase tracking-wider text-[#7B8795]">
              Or continue with SSO
            </span>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={handleQuickDemo}
              className="flex items-center justify-center gap-2 py-2 px-4 rounded-xl border border-[#E5E9EE] hover:bg-[#F5F6F4] text-xs font-medium text-[#263345] transition-colors"
            >
              <span className="font-bold">G</span> Google
            </button>
            <button
              type="button"
              onClick={handleQuickDemo}
              className="flex items-center justify-center gap-2 py-2 px-4 rounded-xl border border-[#E5E9EE] hover:bg-[#F5F6F4] text-xs font-medium text-[#263345] transition-colors"
            >
              <span className="font-bold"></span> Apple
            </button>
          </div>

          <p className="text-center text-xs text-[#7B8795]">
            Don&apos;t have an enterprise account?{" "}
            <Link href="/register" className="font-bold text-[#293B52] hover:underline">
              Create account
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}

