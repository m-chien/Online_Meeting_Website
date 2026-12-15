"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  Search,
  UserPlus,
  Video,
  Mail,
  Check,
  X,
  UserMinus,
  Users,
  Clock,
  Send,
  ChevronDown,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { getInitials } from "@/lib/utils";
import { useLanguage } from "@/lib/i18n";
import { useActiveMeeting } from "@/lib/active-meeting";
import {
  friendApi,
  meetingApi,
  type ApiFriendRelation,
  type ApiFriendsOverview,
  type ApiMeeting,
} from "@/lib/api";

export default function ContactsPage() {
  const router = useRouter();
  const { t, isVietnamese } = useLanguage();
  const { isBlockedFromAction, notifyBlocked } = useActiveMeeting();

  const [tab, setTab] = React.useState<"friends" | "requests" | "discover">("friends");
  const [search, setSearch] = React.useState("");
  const [overview, setOverview] = React.useState<ApiFriendsOverview>({
    friends: [],
    incomingRequests: [],
    outgoingRequests: [],
  });
  const [directory, setDirectory] = React.useState<ApiFriendRelation[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [busyId, setBusyId] = React.useState<string | null>(null);

  // Add friend by email modal
  const [addFriendModalOpen, setAddFriendModalOpen] = React.useState(false);
  const [friendEmailInput, setFriendEmailInput] = React.useState("");
  const [addingByEmail, setAddingByEmail] = React.useState(false);

  // Gmail Meeting Invite modal
  const [inviteModalOpen, setInviteModalOpen] = React.useState(false);
  const [inviteEmail, setInviteEmail] = React.useState("");
  const [selectedInviteEmails, setSelectedInviteEmails] = React.useState<string[]>([]);
  const [friendDropdownOpen, setFriendDropdownOpen] = React.useState(false);
  const [meetings, setMeetings] = React.useState<ApiMeeting[]>([]);
  const [selectedMeetingId, setSelectedMeetingId] = React.useState<string>("");
  const [sendingInvite, setSendingInvite] = React.useState(false);
  const [invitedSuccess, setInvitedSuccess] = React.useState(false);

  const refreshFriends = React.useCallback(async () => {
    try {
      const [ov, dir] = await Promise.all([
        friendApi.getOverview(),
        friendApi.searchDirectory(search || undefined),
      ]);
      if (ov) setOverview(ov);
      if (Array.isArray(dir)) setDirectory(dir);
    } catch {
      // Fallback safely if unauthenticated
    } finally {
      setLoading(false);
    }
  }, [search]);

  React.useEffect(() => {
    let active = true;
    Promise.all([
      friendApi.getOverview(),
      friendApi.searchDirectory(search || undefined),
    ])
      .then(([ov, dir]) => {
        if (!active) return;
        if (ov) setOverview(ov);
        if (Array.isArray(dir)) setDirectory(dir);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [search]);

  React.useEffect(() => {
    if (!inviteModalOpen) return;
    meetingApi
      .getMeetings({ size: 20, scope: "mine" })
      .then((res) => {
        const list = (res?.content || []).filter(
          (m) => m.status !== "ENDED" && m.status !== "CANCELLED"
        );
        setMeetings(list);
        if (list.length > 0 && !selectedMeetingId) {
          setSelectedMeetingId(list[0].id);
        }
      })
      .catch(() => {});
  }, [inviteModalOpen, selectedMeetingId]);

  const handleOpenGmailInviteFor = (email?: string) => {
    if (email) {
      setSelectedInviteEmails([email]);
      setInviteEmail(email);
    } else {
      setSelectedInviteEmails([]);
      setInviteEmail("");
    }
    setFriendDropdownOpen(false);
    setInvitedSuccess(false);
    setInviteModalOpen(true);
  };

  const toggleFriendForInvite = (email: string) => {
    const clean = email.trim();
    if (!clean) return;
    setSelectedInviteEmails((prev) => {
      const exists = prev.some((item) => item.toLowerCase() === clean.toLowerCase());
      const next = exists
        ? prev.filter((item) => item.toLowerCase() !== clean.toLowerCase())
        : [...prev, clean];
      setInviteEmail(next.join(", "));
      return next;
    });
  };

  const handleSelectAllFriendsForInvite = () => {
    const allEmails = overview.friends
      .map((f) => f.user.email?.trim())
      .filter((e): e is string => Boolean(e));
    setSelectedInviteEmails(allEmails);
    setInviteEmail(allEmails.join(", "));
  };

  const handleStartCallWith = async (relation: ApiFriendRelation) => {
    if (isBlockedFromAction()) {
      notifyBlocked(isVietnamese);
      return;
    }
    const peer = relation.user;
    setBusyId(peer.id);
    try {
      const callTitle = isVietnamese
        ? `Họp trực tiếp với ${peer.fullName}`
        : `Direct sync with ${peer.fullName}`;
      const created = await meetingApi.createInstantMeeting({
        title: callTitle,
        allowChat: true,
        allowScreenShare: true,
        allowGuest: true,
      });

      // Optionally also email friend the live link cleanly in background
      if (peer.email) {
        const origin = typeof window !== "undefined" ? window.location.origin : "http://localhost:3000";
        void meetingApi
          .inviteByEmail(created.id, peer.email, `${origin}/meeting/${created.meetingCode}`)
          .catch(() => {});
      }

      router.push(
        `/meeting/${created.meetingCode}?title=${encodeURIComponent(created.title)}`
      );
    } catch (err) {
      toast.error(
        err instanceof Error
          ? err.message
          : isVietnamese
          ? "Không thể tạo phòng gọi trực tiếp."
          : "Could not start direct call."
      );
    } finally {
      setBusyId(null);
    }
  };

  const handleSendFriendRequest = async (payload: { targetUserId?: string; email?: string }) => {
    const actionKey = payload.targetUserId || payload.email || "req";
    setBusyId(actionKey);
    try {
      const res = await friendApi.sendRequest(payload);
      toast.success(
        res.relationStatus === "ACCEPTED"
          ? isVietnamese
            ? `Đã trở thành bạn bè với ${res.user.fullName}!`
            : `You are now friends with ${res.user.fullName}!`
          : isVietnamese
          ? `Đã gửi lời mời kết bạn tới ${res.user.fullName}`
          : `Friend request sent to ${res.user.fullName}`
      );
      await refreshFriends();
      return true;
    } catch (err) {
      toast.error(
        err instanceof Error
          ? err.message
          : isVietnamese
          ? "Không thể gửi lời mời kết bạn."
          : "Failed to send friend request."
      );
      return false;
    } finally {
      setBusyId(null);
    }
  };

  const handleSubmitAddByEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!friendEmailInput.trim() || addingByEmail) return;
    setAddingByEmail(true);
    const ok = await handleSendFriendRequest({ email: friendEmailInput.trim() });
    setAddingByEmail(false);
    if (ok) {
      setFriendEmailInput("");
      setAddFriendModalOpen(false);
    }
  };

  const handleAcceptRequest = async (rel: ApiFriendRelation) => {
    if (!rel.friendshipId) return;
    setBusyId(rel.friendshipId);
    try {
      await friendApi.acceptRequest(rel.friendshipId);
      toast.success(
        isVietnamese
          ? `Đã chấp nhận kết bạn với ${rel.user.fullName}`
          : `Accepted friend request from ${rel.user.fullName}`
      );
      await refreshFriends();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Thao tác thất bại.");
    } finally {
      setBusyId(null);
    }
  };

  const handleRemoveOrDecline = async (rel: ApiFriendRelation, mode: "unfriend" | "decline" | "cancel") => {
    if (!rel.friendshipId) return;
    setBusyId(rel.friendshipId);
    try {
      await friendApi.removeOrDecline(rel.friendshipId);
      const msg =
        mode === "unfriend"
          ? isVietnamese
            ? `Đã hủy kết bạn với ${rel.user.fullName}`
            : `Removed ${rel.user.fullName} from friends`
          : mode === "decline"
          ? isVietnamese
            ? `Đã từ chối lời mời của ${rel.user.fullName}`
            : `Declined request from ${rel.user.fullName}`
          : isVietnamese
          ? `Đã thu hồi lời mời tới ${rel.user.fullName}`
          : `Cancelled request to ${rel.user.fullName}`;
      toast.success(msg);
      await refreshFriends();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Thao tác thất bại.");
    } finally {
      setBusyId(null);
    }
  };

  const handleSendInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    if (sendingInvite) return;

    const typedEmails = inviteEmail
      .split(/[,;\s]+/)
      .map((s) => s.trim())
      .filter((s) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s));

    const uniqueEmails = Array.from(
      new Map(
        [...selectedInviteEmails, ...typedEmails]
          .filter((s) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s))
          .map((s) => [s.toLowerCase(), s])
      ).values()
    );

    if (uniqueEmails.length === 0) {
      toast.error(
        isVietnamese
          ? "Vui lòng chọn ít nhất một người bạn hoặc nhập địa chỉ email hợp lệ."
          : "Please pick at least one friend or enter a valid email address."
      );
      return;
    }

    setSendingInvite(true);
    try {
      let targetMeeting = meetings.find((m) => m.id === selectedMeetingId);
      if (!targetMeeting) {
        if (isBlockedFromAction()) {
          notifyBlocked(isVietnamese);
          setSendingInvite(false);
          return;
        }
        targetMeeting = await meetingApi.createInstantMeeting({
          title: isVietnamese ? "Cuộc họp mời qua Gmail" : "Gmail invited meeting",
          allowGuest: true,
          allowChat: true,
          allowScreenShare: true,
        });
      }
      const origin = typeof window !== "undefined" ? window.location.origin : "http://localhost:3000";
      const joinUrl = `${origin}/meeting/${targetMeeting.meetingCode}`;
      const results = await Promise.allSettled(
        uniqueEmails.map((addr) => meetingApi.inviteByEmail(targetMeeting.id, addr, joinUrl))
      );
      const sentCount = results.filter((r) => r.status === "fulfilled").length;
      if (sentCount === 0) {
        throw new Error(
          isVietnamese ? "Không thể gửi lời mời qua Gmail lúc này." : "Failed to send Gmail invitations."
        );
      }

      setInvitedSuccess(true);
      toast.success(
        sentCount === 1
          ? isVietnamese
            ? `Đã gửi thư mời qua Gmail tới ${uniqueEmails[0]}`
            : `Gmail invitation sent to ${uniqueEmails[0]}`
          : isVietnamese
          ? `Đã gửi thư mời qua Gmail tới ${sentCount} người thành công!`
          : `Sent Gmail invitations to ${sentCount} recipients!`
      );
      window.setTimeout(() => {
        setInvitedSuccess(false);
        setInviteModalOpen(false);
        setInviteEmail("");
        setSelectedInviteEmails([]);
        setFriendDropdownOpen(false);
      }, 1300);
    } catch (err) {
      toast.error(
        err instanceof Error
          ? err.message
          : isVietnamese
          ? "Không thể gửi lời mời lúc này."
          : "Could not send invitation."
      );
    } finally {
      setSendingInvite(false);
    }
  };

  const filteredFriends = overview.friends.filter((f) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      f.user.fullName.toLowerCase().includes(q) ||
      f.user.email.toLowerCase().includes(q)
    );
  });

  const pendingCount = overview.incomingRequests.length + overview.outgoingRequests.length;

  return (
    <div className="px-4 md:px-8 py-6 max-w-7xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-2xl bg-accent-soft text-accent border border-accent/20 flex items-center justify-center shrink-0">
            <Users className="w-5 h-5" />
          </div>
          <div className="space-y-0.5">
            <h1 className="text-2xl font-extrabold text-ink tracking-tight">
              {t.contactsTitle}
            </h1>
            <p className="text-sm text-ink-soft">{t.contactsSubtitle}</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 self-start sm:self-center">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setAddFriendModalOpen(true)}
            className="gap-1.5 h-9 bg-paper"
          >
            <UserPlus className="w-4 h-4" />
            <span>{isVietnamese ? "Kết bạn theo email" : "Add friend"}</span>
          </Button>
          <Button
            variant="accent"
            size="sm"
            onClick={() => handleOpenGmailInviteFor()}
            className="gap-1.5 h-9 px-4"
          >
            <Mail className="w-4 h-4" />
            <span>{isVietnamese ? "Mời họp qua Gmail" : "Invite via email"}</span>
          </Button>
        </div>
      </div>

      {/* Search + Navigation Tabs */}
      <div className="studio-card rounded-2xl p-3.5 flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-ink-soft absolute left-3 top-1/2 -translate-y-1/2" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={
              isVietnamese
                ? "Tìm tên hoặc email thành viên..."
                : "Search by name or email..."
            }
            className="pl-9 h-9"
          />
        </div>

        <div className="bg-paper-deep border border-line flex p-1 rounded-lg self-start md:self-auto overflow-x-auto">
          {[
            {
              id: "friends" as const,
              label: isVietnamese
                ? `Bạn bè (${overview.friends.length})`
                : `Friends (${overview.friends.length})`,
            },
            {
              id: "requests" as const,
              label: isVietnamese
                ? `Lời mời (${pendingCount})`
                : `Requests (${pendingCount})`,
            },
            {
              id: "discover" as const,
              label: isVietnamese
                ? `Khám phá (${directory.length})`
                : `Discover (${directory.length})`,
            },
          ].map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                tab === item.id
                  ? "bg-paper text-ink shadow-xs"
                  : "text-ink-soft hover:text-ink"
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {/* TAB 1: MY FRIENDS */}
      {tab === "friends" && (
        <>
          {loading ? (
            <div className="py-12 text-center text-sm text-ink-soft">
              {isVietnamese ? "Đang tải danh sách bạn bè..." : "Loading friends..."}
            </div>
          ) : filteredFriends.length === 0 ? (
            <div className="bg-paper border border-line rounded-xl py-16 px-6 text-center space-y-4">
              <div className="w-12 h-12 rounded-xl bg-paper-deep mx-auto flex items-center justify-center text-ink-soft">
                <Users className="w-5 h-5" />
              </div>
              <div className="space-y-1 max-w-md mx-auto">
                <h3 className="text-base font-semibold text-ink">
                  {isVietnamese ? "Bạn chưa có bạn bè nào" : "No friends yet"}
                </h3>
                <p className="text-sm text-ink-soft leading-relaxed">
                  {isVietnamese
                    ? "Chuyển sang mục Khám phá hoặc bấm Kết bạn theo email để kết nối và gọi họp nhanh."
                    : "Switch to Discover or click Add friend to connect and start instant calls."}
                </p>
              </div>
              <div className="flex items-center justify-center gap-2.5 pt-1">
                <Button variant="accent" size="sm" onClick={() => setTab("discover")}>
                  {isVietnamese ? "Tìm người dùng" : "Discover people"}
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setAddFriendModalOpen(true)}
                >
                  {isVietnamese ? "Kết bạn theo email" : "Add by email"}
                </Button>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {filteredFriends.map((rel) => {
                const peer = rel.user;
                const isBusy = busyId === peer.id || busyId === rel.friendshipId;
                return (
                  <div
                    key={rel.friendshipId || peer.id}
                    className="studio-card studio-card-hover rounded-2xl p-5 flex flex-col justify-between"
                  >
                    <div>
                      <div className="flex items-start justify-between">
                        <div className="relative">
                          <Avatar className="w-11 h-11 border border-line">
                            {peer.avatarUrl ? <AvatarImage src={peer.avatarUrl} alt={peer.fullName} /> : null}
                            <AvatarFallback className="bg-paper-deep text-ink text-xs font-semibold">
                              {getInitials(peer.fullName)}
                            </AvatarFallback>
                          </Avatar>
                          <span className="absolute bottom-0 right-0 w-3 h-3 rounded-full border-2 border-paper bg-moss" />
                        </div>

                        <Badge variant="success">
                          {isVietnamese ? "Bạn bè" : "Friend"}
                        </Badge>
                      </div>

                      <div className="mt-3.5">
                        <h3 className="text-sm font-semibold text-ink truncate">
                          {peer.fullName}
                        </h3>
                        <p className="text-xs text-ink-soft truncate mt-0.5">
                          {peer.bio || peer.accountRole || (isVietnamese ? "Thành viên" : "Member")}
                        </p>

                        <div className="flex items-center gap-1.5 mt-2.5 text-xs text-ink-soft truncate">
                          <Mail className="w-3.5 h-3.5 shrink-0" />
                          <span className="truncate">{peer.email}</span>
                        </div>
                      </div>
                    </div>

                    <div className="mt-4 pt-3.5 border-t border-line flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleOpenGmailInviteFor(peer.email)}
                          title={isVietnamese ? "Mời họp qua Gmail" : "Invite via Gmail"}
                          className="p-2 rounded-lg border border-line hover:bg-paper-deep text-ink-soft hover:text-accent transition-colors cursor-pointer"
                        >
                          <Mail className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleRemoveOrDecline(rel, "unfriend")}
                          title={isVietnamese ? "Hủy kết bạn" : "Unfriend"}
                          className="p-2 rounded-lg border border-line hover:border-danger/40 hover:bg-danger/5 text-ink-soft hover:text-danger transition-colors cursor-pointer"
                        >
                          <UserMinus className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <Button
                        size="sm"
                        variant="accent"
                        disabled={isBusy}
                        onClick={() => handleStartCallWith(rel)}
                        className="text-xs h-8 px-3 gap-1.5"
                      >
                        <Video className="w-3.5 h-3.5" />
                        <span>{t.callAction}</span>
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </>
      )}

      {/* TAB 2: FRIEND REQUESTS */}
      {tab === "requests" && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Incoming */}
          <div className="studio-card rounded-2xl p-5 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-line">
              <h2 className="text-base font-semibold text-ink">
                {isVietnamese ? "Lời mời đã nhận" : "Incoming requests"}
              </h2>
              <Badge variant="accent">{overview.incomingRequests.length}</Badge>
            </div>

            {overview.incomingRequests.length === 0 ? (
              <p className="text-xs text-ink-soft py-8 text-center">
                {isVietnamese ? "Không có lời mời kết bạn nào đang chờ." : "No pending incoming requests."}
              </p>
            ) : (
              <div className="space-y-3">
                {overview.incomingRequests.map((rel) => {
                  const isBusy = busyId === rel.friendshipId;
                  return (
                    <div
                      key={rel.friendshipId}
                      className="p-3.5 rounded-xl border border-line bg-paper-deep/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <Avatar className="w-10 h-10 border border-line shrink-0">
                          {rel.user.avatarUrl ? <AvatarImage src={rel.user.avatarUrl} alt={rel.user.fullName} /> : null}
                          <AvatarFallback className="bg-paper text-ink text-xs font-medium">
                            {getInitials(rel.user.fullName)}
                          </AvatarFallback>
                        </Avatar>
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-ink truncate">{rel.user.fullName}</p>
                          <p className="text-xs text-ink-soft truncate">{rel.user.email}</p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <Button
                          size="sm"
                          variant="accent"
                          disabled={isBusy}
                          onClick={() => handleAcceptRequest(rel)}
                          className="h-8 text-xs gap-1"
                        >
                          <Check className="w-3.5 h-3.5" />
                          <span>{isVietnamese ? "Chấp nhận" : "Accept"}</span>
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={isBusy}
                          onClick={() => handleRemoveOrDecline(rel, "decline")}
                          className="h-8 text-xs text-danger border-danger/30 hover:bg-danger/5 gap-1"
                        >
                          <X className="w-3.5 h-3.5" />
                          <span>{isVietnamese ? "Từ chối" : "Decline"}</span>
                        </Button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Outgoing */}
          <div className="studio-card rounded-2xl p-5 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-line">
              <h2 className="text-base font-semibold text-ink">
                {isVietnamese ? "Lời mời đã gửi" : "Sent requests"}
              </h2>
              <Badge variant="outline">{overview.outgoingRequests.length}</Badge>
            </div>

            {overview.outgoingRequests.length === 0 ? (
              <p className="text-xs text-ink-soft py-8 text-center">
                {isVietnamese ? "Bạn chưa gửi lời mời kết bạn nào." : "No outgoing friend requests."}
              </p>
            ) : (
              <div className="space-y-3">
                {overview.outgoingRequests.map((rel) => {
                  const isBusy = busyId === rel.friendshipId;
                  return (
                    <div
                      key={rel.friendshipId}
                      className="p-3.5 rounded-xl border border-line bg-paper-deep/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <Avatar className="w-10 h-10 border border-line shrink-0">
                          {rel.user.avatarUrl ? <AvatarImage src={rel.user.avatarUrl} alt={rel.user.fullName} /> : null}
                          <AvatarFallback className="bg-paper text-ink text-xs font-medium">
                            {getInitials(rel.user.fullName)}
                          </AvatarFallback>
                        </Avatar>
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-ink truncate">{rel.user.fullName}</p>
                          <p className="text-xs text-ink-soft truncate">{rel.user.email}</p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <span className="text-xs text-ink-soft flex items-center gap-1 px-2">
                          <Clock className="w-3.5 h-3.5" />
                          {isVietnamese ? "Đang chờ" : "Pending"}
                        </span>
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={isBusy}
                          onClick={() => handleRemoveOrDecline(rel, "cancel")}
                          className="h-8 text-xs text-danger border-danger/30 hover:bg-danger/5"
                        >
                          {isVietnamese ? "Thu hồi" : "Cancel"}
                        </Button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 3: DISCOVER */}
      {tab === "discover" && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {directory.map((rel) => {
            const peer = rel.user;
            const isBusy = busyId === peer.id || (rel.friendshipId ? busyId === rel.friendshipId : false);

            return (
              <div
                key={peer.id}
                className="studio-card studio-card-hover rounded-2xl p-5 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-start justify-between">
                    <Avatar className="w-11 h-11 border border-line">
                      {peer.avatarUrl ? <AvatarImage src={peer.avatarUrl} alt={peer.fullName} /> : null}
                      <AvatarFallback className="bg-paper-deep text-ink text-xs font-semibold">
                        {getInitials(peer.fullName)}
                      </AvatarFallback>
                    </Avatar>

                    <Badge
                      variant={
                        rel.relationStatus === "ACCEPTED"
                          ? "success"
                          : rel.relationStatus === "NONE"
                          ? "secondary"
                          : "warning"
                      }
                    >
                      {rel.relationStatus === "ACCEPTED"
                        ? isVietnamese
                          ? "Bạn bè"
                          : "Friends"
                        : rel.relationStatus === "PENDING_SENT"
                        ? isVietnamese
                          ? "Đã gửi"
                          : "Sent"
                        : rel.relationStatus === "PENDING_RECEIVED"
                        ? isVietnamese
                          ? "Chờ bạn duyệt"
                          : "Requested you"
                        : peer.accountRole || (isVietnamese ? "Thành viên" : "Member")}
                    </Badge>
                  </div>

                  <div className="mt-3.5">
                    <h3 className="text-sm font-semibold text-ink truncate">
                      {peer.fullName}
                    </h3>
                    <div className="flex items-center gap-1.5 mt-1.5 text-xs text-ink-soft truncate">
                      <Mail className="w-3.5 h-3.5 shrink-0" />
                      <span className="truncate">{peer.email}</span>
                    </div>
                  </div>
                </div>

                <div className="mt-4 pt-3.5 border-t border-line flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => handleOpenGmailInviteFor(peer.email)}
                    title={isVietnamese ? "Mời họp qua Gmail" : "Invite via Gmail"}
                    className="p-2 rounded-lg border border-line hover:bg-paper-deep text-ink-soft hover:text-accent transition-colors cursor-pointer"
                  >
                    <Mail className="w-3.5 h-3.5" />
                  </button>

                  {rel.relationStatus === "NONE" && (
                    <Button
                      size="sm"
                      variant="accent"
                      disabled={isBusy}
                      onClick={() => handleSendFriendRequest({ targetUserId: peer.id })}
                      className="text-xs h-8 px-3 gap-1.5"
                    >
                      <UserPlus className="w-3.5 h-3.5" />
                      <span>{isVietnamese ? "Kết bạn" : "Add friend"}</span>
                    </Button>
                  )}

                  {rel.relationStatus === "PENDING_SENT" && (
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={isBusy}
                      onClick={() => handleRemoveOrDecline(rel, "cancel")}
                      className="text-xs h-8 px-3 text-danger border-danger/30 hover:bg-danger/5"
                    >
                      {isVietnamese ? "Hủy lời mời" : "Cancel"}
                    </Button>
                  )}

                  {rel.relationStatus === "PENDING_RECEIVED" && (
                    <Button
                      size="sm"
                      variant="accent"
                      disabled={isBusy}
                      onClick={() => handleAcceptRequest(rel)}
                      className="text-xs h-8 px-3 gap-1"
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>{isVietnamese ? "Chấp nhận" : "Accept"}</span>
                    </Button>
                  )}

                  {rel.relationStatus === "ACCEPTED" && (
                    <Button
                      size="sm"
                      variant="accent"
                      disabled={isBusy}
                      onClick={() => handleStartCallWith(rel)}
                      className="text-xs h-8 px-3 gap-1.5"
                    >
                      <Video className="w-3.5 h-3.5" />
                      <span>{t.callAction}</span>
                    </Button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Modal: Send Friend Request by Email */}
      <Dialog open={addFriendModalOpen} onOpenChange={setAddFriendModalOpen}>
        <DialogContent className="sm:max-w-[420px] p-6">
          <form onSubmit={handleSubmitAddByEmail}>
            <DialogHeader>
              <DialogTitle className="text-lg font-semibold">
                {isVietnamese ? "Gửi lời mời kết bạn" : "Add friend by email"}
              </DialogTitle>
              <DialogDescription>
                {isVietnamese
                  ? "Nhập địa chỉ email tài khoản MeetSpace của người bạn muốn kết nối."
                  : "Enter the MeetSpace account email of the person you want to add."}
              </DialogDescription>
            </DialogHeader>

            <div className="py-4 space-y-1.5">
              <label className="text-xs font-medium text-ink block">
                {t.workEmailLabel}
              </label>
              <Input
                type="email"
                required
                value={friendEmailInput}
                onChange={(e) => setFriendEmailInput(e.target.value)}
                placeholder="banbe@gmail.com"
                className="h-10"
              />
            </div>

            <DialogFooter className="gap-2">
              <Button type="button" variant="outline" onClick={() => setAddFriendModalOpen(false)}>
                {t.cancel}
              </Button>
              <Button type="submit" variant="accent" disabled={addingByEmail} className="gap-1.5">
                <Send className="w-3.5 h-3.5" />
                <span>
                  {addingByEmail
                    ? isVietnamese
                      ? "Đang gửi..."
                      : "Sending..."
                    : isVietnamese
                    ? "Gửi lời mời"
                    : "Send request"}
                </span>
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Modal: Invite to Meeting via Gmail */}
      <Dialog open={inviteModalOpen} onOpenChange={setInviteModalOpen}>
        <DialogContent className="sm:max-w-[460px] p-6">
          <form onSubmit={handleSendInvite}>
            <DialogHeader>
              <DialogTitle className="text-lg font-semibold">
                {isVietnamese ? "Mời tham gia họp qua Gmail" : t.inviteModalTitle}
              </DialogTitle>
              <DialogDescription>
                {isVietnamese
                  ? "Chọn nhanh bạn bè từ danh bạ để tự điền email, hoặc nhập thêm email người nhận."
                  : "Quickly pick friends from your contacts to auto-fill emails, or type addresses manually."}
              </DialogDescription>
            </DialogHeader>

            <div className="py-4 space-y-3.5">
              {/* Quick Friends Dropdown Picker */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <label className="text-xs font-medium text-ink block">
                    {isVietnamese ? "Chọn nhanh từ Bạn bè" : "Pick from Friends"}
                  </label>
                  {overview.friends.length > 0 && (
                    <button
                      type="button"
                      onClick={handleSelectAllFriendsForInvite}
                      className="text-[11px] font-semibold text-accent hover:underline cursor-pointer"
                    >
                      {isVietnamese ? "Chọn tất cả" : "Select all"}
                    </button>
                  )}
                </div>

                {overview.friends.length === 0 ? (
                  <p className="text-xs text-ink-soft px-3 py-2 rounded-lg bg-paper-deep/50 border border-line">
                    {isVietnamese
                      ? "Chưa có bạn bè nào. Kết bạn trước để chọn nhanh email ở đây."
                      : "No friends yet. Add friends to pick their emails in one click."}
                  </p>
                ) : (
                  <div className="relative">
                    <button
                      type="button"
                      onClick={() => setFriendDropdownOpen((v) => !v)}
                      className="w-full h-10 px-3 rounded-lg border border-line bg-paper hover:bg-paper-deep/50 flex items-center justify-between text-xs text-ink transition-colors cursor-pointer"
                    >
                      <span className="truncate">
                        {selectedInviteEmails.length > 0
                          ? isVietnamese
                            ? `Đã chọn ${selectedInviteEmails.length} bạn bè — bấm để thêm/bớt`
                            : `${selectedInviteEmails.length} friend(s) selected — click to edit`
                          : isVietnamese
                          ? `Mở danh sách bạn bè (${overview.friends.length})`
                          : `Choose from friends (${overview.friends.length})`}
                      </span>
                      <ChevronDown
                        className={`w-4 h-4 text-ink-soft transition-transform ${
                          friendDropdownOpen ? "rotate-180" : ""
                        }`}
                      />
                    </button>

                    {friendDropdownOpen && (
                      <div className="mt-1.5 max-h-44 overflow-y-auto rounded-xl border border-line bg-paper shadow-lg p-1.5 space-y-1">
                        {overview.friends.map((rel) => {
                          const f = rel.user;
                          const isSelected = selectedInviteEmails.some(
                            (e) => e.toLowerCase() === (f.email || "").toLowerCase()
                          );
                          return (
                            <button
                              key={rel.friendshipId || f.id}
                              type="button"
                              onClick={() => toggleFriendForInvite(f.email || "")}
                              className={`w-full flex items-center justify-between gap-2.5 px-2.5 py-2 rounded-lg text-left transition-colors cursor-pointer ${
                                isSelected
                                  ? "bg-accent-soft text-accent"
                                  : "hover:bg-paper-deep text-ink"
                              }`}
                            >
                              <div className="flex items-center gap-2.5 min-w-0">
                                <Avatar className="w-7 h-7 border border-line shrink-0">
                                  {f.avatarUrl ? (
                                    <AvatarImage src={f.avatarUrl} alt={f.fullName} />
                                  ) : null}
                                  <AvatarFallback className="text-[10px] font-semibold bg-paper-deep text-ink">
                                    {getInitials(f.fullName)}
                                  </AvatarFallback>
                                </Avatar>
                                <div className="min-w-0">
                                  <p className="text-xs font-semibold truncate">{f.fullName}</p>
                                  <p className="text-[11px] text-ink-soft font-mono truncate">
                                    {f.email}
                                  </p>
                                </div>
                              </div>
                              <span
                                className={`w-4 h-4 rounded flex items-center justify-center border shrink-0 ${
                                  isSelected
                                    ? "bg-accent border-accent text-accent-ink"
                                    : "border-line bg-paper"
                                }`}
                              >
                                {isSelected && <Check className="w-3 h-3" />}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}

                {selectedInviteEmails.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {selectedInviteEmails.map((em) => {
                      const matched = overview.friends.find(
                        (rel) => rel.user.email?.toLowerCase() === em.toLowerCase()
                      );
                      return (
                        <span
                          key={em}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-accent-soft border border-accent/25 text-[11px] font-medium text-accent"
                        >
                          <span className="truncate max-w-[180px]">
                            {matched ? `${matched.user.fullName} (${em})` : em}
                          </span>
                          <button
                            type="button"
                            onClick={() => toggleFriendForInvite(em)}
                            aria-label="Xóa người nhận"
                            className="hover:text-coral cursor-pointer"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </span>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Manual Email Input (synced automatically with picked friends, supports comma-separated) */}
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-ink block">
                  {isVietnamese ? "Email nhận thư mời (có thể nhập nhiều, cách nhau dấu phẩy)" : t.workEmailLabel}
                </label>
                <Input
                  type="text"
                  value={inviteEmail}
                  onChange={(e) => setInviteEmail(e.target.value)}
                  placeholder="dongdoi@gmail.com, banbe@gmail.com"
                  className="h-10 text-xs"
                />
              </div>

              {meetings.length > 0 && (
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-ink block">
                    {isVietnamese ? "Chọn phòng họp để mời" : "Select meeting room"}
                  </label>
                  <select
                    value={selectedMeetingId}
                    onChange={(e) => setSelectedMeetingId(e.target.value)}
                    className="w-full h-10 rounded-lg border border-line bg-paper px-3 text-xs text-ink focus:outline-none focus:border-accent"
                  >
                    {meetings.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.title} ({m.meetingCode})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {invitedSuccess && (
                <div className="p-3 rounded-lg bg-moss/10 border border-moss/25 text-moss text-xs font-medium flex items-center gap-2">
                  <Check className="w-4 h-4" />
                  <span>{t.inviteSentSuccess}</span>
                </div>
              )}
            </div>

            <DialogFooter className="gap-2">
              <Button type="button" variant="outline" onClick={() => setInviteModalOpen(false)}>
                {t.cancel}
              </Button>
              <Button type="submit" variant="accent" disabled={sendingInvite}>
                {sendingInvite
                  ? isVietnamese
                    ? "Đang gửi Gmail..."
                    : "Sending..."
                  : t.sendInviteBtn}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
