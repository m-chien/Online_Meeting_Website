"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Lock,
  Mail,
  User,
  ArrowRight,
  Building,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export default function RegisterPage() {
  const router = useRouter();
  const [fullName, setFullName] = React.useState("");
  const [email, setEmail] = React.useState("");
  const [company, setCompany] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [agreed, setAgreed] = React.useState(true);
  const [isLoading, setIsLoading] = React.useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setTimeout(() => {
      setIsLoading(false);
      router.push("/dashboard");
    }, 600);
  };

  return (
    <div className="min-h-screen w-full flex bg-[#F5F6F4]">
      {/* Left Column */}
      <div className="hidden lg:flex flex-col justify-between w-1/2 bg-[#293B52] text-white p-12 relative overflow-hidden select-none">
        <div className="relative z-10 flex items-center gap-3">
          <div className="flex items-center justify-center w-10 h-10 rounded-xl bg-[#D4A477] text-[#293B52] font-black text-lg">
            M
          </div>
          <div>
            <span className="font-extrabold text-xl tracking-tight">MeetSpace</span>
            <span className="text-[10px] text-[#D4A477] block font-mono">ENTERPRISE CLOUD</span>
          </div>
        </div>

        <div className="relative z-10 max-w-md my-auto space-y-5">
          <h2 className="text-3xl lg:text-4xl font-extrabold leading-tight">
            Elevate how your engineering & design teams collaborate.
          </h2>
          <p className="text-sm text-white/75 leading-relaxed">
            Get instant HD video rooms, searchable transcriptions, calendar sync, and interactive chat in one cohesive workspace.
          </p>
        </div>

        <div className="relative z-10 text-xs text-white/50">
          © 2026 MeetSpace Collaboration Systems Inc.
        </div>
      </div>

      {/* Right Column: Register Form */}
      <div className="flex-1 flex flex-col justify-center items-center p-6 sm:p-12">
        <div className="w-full max-w-md space-y-6 bg-white p-8 sm:p-10 rounded-3xl border border-[#E5E9EE] shadow-xl">
          <div>
            <h1 className="text-2xl font-extrabold text-[#263345] tracking-tight">
              Create your account
            </h1>
            <p className="text-xs text-[#7B8795] mt-1.5">
              Start your 14-day free enterprise collaboration trial.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="text-xs font-semibold text-[#263345] mb-1 block">Full Name</label>
              <div className="relative">
                <User className="w-4 h-4 text-[#7B8795] absolute left-3 top-1/2 -translate-y-1/2" />
                <Input
                  type="text"
                  required
                  placeholder="e.g. Alex Morgan"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="pl-9 text-xs h-9"
                />
              </div>
            </div>

            <div>
              <label className="text-xs font-semibold text-[#263345] mb-1 block">Work Email</label>
              <div className="relative">
                <Mail className="w-4 h-4 text-[#7B8795] absolute left-3 top-1/2 -translate-y-1/2" />
                <Input
                  type="email"
                  required
                  placeholder="name@company.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="pl-9 text-xs h-9"
                />
              </div>
            </div>

            <div>
              <label className="text-xs font-semibold text-[#263345] mb-1 block">Organization Name</label>
              <div className="relative">
                <Building className="w-4 h-4 text-[#7B8795] absolute left-3 top-1/2 -translate-y-1/2" />
                <Input
                  type="text"
                  placeholder="Acme Product Design"
                  value={company}
                  onChange={(e) => setCompany(e.target.value)}
                  className="pl-9 text-xs h-9"
                />
              </div>
            </div>

            <div>
              <label className="text-xs font-semibold text-[#263345] mb-1 block">Password</label>
              <div className="relative">
                <Lock className="w-4 h-4 text-[#7B8795] absolute left-3 top-1/2 -translate-y-1/2" />
                <Input
                  type="password"
                  required
                  placeholder="At least 8 characters"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="pl-9 text-xs h-9"
                />
              </div>
            </div>

            <div className="flex items-start gap-2 pt-1">
              <input
                type="checkbox"
                required
                checked={agreed}
                onChange={(e) => setAgreed(e.target.checked)}
                className="mt-0.5 rounded border-[#E5E9EE] text-[#293B52] focus:ring-[#293B52]"
              />
              <span className="text-[11px] text-[#7B8795] leading-normal">
                I agree to the MeetSpace Terms of Service, Privacy Policy, and Cookies Policy.
              </span>
            </div>

            <Button
              type="submit"
              disabled={isLoading}
              className="w-full bg-[#293B52] text-white hover:bg-[#1E2D3E] h-10 text-xs font-semibold shadow-xs flex items-center justify-center gap-2"
            >
              <span>{isLoading ? "Setting up workspace..." : "Get Started Now"}</span>
              <ArrowRight className="w-4 h-4" />
            </Button>
          </form>

          <p className="text-center text-xs text-[#7B8795]">
            Already have an account?{" "}
            <Link href="/login" className="font-bold text-[#293B52] hover:underline">
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}

