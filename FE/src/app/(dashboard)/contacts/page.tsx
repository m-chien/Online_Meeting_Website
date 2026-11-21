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
      .getMeetings({ size: 20 })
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
    setInviteEmail(email || "");
    setInvitedSuccess(false);
    setInviteModalOpen(true);
  };

  const handleStartCallWith = async (relation: ApiFriendRelation) => {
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
    if (!inviteEmail.trim() || sendingInvite) return;

    setSendingInvite(true);
    try {
      let targetMeeting = meetings.find((m) => m.id === selectedMeetingId);
      if (!targetMeeting) {
        targetMeeting = await meetingApi.createInstantMeeting({
          title: isVietnamese ? "Cuộc họp mời qua Gmail" : "Gmail invited meeting",
          allowGuest: true,
          allowChat: true,
          allowScreenShare: true,
        });
      }
      const origin = typeof window !== "undefined" ? window.location.origin : "http://localhost:3000";
      const joinUrl = `${origin}/meeting/${targetMeeting.meetingCode}`;
      await meetingApi.inviteByEmail(targetMeeting.id, inviteEmail.trim(), joinUrl);
      setInvitedSuccess(true);
      toast.success(
        isVietnamese
          ? `Đã gửi thư mời qua Gmail tới ${inviteEmail.trim()}`
          : `Gmail invitation sent to ${inviteEmail.trim()}`
      );
      window.setTimeout(() => {
        setInvitedSuccess(false);
        setInviteModalOpen(false);
        setInviteEmail("");
      }, 1400);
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
    <div className="px-4 md:px-8 py-7 max-w-7xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-line">
        <div>
          <span className="font-mono text-[11px] uppercase tracking-widest text-ink-soft block mb-1.5">
            {isVietnamese ? "DANH BẠ HÀNH KHÁCH & BẠN BÈ" : "FRIENDS & DIRECTORY"}
          </span>
          <h1 className="font-editorial text-[clamp(2rem,4vw,3.25rem)] font-medium text-ink leading-[1.1] tracking-tight">
            {t.contactsTitle}
          </h1>
          <p className="text-xs sm:text-sm text-ink-soft mt-1">{t.contactsSubtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 self-start sm:self-end">
          <Button
            variant="outline"
            onClick={() => setAddFriendModalOpen(true)}
            className="flex items-center gap-1.5 text-xs"
          >
            <UserPlus className="w-4 h-4" strokeWidth={1.5} />
            <span>{isVietnamese ? "Kết bạn theo Email" : "Add Friend"}</span>
          </Button>
          <Button
            variant="accent"
            onClick={() => handleOpenGmailInviteFor()}
            className="flex items-center gap-1.5 text-xs"
          >
            <Mail className="w-4 h-4" strokeWidth={1.5} />
            <span>{isVietnamese ? "Mời họp qua Gmail" : "Invite via Email"}</span>
          </Button>
        </div>
      </div>

      {/* Search + Navigation Tabs */}
      <div className="bg-paper border border-ink rounded-sm shadow-hard-sm p-3.5 flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4">
        <div className="relative flex-1 max-w-md">
          <Search
            className="w-4 h-4 text-ink-soft absolute left-3 top-1/2 -translate-y-1/2"
            strokeWidth={1.5}
          />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={
              isVietnamese
                ? "Tìm tên hoặc email thành viên..."
                : "Search by name or email..."
            }
            className="pl-9 bg-paper-deep/45 text-xs h-9"
          />
        </div>

        <div className="bg-paper-deep border border-line flex p-1 rounded-sm self-start md:self-auto overflow-x-auto">
          {[
            {
              id: "friends" as const,
              label: isVietnamese
                ? `Bạn bè của tôi (${overview.friends.length})`
                : `My Friends (${overview.friends.length})`,
            },
            {
              id: "requests" as const,
              label: isVietnamese
                ? `Lời mời kết bạn (${pendingCount})`
                : `Friend Requests (${pendingCount})`,
            },
            {
              id: "discover" as const,
              label: isVietnamese
                ? `Tìm người dùng (${directory.length})`
                : `Discover (${directory.length})`,
            },
          ].map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-sm transition-colors cursor-pointer whitespace-nowrap ${
                tab === item.id
                  ? "bg-accent text-accent-ink border border-ink"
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
            <div className="py-12 text-center font-mono text-xs text-ink-soft">
              {isVietnamese ? "Đang tải danh sách bạn bè..." : "Loading friends..."}
            </div>
          ) : filteredFriends.length === 0 ? (
            <div className="bg-paper border border-ink rounded-sm shadow-hard p-10 text-center space-y-4">
              <div className="w-12 h-12 rounded-sm bg-paper-deep border border-line mx-auto flex items-center justify-center text-accent">
                <Users className="w-6 h-6" strokeWidth={1.5} />
              </div>
              <div className="space-y-1 max-w-md mx-auto">
                <h3 className="font-editorial text-xl font-medium text-ink">
                  {isVietnamese ? "Bạn chưa có bạn bè nào" : "No friends yet"}
                </h3>
                <p className="text-xs text-ink-soft leading-relaxed">
                  {isVietnamese
                    ? "Chuyển sang mục \"Tìm người dùng\" hoặc bấm \"Kết bạn theo Email\" để gửi lời mời kết bạn và gọi họp nhanh chỉ với 1 chạm."
                    : "Switch to Discover or click Add Friend to send a friend request."}
                </p>
              </div>
              <div className="flex items-center justify-center gap-3 pt-1">
                <Button variant="accent" size="sm" onClick={() => setTab("discover")} className="text-xs">
                  {isVietnamese ? "Tìm người dùng" : "Discover people"}
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setAddFriendModalOpen(true)}
                  className="text-xs"
                >
                  {isVietnamese ? "Kết bạn theo Email" : "Add by Email"}
                </Button>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
              {filteredFriends.map((rel) => {
                const peer = rel.user;
                const isBusy = busyId === peer.id || busyId === rel.friendshipId;
                return (
                  <div
                    key={rel.friendshipId || peer.id}
                    className="bg-paper border border-ink rounded-sm shadow-hard p-5 flex flex-col justify-between group"
                  >
                    <div>
                      <div className="flex items-start justify-between">
                        <div className="relative">
                          <Avatar className="w-12 h-12 border border-ink">
                            {peer.avatarUrl ? <AvatarImage src={peer.avatarUrl} alt={peer.fullName} /> : null}
                            <AvatarFallback className="bg-paper-deep text-ink font-mono text-sm font-medium">
                              {getInitials(peer.fullName)}
                            </AvatarFallback>
                          </Avatar>
                          <span className="absolute bottom-0 right-0 w-3 h-3 rounded-full border-2 border-paper bg-moss" />
                        </div>

                        <Badge variant="success" className="text-[10px]">
                          {isVietnamese ? "Bạn bè" : "Friend"}
                        </Badge>
                      </div>

                      <div className="mt-4">
                        <h3 className="font-editorial text-lg font-medium text-ink group-hover:text-accent transition-colors truncate">
                          {peer.fullName}
                        </h3>
                        <p className="text-xs text-ink-soft truncate mt-0.5">
                          {peer.bio || peer.accountRole || (isVietnamese ? "Thành viên" : "Member")}
                        </p>

                        <div className="flex items-center gap-1.5 mt-2.5 text-[11px] text-ink-soft font-mono truncate">
                          <Mail className="w-3.5 h-3.5 text-accent shrink-0" strokeWidth={1.5} />
                          <span className="truncate">{peer.email}</span>
                        </div>
                      </div>
                    </div>

                    <div className="mt-5 pt-3.5 border-t border-line flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleOpenGmailInviteFor(peer.email)}
                          title={isVietnamese ? "Mời họp qua Gmail" : "Invite to meeting via Gmail"}
                          className="p-2 rounded-sm border border-line bg-paper-deep/45 hover:border-ink text-ink-soft hover:text-accent transition-colors cursor-pointer"
                        >
                          <Mail className="w-3.5 h-3.5" strokeWidth={1.5} />
                        </button>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleRemoveOrDecline(rel, "unfriend")}
                          title={isVietnamese ? "Hủy kết bạn" : "Unfriend"}
                          className="p-2 rounded-sm border border-line bg-paper-deep/45 hover:border-danger text-ink-soft hover:text-danger transition-colors cursor-pointer"
                        >
                          <UserMinus className="w-3.5 h-3.5" strokeWidth={1.5} />
                        </button>
                      </div>

                      <Button
                        size="sm"
                        variant="accent"
                        disabled={isBusy}
                        onClick={() => handleStartCallWith(rel)}
                        className="text-xs h-8 px-3 flex items-center gap-1.5"
                      >
                        <Video className="w-3.5 h-3.5" strokeWidth={1.5} />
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

      {/* TAB 2: FRIEND REQUESTS (INCOMING & OUTGOING) */}
      {tab === "requests" && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Incoming */}
          <div className="bg-paper border border-ink rounded-sm shadow-hard p-5 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-line">
              <h2 className="font-editorial text-xl font-medium text-ink">
                {isVietnamese ? "Lời mời đã nhận" : "Incoming Requests"}
              </h2>
              <Badge variant="accent" className="text-[10px]">
                {overview.incomingRequests.length}
              </Badge>
            </div>

            {overview.incomingRequests.length === 0 ? (
              <p className="text-xs text-ink-soft py-6 text-center">
                {isVietnamese ? "Không có lời mời kết bạn nào đang chờ." : "No pending incoming requests."}
              </p>
            ) : (
              <div className="space-y-3">
                {overview.incomingRequests.map((rel) => {
                  const isBusy = busyId === rel.friendshipId;
                  return (
                    <div
                      key={rel.friendshipId}
                      className="p-3.5 rounded-sm border border-line bg-paper-deep/40 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <Avatar className="w-10 h-10 border border-ink shrink-0">
                          {rel.user.avatarUrl ? <AvatarImage src={rel.user.avatarUrl} alt={rel.user.fullName} /> : null}
                          <AvatarFallback className="bg-paper text-ink font-mono text-xs">
                            {getInitials(rel.user.fullName)}
                          </AvatarFallback>
                        </Avatar>
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-ink truncate">{rel.user.fullName}</p>
                          <p className="font-mono text-[11px] text-ink-soft truncate">{rel.user.email}</p>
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
                          <Check className="w-3.5 h-3.5" strokeWidth={1.5} />
                          <span>{isVietnamese ? "Chấp nhận" : "Accept"}</span>
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={isBusy}
                          onClick={() => handleRemoveOrDecline(rel, "decline")}
                          className="h-8 text-xs text-danger border-danger/40 gap-1"
                        >
                          <X className="w-3.5 h-3.5" strokeWidth={1.5} />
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
          <div className="bg-paper border border-ink rounded-sm shadow-hard p-5 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-line">
              <h2 className="font-editorial text-xl font-medium text-ink">
                {isVietnamese ? "Lời mời đã gửi" : "Sent Requests"}
              </h2>
              <Badge variant="outline" className="text-[10px]">
                {overview.outgoingRequests.length}
              </Badge>
            </div>

            {overview.outgoingRequests.length === 0 ? (
              <p className="text-xs text-ink-soft py-6 text-center">
                {isVietnamese ? "Bạn chưa gửi lời mời kết bạn nào." : "No outgoing friend requests."}
              </p>
            ) : (
              <div className="space-y-3">
                {overview.outgoingRequests.map((rel) => {
                  const isBusy = busyId === rel.friendshipId;
                  return (
                    <div
                      key={rel.friendshipId}
                      className="p-3.5 rounded-sm border border-line bg-paper-deep/40 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <Avatar className="w-10 h-10 border border-ink shrink-0">
                          {rel.user.avatarUrl ? <AvatarImage src={rel.user.avatarUrl} alt={rel.user.fullName} /> : null}
                          <AvatarFallback className="bg-paper text-ink font-mono text-xs">
                            {getInitials(rel.user.fullName)}
                          </AvatarFallback>
                        </Avatar>
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-ink truncate">{rel.user.fullName}</p>
                          <p className="font-mono text-[11px] text-ink-soft truncate">{rel.user.email}</p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <span className="font-mono text-[10px] uppercase tracking-wider text-ink-soft flex items-center gap-1 px-2">
                          <Clock className="w-3 h-3" strokeWidth={1.5} />
                          {isVietnamese ? "Đang chờ" : "Pending"}
                        </span>
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={isBusy}
                          onClick={() => handleRemoveOrDecline(rel, "cancel")}
                          className="h-8 text-xs text-danger border-danger/40"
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

      {/* TAB 3: DISCOVER ALL USERS */}
      {tab === "discover" && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
          {directory.map((rel) => {
            const peer = rel.user;
            const isBusy = busyId === peer.id || (rel.friendshipId ? busyId === rel.friendshipId : false);

            return (
              <div
                key={peer.id}
                className="bg-paper border border-ink rounded-sm shadow-hard p-5 flex flex-col justify-between group"
              >
                <div>
                  <div className="flex items-start justify-between">
                    <Avatar className="w-12 h-12 border border-ink">
                      {peer.avatarUrl ? <AvatarImage src={peer.avatarUrl} alt={peer.fullName} /> : null}
                      <AvatarFallback className="bg-paper-deep text-ink font-mono text-sm font-medium">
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
                      className="text-[10px]"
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

                  <div className="mt-4">
                    <h3 className="font-editorial text-lg font-medium text-ink group-hover:text-accent transition-colors truncate">
                      {peer.fullName}
                    </h3>
                    <div className="flex items-center gap-1.5 mt-2 text-[11px] text-ink-soft font-mono truncate">
                      <Mail className="w-3.5 h-3.5 text-accent shrink-0" strokeWidth={1.5} />
                      <span className="truncate">{peer.email}</span>
                    </div>
                  </div>
                </div>

                <div className="mt-5 pt-3.5 border-t border-line flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => handleOpenGmailInviteFor(peer.email)}
                    title={isVietnamese ? "Mời họp qua Gmail" : "Invite via Gmail"}
                    className="p-2 rounded-sm border border-line bg-paper-deep/45 hover:border-ink text-ink-soft hover:text-accent transition-colors cursor-pointer"
                  >
                    <Mail className="w-3.5 h-3.5" strokeWidth={1.5} />
                  </button>

                  {rel.relationStatus === "NONE" && (
                    <Button
                      size="sm"
                      variant="accent"
                      disabled={isBusy}
                      onClick={() => handleSendFriendRequest({ targetUserId: peer.id })}
                      className="text-xs h-8 px-3 gap-1.5"
                    >
                      <UserPlus className="w-3.5 h-3.5" strokeWidth={1.5} />
                      <span>{isVietnamese ? "Kết bạn" : "Add Friend"}</span>
                    </Button>
                  )}

                  {rel.relationStatus === "PENDING_SENT" && (
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={isBusy}
                      onClick={() => handleRemoveOrDecline(rel, "cancel")}
                      className="text-xs h-8 px-3 text-danger border-danger/40"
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
                      <Check className="w-3.5 h-3.5" strokeWidth={1.5} />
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
                      <Video className="w-3.5 h-3.5" strokeWidth={1.5} />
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
              <DialogTitle className="font-editorial text-2xl font-medium">
                {isVietnamese ? "Gửi lời mời kết bạn" : "Add Friend by Email"}
              </DialogTitle>
              <DialogDescription>
                {isVietnamese
                  ? "Nhập địa chỉ email tài khoản MeetSpace của người bạn muốn kết nối."
                  : "Enter the MeetSpace account email of the person you want to add."}
              </DialogDescription>
            </DialogHeader>

            <div className="py-4">
              <label className="font-mono text-[11px] uppercase tracking-wider text-ink-soft mb-1.5 block">
                {t.workEmailLabel}
              </label>
              <Input
                type="email"
                required
                value={friendEmailInput}
                onChange={(e) => setFriendEmailInput(e.target.value)}
                placeholder="banbe@gmail.com"
                className="text-xs h-10"
              />
            </div>

            <DialogFooter className="gap-2 sm:gap-2">
              <Button type="button" variant="outline" onClick={() => setAddFriendModalOpen(false)}>
                {t.cancel}
              </Button>
              <Button type="submit" variant="accent" disabled={addingByEmail} className="gap-1.5">
                <Send className="w-3.5 h-3.5" strokeWidth={1.5} />
                <span>
                  {addingByEmail
                    ? isVietnamese
                      ? "Đang gửi..."
                      : "Sending..."
                    : isVietnamese
                    ? "Gửi lời mời"
                    : "Send Request"}
                </span>
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Modal: Invite to Meeting via Gmail */}
      <Dialog open={inviteModalOpen} onOpenChange={setInviteModalOpen}>
        <DialogContent className="sm:max-w-[420px] p-6">
          <form onSubmit={handleSendInvite}>
            <DialogHeader>
              <DialogTitle className="font-editorial text-2xl font-medium">
                {isVietnamese ? "Mời tham gia họp qua Gmail" : t.inviteModalTitle}
              </DialogTitle>
              <DialogDescription>{t.inviteModalDesc}</DialogDescription>
            </DialogHeader>

            <div className="py-4 space-y-3">
              <div>
                <label className="font-mono text-[11px] uppercase tracking-wider text-ink-soft mb-1.5 block">
                  {t.workEmailLabel}
                </label>
                <Input
                  type="email"
                  value={inviteEmail}
                  onChange={(e) => setInviteEmail(e.target.value)}
                  placeholder="dongdoi@gmail.com"
                  required
                  className="text-xs h-10"
                />
              </div>

              {meetings.length > 0 && (
                <div>
                  <label className="font-mono text-[11px] uppercase tracking-wider text-ink-soft mb-1.5 block">
                    {isVietnamese ? "Chọn phòng họp để mời" : "Select Meeting Room"}
                  </label>
                  <select
                    value={selectedMeetingId}
                    onChange={(e) => setSelectedMeetingId(e.target.value)}
                    className="w-full h-10 rounded-sm border border-line bg-paper px-3 text-xs text-ink focus:outline-none focus:border-ink"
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
                <div className="p-3 rounded-sm bg-moss/10 border border-moss/40 text-moss text-xs font-medium flex items-center gap-2">
                  <Check className="w-4 h-4" strokeWidth={1.5} />
                  <span>{t.inviteSentSuccess}</span>
                </div>
              )}
            </div>

            <DialogFooter className="gap-2 sm:gap-2">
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
