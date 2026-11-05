"use client";

import * as React from "react";
import {
  User,
  Volume2,
  Video,
  Palette,
  Bell,
  Shield,
  Camera,
  Mic,
  Check,
  Smartphone,
  Laptop,
  Globe,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { currentUser } from "@/data/mock-data";
import { useLanguage } from "@/lib/i18n";

export default function SettingsPage() {
  const { language, setLanguage, t, isVietnamese } = useLanguage();
  const [activeTab, setActiveTab] = React.useState<"profile" | "av" | "appearance" | "notifications" | "security">("profile");

  // Profile form state
  const [fullName, setFullName] = React.useState(currentUser.name);
  const [email, setEmail] = React.useState(currentUser.email);
  const [role, setRole] = React.useState("Head of Product");
  const [bio, setBio] = React.useState(
    isVietnamese
      ? "Trưởng nhóm thiết kế sản phẩm và phát triển nền tảng họp trực tuyến MeetSpace."
      : "Leading product design and collaboration experiences at MeetSpace."
  );
  const [savedSuccess, setSavedSuccess] = React.useState(false);

  // AV settings state
  const [cameraDevice, setCameraDevice] = React.useState("Integrated HD WebCam (1080p)");
  const [micDevice, setMicDevice] = React.useState("Microphone Array (Realtek High Definition)");
  const [speakerDevice, setSpeakerDevice] = React.useState("Speakers (Realtek Audio)");
  const [isMicTesting, setIsMicTesting] = React.useState(false);
  const [micVolume, setMicVolume] = React.useState(45);

  // Appearance
  const [theme, setTheme] = React.useState<"light" | "navy" | "system">("light");
  const [autoHideControls, setAutoHideControls] = React.useState(true);
  const [showSpeakingGlow, setShowSpeakingGlow] = React.useState(true);

  // Notifications
  const [emailNotifs, setEmailNotifs] = React.useState(true);
  const [reminderNotifs, setReminderNotifs] = React.useState(true);
  const [pushNotifs, setPushNotifs] = React.useState(false);

  // Test mic meter effect
  React.useEffect(() => {
    if (!isMicTesting) return;
    const interval = setInterval(() => {
      setMicVolume((prev) => (prev >= 80 ? 25 : prev + 12));
    }, 150);
    return () => clearInterval(interval);
  }, [isMicTesting]);

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    setSavedSuccess(true);
    setTimeout(() => setSavedSuccess(false), 2500);
  };

  return (
    <div className="px-4 md:px-8 py-6 max-w-6xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#263345] tracking-tight">
          {t.settingsTitle}
        </h1>
        <p className="text-xs sm:text-sm text-[#7B8795] mt-1">
          {t.settingsSubtitle}
        </p>
      </div>

      {/* Settings Container: Left Tabs + Right Tab Content */}
      <div className="bg-white rounded-2xl border border-[#E5E9EE] overflow-hidden shadow-2xs flex flex-col md:flex-row min-h-[600px]">
        {/* Left Navigation Sidebar */}
        <div className="w-full md:w-64 border-b md:border-b-0 md:border-r border-[#E5E9EE] bg-[#F5F6F4]/50 p-4 space-y-1 shrink-0">
          <button
            onClick={() => setActiveTab("profile")}
            className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-all ${
              activeTab === "profile"
                ? "bg-[#293B52] text-white shadow-xs"
                : "text-[#7B8795] hover:text-[#263345] hover:bg-white"
            }`}
          >
            <User className="w-4 h-4" />
            <span>{t.tabProfile}</span>
          </button>

          <button
            onClick={() => setActiveTab("av")}
            className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-all ${
              activeTab === "av"
                ? "bg-[#293B52] text-white shadow-xs"
                : "text-[#7B8795] hover:text-[#263345] hover:bg-white"
            }`}
          >
            <Video className="w-4 h-4" />
            <span>{t.tabAV}</span>
          </button>

          <button
            onClick={() => setActiveTab("appearance")}
            className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-all ${
              activeTab === "appearance"
                ? "bg-[#293B52] text-white shadow-xs"
                : "text-[#7B8795] hover:text-[#263345] hover:bg-white"
            }`}
          >
            <Palette className="w-4 h-4" />
            <span>{t.tabAppearance}</span>
          </button>

          <button
            onClick={() => setActiveTab("notifications")}
            className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-all ${
              activeTab === "notifications"
                ? "bg-[#293B52] text-white shadow-xs"
                : "text-[#7B8795] hover:text-[#263345] hover:bg-white"
            }`}
          >
            <Bell className="w-4 h-4" />
            <span>{t.tabNotifications}</span>
          </button>

          <button
            onClick={() => setActiveTab("security")}
            className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-all ${
              activeTab === "security"
                ? "bg-[#293B52] text-white shadow-xs"
                : "text-[#7B8795] hover:text-[#263345] hover:bg-white"
            }`}
          >
            <Shield className="w-4 h-4" />
            <span>{t.tabSecurity}</span>
          </button>
        </div>

        {/* Right Tab Content */}
        <div className="flex-1 p-6 md:p-8 overflow-y-auto">
          {/* 1. Profile Tab */}
          {activeTab === "profile" && (
            <form onSubmit={handleSaveProfile} className="space-y-6 max-w-xl">
              <div>
                <h3 className="text-base font-bold text-[#263345]">{t.profileHeading}</h3>
                <p className="text-xs text-[#7B8795]">{t.profileDesc}</p>
              </div>

              {/* Avatar Section */}
              <div className="flex items-center gap-5">
                <Avatar className="w-20 h-20 ring-4 ring-[#E5E9EE]">
                  <AvatarImage src={currentUser.avatar} />
                  <AvatarFallback className="text-xl">AM</AvatarFallback>
                </Avatar>
                <div className="space-y-2">
                  <Button type="button" variant="outline" size="sm" className="text-xs border-[#E5E9EE]">
                    {t.uploadPhoto}
                  </Button>
                  <p className="text-[11px] text-[#7B8795]">{t.photoFormatHint}</p>
                </div>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="text-xs font-semibold text-[#263345] mb-1.5 block">{t.fullNameLabel}</label>
                  <Input value={fullName} onChange={(e) => setFullName(e.target.value)} className="text-xs" />
                </div>

                <div>
                  <label className="text-xs font-semibold text-[#263345] mb-1.5 block">{t.workEmailField}</label>
                  <Input value={email} onChange={(e) => setEmail(e.target.value)} className="text-xs" />
                </div>

                <div>
                  <label className="text-xs font-semibold text-[#263345] mb-1.5 block">{t.jobRoleLabel}</label>
                  <Input value={role} onChange={(e) => setRole(e.target.value)} className="text-xs" />
                </div>

                <div>
                  <label className="text-xs font-semibold text-[#263345] mb-1.5 block">{t.bioLabel}</label>
                  <textarea
                    value={bio}
                    onChange={(e) => setBio(e.target.value)}
                    rows={3}
                    className="w-full rounded-lg border border-[#E5E9EE] bg-white p-2.5 text-xs text-[#263345] focus:outline-none focus:border-[#293B52]"
                  />
                </div>
              </div>

              <div className="flex items-center gap-3 pt-2">
                <Button type="submit" className="bg-[#293B52] text-white hover:bg-[#1E2D3E] text-xs">
                  {t.saveChangesBtn}
                </Button>
                {savedSuccess && (
                  <span className="text-xs font-semibold text-[#739B85] flex items-center gap-1">
                    <Check className="w-4 h-4" />
                    {t.profileUpdatedToast}
                  </span>
                )}
              </div>
            </form>
          )}

          {/* 2. Audio & Video Hardware Testing */}
          {activeTab === "av" && (
            <div className="space-y-6 max-w-xl">
              <div>
                <h3 className="text-base font-bold text-[#263345]">{t.avHeading}</h3>
                <p className="text-xs text-[#7B8795]">{t.avDesc}</p>
              </div>

              {/* Video Preview */}
              <div>
                <label className="text-xs font-semibold text-[#263345] mb-2 block">{t.cameraPreview}</label>
                <div className="relative w-full h-56 rounded-2xl bg-[#1B2737] overflow-hidden border border-[#E5E9EE]">
                  <img
                    src="https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=800&auto=format&fit=crop&q=80"
                    alt="Camera test"
                    className="w-full h-full object-cover filter brightness-[0.9]"
                  />
                  <div className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-black/60 text-white text-[10px] font-mono">
                    1080p • 60 FPS • Real-time Mirror
                  </div>
                </div>
              </div>

              {/* Device Selectors */}
              <div className="space-y-4">
                <div>
                  <label className="text-xs font-semibold text-[#263345] mb-1.5 flex items-center gap-1.5">
                    <Camera className="w-3.5 h-3.5 text-[#293B52]" />
                    <span>{t.cameraSelect}</span>
                  </label>
                  <select
                    value={cameraDevice}
                    onChange={(e) => setCameraDevice(e.target.value)}
                    className="w-full h-9 rounded-lg border border-[#E5E9EE] bg-white px-3 text-xs text-[#263345]"
                  >
                    <option>Integrated HD WebCam (1080p)</option>
                    <option>Logitech Brio 4K Ultra HD</option>
                    <option>Virtual OBS Camera</option>
                  </select>
                </div>

                <div>
                  <label className="text-xs font-semibold text-[#263345] mb-1.5 flex items-center gap-1.5">
                    <Mic className="w-3.5 h-3.5 text-[#293B52]" />
                    <span>{t.micSelect}</span>
                  </label>
                  <select
                    value={micDevice}
                    onChange={(e) => setMicDevice(e.target.value)}
                    className="w-full h-9 rounded-lg border border-[#E5E9EE] bg-white px-3 text-xs text-[#263345]"
                  >
                    <option>Microphone Array (Realtek High Definition)</option>
                    <option>Shure MV7 USB Microphone</option>
                    <option>Default System Input</option>
                  </select>

                  {/* Live Mic Meter */}
                  <div className="mt-2.5 p-3 rounded-xl bg-[#F5F6F4] border border-[#E5E9EE] space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-[#7B8795]">{t.micInputLevel}</span>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => setIsMicTesting(!isMicTesting)}
                        className="h-7 text-[11px] border-[#E5E9EE]"
                      >
                        {isMicTesting ? t.stopTestMicBtn : t.testMicBtn}
                      </Button>
                    </div>
                    {/* Meter bar */}
                    <div className="h-2 w-full rounded-full bg-[#E5E9EE] overflow-hidden">
                      <div
                        className="h-full bg-[#739B85] transition-all duration-150"
                        style={{ width: `${micVolume}%` }}
                      />
                    </div>
                  </div>
                </div>

                <div>
                  <label className="text-xs font-semibold text-[#263345] mb-1.5 flex items-center gap-1.5">
                    <Volume2 className="w-3.5 h-3.5 text-[#293B52]" />
                    <span>{t.speakerSelect}</span>
                  </label>
                  <div className="flex gap-2">
                    <select
                      value={speakerDevice}
                      onChange={(e) => setSpeakerDevice(e.target.value)}
                      className="flex-1 h-9 rounded-lg border border-[#E5E9EE] bg-white px-3 text-xs text-[#263345]"
                    >
                      <option>Speakers (Realtek Audio)</option>
                      <option>Headphones (AirPods Max)</option>
                    </select>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => alert(isVietnamese ? "Đang phát âm thanh kiểm tra..." : "Playing test chime...")}
                      className="text-xs border-[#E5E9EE] shrink-0"
                    >
                      {t.playTestChime}
                    </Button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* 3. Appearance & Language */}
          {activeTab === "appearance" && (
            <div className="space-y-6 max-w-xl">
              <div>
                <h3 className="text-base font-bold text-[#263345]">{t.appearanceHeading}</h3>
                <p className="text-xs text-[#7B8795]">{t.appearanceDesc}</p>
              </div>

              {/* Language Selector in Settings */}
              <div className="p-4 rounded-xl border border-[#E5E9EE] bg-[#F5F6F4]/50 space-y-3">
                <div className="flex items-center gap-2">
                  <Globe className="w-4 h-4 text-[#293B52]" />
                  <span className="text-xs font-bold text-[#263345]">{t.languageSettingLabel}</span>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setLanguage("vi")}
                    className={`p-3 rounded-xl border flex items-center justify-between text-xs font-semibold transition-all ${
                      language === "vi"
                        ? "bg-white border-[#293B52] text-[#293B52] shadow-xs ring-1 ring-[#293B52]"
                        : "bg-white/60 border-[#E5E9EE] text-[#7B8795] hover:bg-white"
                    }`}
                  >
                    <span className="flex items-center gap-2">
                      <span className="text-base">🇻🇳</span>
                      <span>Tiếng Việt</span>
                    </span>
                    {language === "vi" && <Check className="w-4 h-4 text-[#739B85]" />}
                  </button>

                  <button
                    type="button"
                    onClick={() => setLanguage("en")}
                    className={`p-3 rounded-xl border flex items-center justify-between text-xs font-semibold transition-all ${
                      language === "en"
                        ? "bg-white border-[#293B52] text-[#293B52] shadow-xs ring-1 ring-[#293B52]"
                        : "bg-white/60 border-[#E5E9EE] text-[#7B8795] hover:bg-white"
                    }`}
                  >
                    <span className="flex items-center gap-2">
                      <span className="text-base">🇺🇸</span>
                      <span>English</span>
                    </span>
                    {language === "en" && <Check className="w-4 h-4 text-[#739B85]" />}
                  </button>
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold text-[#263345] mb-2 block">
                  {isVietnamese ? "Chủ đề màu sắc" : "Color Theme"}
                </label>
                <div className="grid grid-cols-3 gap-3">
                  <div
                    onClick={() => setTheme("light")}
                    className={`p-3 rounded-xl border cursor-pointer text-center transition-all ${
                      theme === "light"
                        ? "border-[#293B52] bg-[#E8EEF5]/40 shadow-xs ring-1 ring-[#293B52]"
                        : "border-[#E5E9EE] hover:bg-[#F5F6F4]"
                    }`}
                  >
                    <div className="h-10 rounded-lg bg-white border border-[#E5E9EE] mb-2 flex items-center justify-center text-xs font-bold text-[#263345]">
                      Ivory
                    </div>
                    <span className="text-xs font-semibold text-[#263345]">Warm Ivory</span>
                  </div>

                  <div
                    onClick={() => setTheme("navy")}
                    className={`p-3 rounded-xl border cursor-pointer text-center transition-all ${
                      theme === "navy"
                        ? "border-[#293B52] bg-[#E8EEF5]/40 shadow-xs ring-1 ring-[#293B52]"
                        : "border-[#E5E9EE] hover:bg-[#F5F6F4]"
                    }`}
                  >
                    <div className="h-10 rounded-lg bg-[#1B2737] mb-2 flex items-center justify-center text-xs font-bold text-white">
                      Navy
                    </div>
                    <span className="text-xs font-semibold text-[#263345]">Midnight Dark</span>
                  </div>

                  <div
                    onClick={() => setTheme("system")}
                    className={`p-3 rounded-xl border cursor-pointer text-center transition-all ${
                      theme === "system"
                        ? "border-[#293B52] bg-[#E8EEF5]/40 shadow-xs ring-1 ring-[#293B52]"
                        : "border-[#E5E9EE] hover:bg-[#F5F6F4]"
                    }`}
                  >
                    <div className="h-10 rounded-lg bg-linear-to-r from-white to-[#1B2737] mb-2 flex items-center justify-center text-xs font-bold text-[#263345]">
                      OS
                    </div>
                    <span className="text-xs font-semibold text-[#263345]">{isVietnamese ? "Theo hệ thống" : "System Preference"}</span>
                  </div>
                </div>
              </div>

              <div className="space-y-4 pt-4 border-t border-[#E5E9EE]">
                <div className="flex items-center justify-between">
                  <div>
                    <h4 className="text-xs font-semibold text-[#263345]">{t.autoHideControlsLabel}</h4>
                    <p className="text-[11px] text-[#7B8795]">{t.autoHideControlsDesc}</p>
                  </div>
                  <Switch checked={autoHideControls} onCheckedChange={setAutoHideControls} />
                </div>

                <div className="flex items-center justify-between">
                  <div>
                    <h4 className="text-xs font-semibold text-[#263345]">{t.speakingRippleLabel}</h4>
                    <p className="text-[11px] text-[#7B8795]">{t.speakingRippleDesc}</p>
                  </div>
                  <Switch checked={showSpeakingGlow} onCheckedChange={setShowSpeakingGlow} />
                </div>
              </div>
            </div>
          )}

          {/* 4. Notifications */}
          {activeTab === "notifications" && (
            <div className="space-y-6 max-w-xl">
              <div>
                <h3 className="text-base font-bold text-[#263345]">{t.notificationsHeading}</h3>
                <p className="text-xs text-[#7B8795]">{t.notificationsDesc}</p>
              </div>

              <div className="space-y-4">
                <div className="flex items-center justify-between p-3.5 rounded-xl border border-[#E5E9EE] bg-[#F5F6F4]/40">
                  <div>
                    <h4 className="text-xs font-semibold text-[#263345]">{t.emailNotifsLabel}</h4>
                    <p className="text-[11px] text-[#7B8795]">{t.emailNotifsDesc}</p>
                  </div>
                  <Switch checked={emailNotifs} onCheckedChange={setEmailNotifs} />
                </div>

                <div className="flex items-center justify-between p-3.5 rounded-xl border border-[#E5E9EE] bg-[#F5F6F4]/40">
                  <div>
                    <h4 className="text-xs font-semibold text-[#263345]">{t.remindersLabel}</h4>
                    <p className="text-[11px] text-[#7B8795]">{t.remindersDesc}</p>
                  </div>
                  <Switch checked={reminderNotifs} onCheckedChange={setReminderNotifs} />
                </div>

                <div className="flex items-center justify-between p-3.5 rounded-xl border border-[#E5E9EE] bg-[#F5F6F4]/40">
                  <div>
                    <h4 className="text-xs font-semibold text-[#263345]">{t.pushNotifsLabel}</h4>
                    <p className="text-[11px] text-[#7B8795]">{t.pushNotifsDesc}</p>
                  </div>
                  <Switch checked={pushNotifs} onCheckedChange={setPushNotifs} />
                </div>
              </div>
            </div>
          )}

          {/* 5. Security & Sessions */}
          {activeTab === "security" && (
            <div className="space-y-6 max-w-xl">
              <div>
                <h3 className="text-base font-bold text-[#263345]">{t.securityHeading}</h3>
                <p className="text-xs text-[#7B8795]">{t.securityDesc}</p>
              </div>

              <div className="space-y-3">
                <h4 className="text-xs font-semibold text-[#263345]">{t.activeSessions}</h4>
                <div className="p-3.5 rounded-xl border border-[#E5E9EE] bg-white flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <Laptop className="w-5 h-5 text-[#293B52]" />
                    <div>
                      <p className="text-xs font-semibold text-[#263345]">Chrome 130 on Windows 11 ({t.thisDevice})</p>
                      <p className="text-[10px] text-[#739B85]">{isVietnamese ? "Đang hoạt động • IP 118.69.12.91" : "Active now • IP 118.69.12.91"}</p>
                    </div>
                  </div>
                  <span className="text-[10px] font-semibold text-[#739B85] px-2 py-0.5 rounded bg-[#EBF2EE]">
                    {t.thisDevice}
                  </span>
                </div>

                <div className="p-3.5 rounded-xl border border-[#E5E9EE] bg-white flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <Smartphone className="w-5 h-5 text-[#7B8795]" />
                    <div>
                      <p className="text-xs font-semibold text-[#263345]">MeetSpace iOS App (iPhone 16 Pro)</p>
                      <p className="text-[10px] text-[#7B8795]">{isVietnamese ? "Hoạt động 4 giờ trước • TP. Hồ Chí Minh" : "Last active 4 hours ago • Dallas, US"}</p>
                    </div>
                  </div>
                  <Button variant="outline" size="sm" className="h-7 text-xs text-[#D77F7F] border-[#E5E9EE]">
                    {t.revokeSession}
                  </Button>
                </div>
              </div>

              <div className="pt-4 border-t border-[#E5E9EE] space-y-3">
                <h4 className="text-xs font-semibold text-[#263345]">{t.changePassword}</h4>
                <div className="space-y-2">
                  <Input type="password" placeholder={t.currentPassword} className="text-xs" />
                  <Input type="password" placeholder={t.newPassword} className="text-xs" />
                  <Button size="sm" className="bg-[#293B52] text-white text-xs mt-1">
                    {t.updatePasswordBtn}
                  </Button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
