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
    <div className="px-4 md:px-8 py-6 max-w-6xl mx-auto space-y-6">
      <div className="flex items-center gap-3.5">
        <div className="w-11 h-11 rounded-2xl bg-accent-soft text-accent border border-accent/20 flex items-center justify-center shrink-0">
          <Palette className="w-5 h-5" />
        </div>
        <div className="space-y-0.5">
          <h1 className="text-2xl font-extrabold text-ink tracking-tight">
            {t.settingsTitle}
          </h1>
          <p className="text-sm text-ink-soft">{t.settingsSubtitle}</p>
        </div>
      </div>

      <div className="studio-card rounded-2xl overflow-hidden flex flex-col md:flex-row min-h-[560px]">
        <div className="w-full md:w-60 border-b md:border-b-0 md:border-r border-line bg-paper-deep/35 p-3 space-y-1 shrink-0">
          {tabItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
                  active
                    ? "bg-accent/10 text-accent"
                    : "text-ink-soft hover:text-ink hover:bg-paper-deep/70"
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>

        <div className="flex-1 p-6 md:p-8 overflow-y-auto">
          {activeTab === "profile" && (
            <form onSubmit={handleSaveProfile} className="space-y-6 max-w-xl">
              <div>
                <h3 className="text-lg font-semibold text-ink">{t.profileHeading}</h3>
                <p className="text-xs text-ink-soft mt-0.5">{t.profileDesc}</p>
              </div>

              <div className="flex items-center gap-5">
                <Avatar className="w-16 h-16 border border-line">
                  {avatarUrl ? <AvatarImage src={avatarUrl} alt={fullName || "User"} /> : null}
                  <AvatarFallback className="text-base bg-paper-deep text-ink font-semibold">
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
                  <p className="text-xs text-ink-soft">{t.photoFormatHint}</p>
                </div>
              </div>

              <div className="space-y-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-ink block">
                    {t.fullNameLabel}
                  </label>
                  <Input value={fullName} onChange={(e) => setFullName(e.target.value)} className="h-10" />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-ink block">
                    {t.workEmailField}
                  </label>
                  <Input value={email} onChange={(e) => setEmail(e.target.value)} className="h-10" />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-ink block">
                    {t.jobRoleLabel}
                  </label>
                  <Input value={role} onChange={(e) => setRole(e.target.value)} className="h-10" />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-ink block">
                    {t.bioLabel}
                  </label>
                  <textarea
                    value={bio}
                    onChange={(e) => setBio(e.target.value)}
                    rows={3}
                    className="w-full rounded-lg border border-line bg-paper p-3 text-sm text-ink focus:outline-none focus:border-accent focus:ring-2 focus:ring-accent/20"
                  />
                </div>
              </div>

              <div className="flex items-center gap-3 pt-2">
                <Button type="submit" variant="accent">
                  {t.saveChangesBtn}
                </Button>
                {savedSuccess && (
                  <span className="text-xs font-medium text-moss flex items-center gap-1">
                    <Check className="w-4 h-4" />
                    {t.profileUpdatedToast}
                  </span>
                )}
              </div>
            </form>
          )}

          {activeTab === "av" && (
            <div className="space-y-6 max-w-xl">
              <div>
                <h3 className="text-lg font-semibold text-ink">{t.avHeading}</h3>
                <p className="text-xs text-ink-soft mt-0.5">{t.avDesc}</p>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-ink block">
                  {t.cameraPreview}
                </label>
                <div className="relative w-full h-44 rounded-xl bg-room text-white border border-white/10 flex flex-col items-center justify-center p-4 text-center">
                  <Camera className="w-7 h-7 text-white/60 mb-2" />
                  <p className="text-xs text-white/75">
                    {isVietnamese
                      ? "Kiểm tra camera trực tiếp tại trang Sảnh chờ thiết bị (/join)."
                      : "Preview your live camera in the Pre-join Lobby (/join)."}
                  </p>
                </div>
              </div>

              <div className="space-y-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-ink flex items-center gap-1.5">
                    <Camera className="w-3.5 h-3.5 text-accent" />
                    <span>{t.cameraSelect}</span>
                  </label>
                  <select
                    value={cameraDevice}
                    onChange={(e) => setCameraDevice(e.target.value)}
                    className="w-full h-10 rounded-lg border border-line bg-paper px-3 text-xs text-ink focus:outline-none focus:border-accent"
                  >
                    <option>Camera mặc định (720p)</option>
                    <option>Webcam gắn ngoài HD</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-ink flex items-center gap-1.5">
                    <Mic className="w-3.5 h-3.5 text-moss" />
                    <span>{t.micSelect}</span>
                  </label>
                  <select
                    value={micDevice}
                    onChange={(e) => setMicDevice(e.target.value)}
                    className="w-full h-10 rounded-lg border border-line bg-paper px-3 text-xs text-ink focus:outline-none focus:border-accent"
                  >
                    <option>Micro hệ thống</option>
                    <option>Tai nghe có micro</option>
                  </select>

                  <div className="bg-paper-deep/50 border border-line mt-2.5 p-3.5 rounded-xl space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-ink-soft font-medium">{t.micInputLevel}</span>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => setIsMicTesting(!isMicTesting)}
                        className="h-7 text-xs"
                      >
                        {isMicTesting ? t.stopTestMicBtn : t.testMicBtn}
                      </Button>
                    </div>
                    <div className="h-2 w-full rounded-full bg-paper border border-line overflow-hidden">
                      <div
                        className="h-full bg-moss rounded-full transition-all duration-150"
                        style={{ width: `${micVolume}%` }}
                      />
                    </div>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-ink flex items-center gap-1.5">
                    <Volume2 className="w-3.5 h-3.5 text-ink-soft" />
                    <span>{t.speakerSelect}</span>
                  </label>
                  <div className="flex gap-2">
                    <select
                      value={speakerDevice}
                      onChange={(e) => setSpeakerDevice(e.target.value)}
                      className="flex-1 h-10 rounded-lg border border-line bg-paper px-3 text-xs text-ink focus:outline-none focus:border-accent"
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
                <h3 className="text-lg font-semibold text-ink">{t.appearanceHeading}</h3>
                <p className="text-xs text-ink-soft mt-0.5">{t.appearanceDesc}</p>
              </div>

              <div className="bg-paper-deep/40 border border-line p-4 rounded-xl space-y-3">
                <div className="flex items-center gap-2">
                  <Globe className="w-4 h-4 text-accent" />
                  <span className="text-xs font-semibold text-ink">{t.languageSettingLabel}</span>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setLanguage("vi")}
                    className={`p-3 rounded-lg border flex items-center justify-between text-xs font-medium transition-colors cursor-pointer ${
                      language === "vi"
                        ? "bg-paper border-accent text-ink ring-1 ring-accent/25"
                        : "bg-paper/70 border-line text-ink-soft hover:border-ink/25"
                    }`}
                  >
                    <span>Tiếng Việt</span>
                    {language === "vi" && <Check className="w-4 h-4 text-accent" />}
                  </button>

                  <button
                    type="button"
                    onClick={() => setLanguage("en")}
                    className={`p-3 rounded-lg border flex items-center justify-between text-xs font-medium transition-colors cursor-pointer ${
                      language === "en"
                        ? "bg-paper border-accent text-ink ring-1 ring-accent/25"
                        : "bg-paper/70 border-line text-ink-soft hover:border-ink/25"
                    }`}
                  >
                    <span>English</span>
                    {language === "en" && <Check className="w-4 h-4 text-accent" />}
                  </button>
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-xs font-medium text-ink block">
                  {isVietnamese ? "Chế độ hiển thị" : "Theme mode"}
                </label>
                <div className="grid grid-cols-3 gap-3">
                  {[
                    {
                      id: "paper" as AppTheme,
                      tag: isVietnamese ? "Sáng" : "Light",
                      label: isVietnamese ? "Pistachio & Clay" : "Pistachio & Clay",
                      box: "bg-[#F5F1EB] text-[#352B27] border-[#DED4C7]",
                    },
                    {
                      id: "room" as AppTheme,
                      tag: isVietnamese ? "Tối" : "Dark",
                      label: isVietnamese ? "Espresso & Sage" : "Espresso & Sage",
                      box: "bg-[#1B1715] text-[#F1EAE2] border-[#73B39F]/50",
                    },
                    {
                      id: "system" as AppTheme,
                      tag: isVietnamese ? "Tự động" : "Auto",
                      label: isVietnamese ? "Theo hệ thống" : "System",
                      box: "bg-paper-deep text-ink border-line",
                    },
                  ].map((item) => (
                    <button
                      type="button"
                      key={item.id}
                      onClick={() => {
                        setTheme(item.id);
                        toast.success(
                          isVietnamese
                            ? `Đã chuyển sang: ${item.label}`
                            : `Theme set to ${item.label}`
                        );
                      }}
                      className={`p-3 rounded-xl border cursor-pointer text-center transition-all ${
                        theme === item.id
                          ? "border-accent bg-paper ring-1 ring-accent/25"
                          : "border-line hover:border-ink/25"
                      }`}
                    >
                      <div className={`h-10 rounded-lg border mb-2 flex items-center justify-center text-xs font-medium ${item.box}`}>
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
                    <h4 className="text-sm font-medium text-ink">{t.autoHideControlsLabel}</h4>
                    <p className="text-xs text-ink-soft">{t.autoHideControlsDesc}</p>
                  </div>
                  <Switch checked={autoHideControls} onCheckedChange={setAutoHideControls} />
                </div>

                <div className="flex items-center justify-between">
                  <div>
                    <h4 className="text-sm font-medium text-ink">{t.speakingRippleLabel}</h4>
                    <p className="text-xs text-ink-soft">{t.speakingRippleDesc}</p>
                  </div>
                  <Switch checked={showSpeakingGlow} onCheckedChange={setShowSpeakingGlow} />
                </div>
              </div>
            </div>
          )}

          {activeTab === "notifications" && (
            <div className="space-y-6 max-w-xl">
              <div>
                <h3 className="text-lg font-semibold text-ink">{t.notificationsHeading}</h3>
                <p className="text-xs text-ink-soft mt-0.5">{t.notificationsDesc}</p>
              </div>

              <div className="space-y-3">
                <div className="bg-paper-deep/40 border border-line flex items-center justify-between p-4 rounded-xl">
                  <div>
                    <h4 className="text-sm font-medium text-ink">{t.emailNotifsLabel}</h4>
                    <p className="text-xs text-ink-soft">{t.emailNotifsDesc}</p>
                  </div>
                  <Switch
                    checked={emailNotifs}
                    onCheckedChange={(v) => handleToggleNotificationPref("emailNotifs", v)}
                  />
                </div>

                <div className="bg-paper-deep/40 border border-line flex items-center justify-between p-4 rounded-xl">
                  <div>
                    <h4 className="text-sm font-medium text-ink">{t.remindersLabel}</h4>
                    <p className="text-xs text-ink-soft">{t.remindersDesc}</p>
                  </div>
                  <Switch
                    checked={reminderNotifs}
                    onCheckedChange={(v) => handleToggleNotificationPref("reminderNotifs", v)}
                  />
                </div>

                <div className="bg-paper-deep/40 border border-line flex items-center justify-between p-4 rounded-xl">
                  <div>
                    <h4 className="text-sm font-medium text-ink">{t.pushNotifsLabel}</h4>
                    <p className="text-xs text-ink-soft">{t.pushNotifsDesc}</p>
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
                <h3 className="text-lg font-semibold text-ink">{t.securityHeading}</h3>
                <p className="text-xs text-ink-soft mt-0.5">{t.securityDesc}</p>
              </div>

              <div className="space-y-3">
                <h4 className="text-xs font-semibold text-ink-soft">{t.activeSessions}</h4>
                {sessions.length === 0 ? (
                  <div className="p-4 rounded-xl border border-line bg-paper flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <Laptop className="w-5 h-5 text-accent" />
                      <div>
                        <p className="text-sm font-medium text-ink">{t.thisDevice}</p>
                        <p className="text-xs text-moss">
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
                      className={`p-4 rounded-xl flex items-center justify-between border ${
                        s.current
                          ? "border-accent/40 bg-accent/5"
                          : "border-line bg-paper-deep/30"
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        {s.current ? (
                          <Laptop className="w-5 h-5 text-accent" />
                        ) : (
                          <Smartphone className="w-5 h-5 text-ink-soft" />
                        )}
                        <div>
                          <p className="text-sm font-medium text-ink">
                            {s.current
                              ? t.thisDevice
                              : isVietnamese
                              ? `Phiên đăng nhập #${s.id.slice(-6).toUpperCase()}`
                              : `Session #${s.id.slice(-6).toUpperCase()}`}
                          </p>
                          <p className={`text-xs ${s.current ? "text-moss" : "text-ink-soft"}`}>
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
                          className="h-7 text-xs text-danger border-danger/30 hover:bg-danger/5"
                        >
                          {t.revokeSession}
                        </Button>
                      )}
                    </div>
                  ))
                )}
              </div>

              <div className="pt-4 border-t border-line space-y-3">
                <h4 className="text-xs font-semibold text-ink-soft">{t.changePassword}</h4>
                <form onSubmit={handleChangePassword} className="space-y-3">
                  <Input
                    type="password"
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    placeholder={t.currentPassword}
                    className="h-10"
                  />
                  <Input
                    type="password"
                    required
                    minLength={6}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder={t.newPassword}
                    className="h-10"
                  />
                  <Button type="submit" variant="accent" size="sm" disabled={changingPassword}>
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
