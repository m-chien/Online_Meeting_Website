"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Search, UserPlus, Video, Mail, Building, Check } from "lucide-react";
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
import { Contact } from "@/types";
import { getInitials } from "@/lib/utils";
import { useLanguage } from "@/lib/i18n";
import { userApi, meetingApi, ApiUser, ApiMeeting } from "@/lib/api";
import { toast } from "sonner";

export default function ContactsPage() {
  const router = useRouter();
  const { t, isVietnamese } = useLanguage();
  const [contacts, setContacts] = React.useState<Contact[]>([]);
  const [search, setSearch] = React.useState("");
  const [filter, setFilter] = React.useState<"all" | "online" | "in_meeting" | "offline">("all");
  const [inviteModalOpen, setInviteModalOpen] = React.useState(false);
  const [inviteEmail, setInviteEmail] = React.useState("");
  const [meetings, setMeetings] = React.useState<ApiMeeting[]>([]);
  const [selectedMeetingId, setSelectedMeetingId] = React.useState<string>("");
  const [sendingInvite, setSendingInvite] = React.useState(false);
  const [invitedSuccess, setInvitedSuccess] = React.useState(false);

  React.useEffect(() => {
    userApi
      .searchUsers(search || undefined, 0, 50)
      .then((res) => {
        if (res?.content) {
          const mapped: Contact[] = res.content.map((u: ApiUser) => ({
            id: u.id,
            name: u.fullName,
            email: u.email,
            avatar: u.avatarUrl,
            role: u.accountRole || (isVietnamese ? "Thành viên" : "Member"),
            department: "MeetSpace",
            status: "online",
          }));
          setContacts(mapped);
        }
      })
      .catch(() => setContacts([]));
  }, [search, isVietnamese]);

  const filteredContacts = contacts.filter((c) => {
    const matches =
      c.name.toLowerCase().includes(search.toLowerCase()) ||
      c.email.toLowerCase().includes(search.toLowerCase()) ||
      c.department.toLowerCase().includes(search.toLowerCase()) ||
      c.role.toLowerCase().includes(search.toLowerCase());

    if (!matches) return false;
    if (filter === "all") return true;
    return c.status === filter;
  });

  const onlineCount = contacts.filter((c) => c.status === "online").length;
  const inMeetingCount = contacts.filter((c) => c.status === "in_meeting").length;

  React.useEffect(() => {
    if (!inviteModalOpen) return;
    meetingApi
      .getMeetings({ size: 20 })
      .then((res) => {
        const list = (res?.content || []).filter((m) => m.status !== "ENDED" && m.status !== "CANCELLED");
        setMeetings(list);
        if (list.length > 0 && !selectedMeetingId) {
          setSelectedMeetingId(list[0].id);
        }
      })
      .catch(() => {});
  }, [inviteModalOpen, selectedMeetingId]);

  const handleStartCallWith = (contact: Contact) => {
    const cleanName = contact.name.toLowerCase().replace(/\s+/g, "-");
    const roomId = `call-${cleanName}-${contact.id}`;
    const callTitle = isVietnamese ? `Họp trực tiếp với ${contact.name}` : `Direct sync with ${contact.name}`;
    router.push(`/meeting/${roomId}?title=${encodeURIComponent(callTitle)}`);
  };

  const handleSendInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inviteEmail.trim() || sendingInvite) return;

    setSendingInvite(true);
    try {
      let targetMeeting = meetings.find((m) => m.id === selectedMeetingId);
      if (!targetMeeting) {
        targetMeeting = await meetingApi.createInstantMeeting({
          title: isVietnamese ? "Cuộc họp mời từ danh bạ" : "Direct invited meeting",
        });
      }
      const origin = typeof window !== "undefined" ? window.location.origin : "http://localhost:3000";
      const joinUrl = `${origin}/meeting/${targetMeeting.meetingCode}`;
      await meetingApi.inviteByEmail(targetMeeting.id, inviteEmail.trim(), joinUrl);
      setInvitedSuccess(true);
      toast.success(
        isVietnamese
          ? `Đã gửi thư mời tới ${inviteEmail.trim()}`
          : `Invitation sent to ${inviteEmail.trim()}`
      );
      window.setTimeout(() => {
        setInvitedSuccess(false);
        setInviteModalOpen(false);
        setInviteEmail("");
      }, 1500);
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

  return (
    <div className="px-4 md:px-8 py-7 max-w-7xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-line">
        <div>
          <span className="font-mono text-[11px] uppercase tracking-widest text-ink-soft block mb-1.5">
            {isVietnamese ? "DANH BẠ HÀNH KHÁCH" : "TEAM DIRECTORY"}
          </span>
          <h1 className="font-editorial text-[clamp(2rem,4vw,3.25rem)] font-medium text-ink leading-[1.1] tracking-tight">
            {t.contactsTitle}
          </h1>
          <p className="text-xs sm:text-sm text-ink-soft mt-1">{t.contactsSubtitle}</p>
        </div>

        <Button
          variant="accent"
          onClick={() => setInviteModalOpen(true)}
          className="flex items-center gap-1.5 text-xs self-start sm:self-end"
        >
          <UserPlus className="w-4 h-4" strokeWidth={1.5} />
          <span>{t.inviteColleague}</span>
        </Button>
      </div>

      <div className="bg-paper border border-ink rounded-sm shadow-hard-sm p-3.5 flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-ink-soft absolute left-3 top-1/2 -translate-y-1/2" strokeWidth={1.5} />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t.searchContactsPlaceholder}
            className="pl-9 bg-paper-deep/45 text-xs h-9"
          />
        </div>

        <div className="bg-paper-deep border border-line flex p-1 rounded-sm self-start md:self-auto overflow-x-auto">
          {[
            { id: "all" as const, label: `${t.filterAll} (${contacts.length})` },
            { id: "online" as const, label: `${t.filterOnline} (${onlineCount})` },
            { id: "in_meeting" as const, label: `${t.filterInMeeting} (${inMeetingCount})` },
            { id: "offline" as const, label: t.filterOffline },
          ].map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setFilter(item.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-sm transition-colors cursor-pointer whitespace-nowrap ${
                filter === item.id
                  ? "bg-accent text-accent-ink border border-ink"
                  : "text-ink-soft hover:text-ink"
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
        {filteredContacts.map((contact) => (
          <div
            key={contact.id}
            className="bg-paper border border-ink rounded-sm shadow-hard p-5 flex flex-col justify-between group"
          >
            <div>
              <div className="flex items-start justify-between">
                <div className="relative">
                  <Avatar className="w-12 h-12 border border-ink">
                    {contact.avatar ? <AvatarImage src={contact.avatar} alt={contact.name} /> : null}
                    <AvatarFallback className="bg-paper-deep text-ink font-mono text-sm font-medium">
                      {getInitials(contact.name)}
                    </AvatarFallback>
                  </Avatar>
                  <span
                    className={`absolute bottom-0 right-0 w-3 h-3 rounded-full border-2 border-paper ${
                      contact.status === "online"
                        ? "bg-moss"
                        : contact.status === "in_meeting"
                        ? "bg-accent"
                        : "bg-ink-soft/40"
                    }`}
                  />
                </div>

                <Badge
                  variant={
                    contact.status === "online"
                      ? "success"
                      : contact.status === "in_meeting"
                      ? "warning"
                      : "secondary"
                  }
                  className="text-[10px]"
                >
                  {contact.status === "in_meeting"
                    ? isVietnamese
                      ? "Đang họp"
                      : "In Meeting"
                    : contact.status === "online"
                    ? isVietnamese
                      ? "Trực tuyến"
                      : "Online"
                    : isVietnamese
                    ? "Ngoại tuyến"
                    : "Offline"}
                </Badge>
              </div>

              <div className="mt-4">
                <h3 className="font-editorial text-lg font-medium text-ink group-hover:text-accent transition-colors truncate">
                  {contact.name}
                </h3>
                <p className="text-xs text-ink-soft truncate mt-0.5">{contact.role}</p>

                <div className="flex items-center gap-1.5 mt-2.5 text-[11px] text-ink-soft">
                  <Building className="w-3.5 h-3.5" strokeWidth={1.5} />
                  <span>{contact.department}</span>
                </div>

                <div className="flex items-center gap-1.5 mt-1 text-[11px] text-ink-soft font-mono truncate">
                  <Mail className="w-3.5 h-3.5 text-accent shrink-0" strokeWidth={1.5} />
                  <span className="truncate">{contact.email}</span>
                </div>
              </div>
            </div>

            <div className="mt-5 pt-3.5 border-t border-line flex items-center justify-between gap-2">
              <span className="font-mono text-[10px] text-ink-soft">
                {contact.status === "offline" && contact.lastSeen
                  ? `${t.lastSeen} ${contact.lastSeen}`
                  : t.availableNow}
              </span>

              <Button
                size="sm"
                variant="accent"
                onClick={() => handleStartCallWith(contact)}
                className="text-xs h-8 px-3.5 flex items-center gap-1.5"
              >
                <Video className="w-3.5 h-3.5" strokeWidth={1.5} />
                <span>{t.callAction}</span>
              </Button>
            </div>
          </div>
        ))}
      </div>

      <Dialog open={inviteModalOpen} onOpenChange={setInviteModalOpen}>
        <DialogContent className="sm:max-w-[420px] p-6">
          <form onSubmit={handleSendInvite}>
            <DialogHeader>
              <DialogTitle className="font-editorial text-2xl font-medium">
                {t.inviteModalTitle}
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
                  placeholder="dongdoi@example.com"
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
                    ? "Đang gửi..."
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
