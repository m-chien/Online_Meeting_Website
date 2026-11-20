"use client";

import * as React from "react";
import { toast } from "sonner";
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
import { authApi, userApi, type ApiSession } from "@/lib/api";
import { useLanguage } from "@/lib/i18n";
import { useAppTheme, type AppTheme } from "@/lib/theme";

export default function SettingsPage() {
  const { language, setLanguage, t, isVietnamese } = useLanguage();
  const { theme, setTheme } = useAppTheme();
  const [activeTab, setActiveTab] = React.useState<"profile" | "av" | "appearance" | "notifications" | "security">("profile");

  const avatarInputRef = React.useRef<HTMLInputElement | null>(null);
  const [uploadingAvatar, setUploadingAvatar] = React.useState(false);

  const [fullName, setFullName] = React.useState("");
  const [email, setEmail] = React.useState("");
  const [avatarUrl, setAvatarUrl] = React.useState<string | undefined>(undefined);
  const [role, setRole] = React.useState(isVietnamese ? "Thành viên" : "Member");
  const [bio, setBio] = React.useState(
    isVietnamese
      ? "Thành viên sử dụng MeetSpace để gọi video, thảo luận nhóm và họp trực tuyến."
      : "Using MeetSpace for online video calling and group meetings."
  );
  const [savedSuccess, setSavedSuccess] = React.useState(false);

  const [sessions, setSessions] = React.useState<ApiSession[]>([]);
  const [currentPassword, setCurrentPassword] = React.useState("");
  const [newPassword, setNewPassword] = React.useState("");
  const [changingPassword, setChangingPassword] = React.useState(false);

  const [emailNotifs, setEmailNotifs] = React.useState(true);
  const [reminderNotifs, setReminderNotifs] = React.useState(true);
  const [pushNotifs, setPushNotifs] = React.useState(false);

  React.useEffect(() => {
    authApi
      .getMe()
      .then((u) => {
        if (u) {
          setFullName(u.fullName || "");
          setEmail(u.email || "");
          setAvatarUrl(u.avatarUrl);
          if (u.bio !== undefined && u.bio !== null && u.bio !== "") {
            setBio(u.bio);
          }
          if (u.emailNotifs !== undefined) setEmailNotifs(u.emailNotifs);
          if (u.reminderNotifs !== undefined) setReminderNotifs(u.reminderNotifs);
          if (u.pushNotifs !== undefined) setPushNotifs(u.pushNotifs);
          if (u.accountRole) setRole(u.accountRole);
        }
      })
      .catch(() => {});

    authApi
      .getSessions()
      .then((list) => {
        if (Array.isArray(list)) setSessions(list);
      })
      .catch(() => {});
  }, []);

  const [cameraDevice, setCameraDevice] = React.useState("Camera mặc định (720p)");
  const [micDevice, setMicDevice] = React.useState("Micro hệ thống");
  const [speakerDevice, setSpeakerDevice] = React.useState("Loa mặc định");
  const [isMicTesting, setIsMicTesting] = React.useState(false);
  const [micVolume, setMicVolume] = React.useState(45);

  const [autoHideControls, setAutoHideControls] = React.useState(true);
  const [showSpeakingGlow, setShowSpeakingGlow] = React.useState(true);

  React.useEffect(() => {
    if (!isMicTesting) return;
    const interval = window.setInterval(() => {
      setMicVolume((prev) => (prev >= 80 ? 25 : prev + 12));
    }, 150);
    return () => window.clearInterval(interval);
  }, [isMicTesting]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await userApi.updateProfile({
        fullName,
        bio,
        ...(avatarUrl && !avatarUrl.startsWith("data:") ? { avatarUrl } : {}),
        emailNotifs,
        reminderNotifs,
        pushNotifs,
      });
      setSavedSuccess(true);
      toast.success(t.profileUpdatedToast);
      window.setTimeout(() => setSavedSuccess(false), 2500);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Không thể lưu hồ sơ.");
    }
  };

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 512 * 1024) {
      toast.error(isVietnamese ? "Ảnh đại diện tối đa 512KB." : "Avatar image must be <= 512KB.");
      e.target.value = "";
      return;
    }
    setUploadingAvatar(true);
    try {
      const updated = await userApi.uploadAvatar(file);
      if (updated?.avatarUrl) {
        setAvatarUrl(updated.avatarUrl);
      }
      toast.success(isVietnamese ? "Đã cập nhật ảnh đại diện" : "Avatar updated");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Tải ảnh thất bại.");
    } finally {
      setUploadingAvatar(false);
      e.target.value = "";
    }
  };

  const handleToggleNotificationPref = async (
    key: "emailNotifs" | "reminderNotifs" | "pushNotifs",
    value: boolean
  ) => {
    if (key === "emailNotifs") setEmailNotifs(value);
    if (key === "reminderNotifs") setReminderNotifs(value);
    if (key === "pushNotifs") setPushNotifs(value);
    try {
      await userApi.updateProfile({ [key]: value });
      toast.success(isVietnamese ? "Đã lưu tùy chọn thông báo" : "Notification preferences saved");
    } catch {
      toast.error(isVietnamese ? "Không thể lưu tùy chọn" : "Failed to save preference");
    }
  };

  const handleRevokeSession = async (sessionId: string) => {
    try {
      await authApi.revokeSession(sessionId);
      setSessions((prev) => prev.filter((s) => s.id !== sessionId));
      toast.success(isVietnamese ? "Đã thu hồi phiên đăng nhập" : "Session revoked");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Không thể thu hồi phiên.");
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword.length < 6) {
      toast.error(isVietnamese ? "Mật khẩu mới tối thiểu 6 ký tự." : "New password must be at least 6 characters.");
      return;
    }
    setChangingPassword(true);
    try {
      await authApi.changePassword(currentPassword, newPassword);
      setCurrentPassword("");
      setNewPassword("");
      toast.success(isVietnamese ? "Đã đổi mật khẩu thành công" : "Password updated successfully");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Đổi mật khẩu thất bại.");
    } finally {
      setChangingPassword(false);
    }
  };

  const tabItems = [
    { id: "profile" as const, label: t.tabProfile, icon: User },
    { id: "av" as const, label: t.tabAV, icon: Video },
    { id: "appearance" as const, label: t.tabAppearance, icon: Palette },
    { id: "notifications" as const, label: t.tabNotifications, icon: Bell },
    { id: "security" as const, label: t.tabSecurity, icon: Shield },
  ];

  return (
    <div className="px-4 md:px-8 py-7 max-w-6xl mx-auto space-y-6">
      <div className="pb-5 border-b border-line">
        <span className="font-mono text-[11px] uppercase tracking-widest text-ink-soft block mb-1.5">
          {isVietnamese ? "CẤU HÌNH HỆ THỐNG" : "PREFERENCES"}
        </span>
        <h1 className="font-editorial text-[clamp(2rem,4vw,3.25rem)] font-medium text-ink leading-[1.1] tracking-tight">
          {t.settingsTitle}
        </h1>
        <p className="text-xs sm:text-sm text-ink-soft mt-1">{t.settingsSubtitle}</p>
      </div>

      <div className="bg-paper border border-ink rounded-sm shadow-hard overflow-hidden flex flex-col md:flex-row min-h-[560px]">
        <div className="w-full md:w-64 border-b md:border-b-0 md:border-r border-line bg-paper-deep/55 p-4 space-y-1.5 shrink-0">
          {tabItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-sm text-xs font-medium transition-colors cursor-pointer ${
                  active
                    ? "bg-accent text-accent-ink border border-ink shadow-[2px_2px_0_0_var(--shadow-ink)]"
                    : "text-ink-soft hover:text-ink hover:bg-paper"
                }`}
              >
                <Icon className="w-4 h-4" strokeWidth={1.5} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>

        <div className="flex-1 p-6 md:p-8 overflow-y-auto">
          {activeTab === "profile" && (
            <form onSubmit={handleSaveProfile} className="space-y-6 max-w-xl">
              <div>
                <h3 className="font-editorial text-xl font-medium text-ink">{t.profileHeading}</h3>
                <p className="text-xs text-ink-soft mt-0.5">{t.profileDesc}</p>
              </div>

              <div className="flex items-center gap-5">
                <Avatar className="w-18 h-18 border border-ink">
                  {avatarUrl ? <AvatarImage src={avatarUrl} alt={fullName || "User"} /> : null}
                  <AvatarFallback className="text-lg font-mono bg-paper-deep text-ink font-medium">
                    {fullName ? fullName.slice(0, 2).toUpperCase() : "MS"}
                  </AvatarFallback>
                </Avatar>
                <div className="space-y-2">
                  <input
                    ref={avatarInputRef}
                    type="file"
                    accept="image/png,image/jpeg,image/webp,image/gif"
                    onChange={handleAvatarUpload}
                    className="hidden"
                  />
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={uploadingAvatar}
                    onClick={() => avatarInputRef.current?.click()}
                    className="text-xs"
                  >
                    {uploadingAvatar
                      ? isVietnamese
                        ? "Đang tải lên..."
                        : "Uploading..."
                      : t.uploadPhoto}
                  </Button>
                  <p className="text-[11px] text-ink-soft">{t.photoFormatHint}</p>
                </div>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="font-mono text-[11px] uppercase tracking-wider text-ink-soft mb-1.5 block">
                    {t.fullNameLabel}
                  </label>
                  <Input value={fullName} onChange={(e) => setFullName(e.target.value)} className="text-xs h-10" />
                </div>

                <div>
                  <label className="font-mono text-[11px] uppercase tracking-wider text-ink-soft mb-1.5 block">
                    {t.workEmailField}
                  </label>
                  <Input value={email} onChange={(e) => setEmail(e.target.value)} className="text-xs h-10" />
                </div>

                <div>
                  <label className="font-mono text-[11px] uppercase tracking-wider text-ink-soft mb-1.5 block">
                    {t.jobRoleLabel}
                  </label>
                  <Input value={role} onChange={(e) => setRole(e.target.value)} className="text-xs h-10" />
                </div>

                <div>
                  <label className="font-mono text-[11px] uppercase tracking-wider text-ink-soft mb-1.5 block">
                    {t.bioLabel}
                  </label>
                  <textarea
                    value={bio}
                    onChange={(e) => setBio(e.target.value)}
                    rows={3}
                    className="w-full rounded-sm border border-line bg-paper p-3 text-xs text-ink focus:outline-none focus:border-ink"
                  />
                </div>
              </div>

              <div className="flex items-center gap-3 pt-2">
                <Button type="submit" variant="accent" className="text-xs">
                  {t.saveChangesBtn}
                </Button>
                {savedSuccess && (
                  <span className="text-xs font-medium text-moss flex items-center gap-1">
                    <Check className="w-4 h-4" strokeWidth={1.5} />
                    {t.profileUpdatedToast}
                  </span>
                )}
              </div>
            </form>
          )}

          {activeTab === "av" && (
            <div className="space-y-6 max-w-xl">
              <div>
                <h3 className="font-editorial text-xl font-medium text-ink">{t.avHeading}</h3>
                <p className="text-xs text-ink-soft mt-0.5">{t.avDesc}</p>
              </div>

              <div>
                <label className="font-mono text-[11px] uppercase tracking-wider text-ink-soft mb-2 block">
                  {t.cameraPreview}
                </label>
                <div className="relative w-full h-48 rounded-sm bg-room text-paper border border-ink shadow-hard-sm flex flex-col items-center justify-center p-4 text-center">
                  <Camera className="w-7 h-7 text-paper/65 mb-2" strokeWidth={1.5} />
                  <p className="text-xs text-paper/75">
                    {isVietnamese
                      ? "Kiểm tra camera trực tiếp tại trang Sảnh chờ thiết bị (/join)."
                      : "Preview your live camera in the Pre-join Lobby (/join)."}
                  </p>
                </div>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="font-mono text-[11px] uppercase tracking-wider text-ink-soft mb-1.5 flex items-center gap-1.5">
                    <Camera className="w-3.5 h-3.5 text-accent" strokeWidth={1.5} />
                    <span>{t.cameraSelect}</span>
                  </label>
                  <select
                    value={cameraDevice}
                    onChange={(e) => setCameraDevice(e.target.value)}
                    className="w-full h-10 rounded-sm border border-line bg-paper px-3 text-xs text-ink"
                  >
                    <option>Camera mặc định (720p)</option>
                    <option>Webcam gắn ngoài HD</option>
                  </select>
                </div>

                <div>
                  <label className="font-mono text-[11px] uppercase tracking-wider text-ink-soft mb-1.5 flex items-center gap-1.5">
                    <Mic className="w-3.5 h-3.5 text-moss" strokeWidth={1.5} />
                    <span>{t.micSelect}</span>
                  </label>
                  <select
                    value={micDevice}
                    onChange={(e) => setMicDevice(e.target.value)}
                    className="w-full h-10 rounded-sm border border-line bg-paper px-3 text-xs text-ink"
                  >
                    <option>Micro hệ thống</option>
                    <option>Tai nghe có micro</option>
                  </select>

                  <div className="bg-paper-deep/60 border border-line mt-2.5 p-3.5 rounded-sm space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-ink-soft font-medium">{t.micInputLevel}</span>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => setIsMicTesting(!isMicTesting)}
                        className="h-7 text-[11px]"
                      >
                        {isMicTesting ? t.stopTestMicBtn : t.testMicBtn}
                      </Button>
                    </div>
                    <div className="h-2 w-full bg-paper border border-line overflow-hidden">
                      <div
                        className="h-full bg-moss transition-all duration-150"
                        style={{ width: `${micVolume}%` }}
                      />
                    </div>
                  </div>
                </div>

                <div>
                  <label className="font-mono text-[11px] uppercase tracking-wider text-ink-soft mb-1.5 flex items-center gap-1.5">
                    <Volume2 className="w-3.5 h-3.5 text-ink" strokeWidth={1.5} />
                    <span>{t.speakerSelect}</span>
                  </label>
                  <div className="flex gap-2">
                    <select
                      value={speakerDevice}
                      onChange={(e) => setSpeakerDevice(e.target.value)}
                      className="flex-1 h-10 rounded-sm border border-line bg-paper px-3 text-xs text-ink"
                    >
                      <option>Loa mặc định</option>
                      <option>Tai nghe Bluetooth</option>
                    </select>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() =>
                        toast(isVietnamese ? "Đang phát âm thanh kiểm tra loa." : "Playing speaker chime.")
                      }
                      className="text-xs shrink-0 h-10"
                    >
                      {t.playTestChime}
                    </Button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === "appearance" && (
            <div className="space-y-6 max-w-xl">
              <div>
                <h3 className="font-editorial text-xl font-medium text-ink">{t.appearanceHeading}</h3>
                <p className="text-xs text-ink-soft mt-0.5">{t.appearanceDesc}</p>
              </div>

              <div className="bg-paper-deep/55 border border-line p-4 rounded-sm space-y-3">
                <div className="flex items-center gap-2">
                  <Globe className="w-4 h-4 text-accent" strokeWidth={1.5} />
                  <span className="font-mono text-xs uppercase tracking-wider text-ink">{t.languageSettingLabel}</span>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setLanguage("vi")}
                    className={`p-3 rounded-sm border flex items-center justify-between text-xs font-medium transition-colors cursor-pointer ${
                      language === "vi"
                        ? "bg-paper border-ink text-ink shadow-hard-sm"
                        : "bg-paper/60 border-line text-ink-soft hover:border-ink"
                    }`}
                  >
                    <span>VI · Tiếng Việt</span>
                    {language === "vi" && <Check className="w-4 h-4 text-accent" strokeWidth={1.5} />}
                  </button>

                  <button
                    type="button"
                    onClick={() => setLanguage("en")}
                    className={`p-3 rounded-sm border flex items-center justify-between text-xs font-medium transition-colors cursor-pointer ${
                      language === "en"
                        ? "bg-paper border-ink text-ink shadow-hard-sm"
                        : "bg-paper/60 border-line text-ink-soft hover:border-ink"
                    }`}
                  >
                    <span>EN · English</span>
                    {language === "en" && <Check className="w-4 h-4 text-accent" strokeWidth={1.5} />}
                  </button>
                </div>
              </div>

              <div>
                <label className="font-mono text-[11px] uppercase tracking-wider text-ink-soft mb-2 block">
                  {isVietnamese ? "Phong cách giao diện" : "Theme Preset"}
                </label>
                <div className="grid grid-cols-3 gap-3">
                  {[
                    { id: "paper" as AppTheme, tag: "PAPER", label: isVietnamese ? "Giấy ấm" : "Warm Paper", box: "bg-[#F4EEE3] text-[#1F1B16] border-[#D6CAB6]" },
                    { id: "room" as AppTheme, tag: "ROOM", label: isVietnamese ? "Phòng tối ấm" : "Warm Room", box: "bg-[#1C1814] text-[#F4EEE3] border-[#4D4237]" },
                    { id: "system" as AppTheme, tag: "AUTO", label: isVietnamese ? "Theo hệ thống" : "System", box: "bg-paper-deep text-ink border-line" },
                  ].map((item) => (
                    <button
                      type="button"
                      key={item.id}
                      onClick={() => {
                        setTheme(item.id);
                        toast(
                          isVietnamese
                            ? `Đã chuyển giao diện: ${item.label}`
                            : `Theme set to ${item.label}`
                        );
                      }}
                      className={`p-3 rounded-sm border cursor-pointer text-center transition-colors ${
                        theme === item.id ? "border-ink bg-paper shadow-hard-sm" : "border-line hover:border-ink"
                      }`}
                    >
                      <div className={`h-9 rounded-sm border mb-2 flex items-center justify-center font-mono text-[11px] ${item.box}`}>
                        {item.tag}
                      </div>
                      <span className="text-xs font-medium text-ink">{item.label}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-4 pt-4 border-t border-line">
                <div className="flex items-center justify-between">
                  <div>
                    <h4 className="text-xs font-medium text-ink">{t.autoHideControlsLabel}</h4>
                    <p className="text-[11px] text-ink-soft">{t.autoHideControlsDesc}</p>
                  </div>
                  <Switch checked={autoHideControls} onCheckedChange={setAutoHideControls} />
                </div>

                <div className="flex items-center justify-between">
                  <div>
                    <h4 className="text-xs font-medium text-ink">{t.speakingRippleLabel}</h4>
                    <p className="text-[11px] text-ink-soft">{t.speakingRippleDesc}</p>
                  </div>
                  <Switch checked={showSpeakingGlow} onCheckedChange={setShowSpeakingGlow} />
                </div>
              </div>
            </div>
          )}

          {activeTab === "notifications" && (
            <div className="space-y-6 max-w-xl">
              <div>
                <h3 className="font-editorial text-xl font-medium text-ink">{t.notificationsHeading}</h3>
                <p className="text-xs text-ink-soft mt-0.5">{t.notificationsDesc}</p>
              </div>

              <div className="space-y-3">
                <div className="bg-paper-deep/55 border border-line flex items-center justify-between p-4 rounded-sm">
                  <div>
                    <h4 className="text-xs font-medium text-ink">{t.emailNotifsLabel}</h4>
                    <p className="text-[11px] text-ink-soft">{t.emailNotifsDesc}</p>
                  </div>
                  <Switch
                    checked={emailNotifs}
                    onCheckedChange={(v) => handleToggleNotificationPref("emailNotifs", v)}
                  />
                </div>

                <div className="bg-paper-deep/55 border border-line flex items-center justify-between p-4 rounded-sm">
                  <div>
                    <h4 className="text-xs font-medium text-ink">{t.remindersLabel}</h4>
                    <p className="text-[11px] text-ink-soft">{t.remindersDesc}</p>
                  </div>
                  <Switch
                    checked={reminderNotifs}
                    onCheckedChange={(v) => handleToggleNotificationPref("reminderNotifs", v)}
                  />
                </div>

                <div className="bg-paper-deep/55 border border-line flex items-center justify-between p-4 rounded-sm">
                  <div>
                    <h4 className="text-xs font-medium text-ink">{t.pushNotifsLabel}</h4>
                    <p className="text-[11px] text-ink-soft">{t.pushNotifsDesc}</p>
                  </div>
                  <Switch
                    checked={pushNotifs}
                    onCheckedChange={(v) => handleToggleNotificationPref("pushNotifs", v)}
                  />
                </div>
              </div>
            </div>
          )}

          {activeTab === "security" && (
            <div className="space-y-6 max-w-xl">
              <div>
                <h3 className="font-editorial text-xl font-medium text-ink">{t.securityHeading}</h3>
                <p className="text-xs text-ink-soft mt-0.5">{t.securityDesc}</p>
              </div>

              <div className="space-y-3">
                <h4 className="font-mono text-[11px] uppercase tracking-wider text-ink-soft">{t.activeSessions}</h4>
                {sessions.length === 0 ? (
                  <div className="p-4 rounded-sm border border-ink bg-paper flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <Laptop className="w-5 h-5 text-accent" strokeWidth={1.5} />
                      <div>
                        <p className="text-xs font-medium text-ink">{t.thisDevice}</p>
                        <p className="font-mono text-[10px] text-moss">
                          {isVietnamese ? "Phiên hiện tại đang hoạt động" : "Current active browser session"}
                        </p>
                      </div>
                    </div>
                    <span className="w-2 h-2 rounded-full bg-moss" />
                  </div>
                ) : (
                  sessions.map((s) => (
                    <div
                      key={s.id}
                      className={`p-4 rounded-sm flex items-center justify-between ${
                        s.current
                          ? "border border-ink bg-paper"
                          : "border border-line bg-paper-deep/40"
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        {s.current ? (
                          <Laptop className="w-5 h-5 text-accent" strokeWidth={1.5} />
                        ) : (
                          <Smartphone className="w-5 h-5 text-ink-soft" strokeWidth={1.5} />
                        )}
                        <div>
                          <p className="text-xs font-medium text-ink">
                            {s.current
                              ? t.thisDevice
                              : isVietnamese
                              ? `Phiên đăng nhập #${s.id.slice(-6).toUpperCase()}`
                              : `Session #${s.id.slice(-6).toUpperCase()}`}
                          </p>
                          <p className={`font-mono text-[10px] ${s.current ? "text-moss" : "text-ink-soft"}`}>
                            {s.current
                              ? isVietnamese
                                ? "Phiên hiện tại đang hoạt động"
                                : "Current active session"
                              : s.createdAt
                              ? `${isVietnamese ? "Tạo lúc" : "Created"} ${new Date(s.createdAt).toLocaleString()}`
                              : isVietnamese
                              ? "Đăng nhập gần đây"
                              : "Recent session"}
                          </p>
                        </div>
                      </div>
                      {s.current ? (
                        <span className="w-2 h-2 rounded-full bg-moss" />
                      ) : (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => handleRevokeSession(s.id)}
                          className="h-7 text-xs text-danger border-danger/40"
                        >
                          {t.revokeSession}
                        </Button>
                      )}
                    </div>
                  ))
                )}
              </div>

              <div className="pt-4 border-t border-line space-y-3">
                <h4 className="font-mono text-[11px] uppercase tracking-wider text-ink-soft">{t.changePassword}</h4>
                <form onSubmit={handleChangePassword} className="space-y-2.5">
                  <Input
                    type="password"
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    placeholder={t.currentPassword}
                    className="text-xs h-10"
                  />
                  <Input
                    type="password"
                    required
                    minLength={6}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder={t.newPassword}
                    className="text-xs h-10"
                  />
                  <Button type="submit" variant="accent" size="sm" disabled={changingPassword} className="text-xs mt-1">
                    {changingPassword
                      ? isVietnamese
                        ? "Đang cập nhật..."
                        : "Updating..."
                      : t.updatePasswordBtn}
                  </Button>
                </form>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
