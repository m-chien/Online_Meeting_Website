"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  Search,
  UserPlus,
  Video,
  Mail,
  Building,
  Check,
} from "lucide-react";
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
import { allContacts } from "@/data/mock-data";
import { Contact } from "@/types";
import { getInitials } from "@/lib/utils";
import { useLanguage } from "@/lib/i18n";

export default function ContactsPage() {
  const router = useRouter();
  const { t, isVietnamese } = useLanguage();
  const [contacts] = React.useState<Contact[]>(allContacts);
  const [search, setSearch] = React.useState("");
  const [filter, setFilter] = React.useState<"all" | "online" | "in_meeting" | "offline">("all");
  const [inviteModalOpen, setInviteModalOpen] = React.useState(false);
  const [inviteEmail, setInviteEmail] = React.useState("");
  const [invitedSuccess, setInvitedSuccess] = React.useState(false);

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

  const handleStartCallWith = (contact: Contact) => {
    const cleanName = contact.name.toLowerCase().replace(/\s+/g, "-");
    const roomId = `call-${cleanName}-${contact.id}`;
    const callTitle = isVietnamese ? `Họp trực tiếp với ${contact.name}` : `Direct sync with ${contact.name}`;
    router.push(`/meeting/${roomId}?title=${encodeURIComponent(callTitle)}`);
  };

  const handleSendInvite = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inviteEmail) return;

    setInvitedSuccess(true);
    setTimeout(() => {
      setInvitedSuccess(false);
      setInviteModalOpen(false);
      setInviteEmail("");
    }, 1500);
  };

  return (
    <div className="px-4 md:px-8 py-6 max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#263345] tracking-tight">
            {t.contactsTitle}
          </h1>
          <p className="text-xs sm:text-sm text-[#7B8795] mt-1">
            {t.contactsSubtitle}
          </p>
        </div>

        <Button
          onClick={() => setInviteModalOpen(true)}
          className="bg-[#293B52] text-white hover:bg-[#1E2D3E] flex items-center gap-1.5 self-start sm:self-auto"
        >
          <UserPlus className="w-4 h-4" />
          <span>{t.inviteColleague}</span>
        </Button>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white rounded-2xl p-4 border border-[#E5E9EE] flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4 shadow-2xs">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-[#7B8795] absolute left-3 top-1/2 -translate-y-1/2" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t.searchContactsPlaceholder}
            className="pl-9 bg-[#F5F6F4] border-transparent focus:border-[#293B52] focus:bg-white text-xs h-9"
          />
        </div>

        {/* Filter Pills */}
        <div className="flex p-1 bg-[#EDF1F5] rounded-xl self-start md:self-auto">
          <button
            onClick={() => setFilter("all")}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-all ${
              filter === "all"
                ? "bg-white text-[#263345] shadow-xs"
                : "text-[#7B8795] hover:text-[#263345]"
            }`}
          >
            {t.filterAll} ({contacts.length})
          </button>
          <button
            onClick={() => setFilter("online")}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-all ${
              filter === "online"
                ? "bg-white text-[#263345] shadow-xs"
                : "text-[#7B8795] hover:text-[#263345]"
            }`}
          >
            {t.filterOnline} ({onlineCount})
          </button>
          <button
            onClick={() => setFilter("in_meeting")}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-all ${
              filter === "in_meeting"
                ? "bg-white text-[#263345] shadow-xs"
                : "text-[#7B8795] hover:text-[#263345]"
            }`}
          >
            {t.filterInMeeting} ({inMeetingCount})
          </button>
          <button
            onClick={() => setFilter("offline")}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-all ${
              filter === "offline"
                ? "bg-white text-[#263345] shadow-xs"
                : "text-[#7B8795] hover:text-[#263345]"
            }`}
          >
            {t.filterOffline}
          </button>
        </div>
      </div>

      {/* Contacts Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {filteredContacts.map((contact) => (
          <div
            key={contact.id}
            className="bg-white rounded-2xl border border-[#E5E9EE] p-5 flex flex-col justify-between hover:border-[#D3DFED] transition-all hover:shadow-xs group"
          >
            <div>
              {/* Top Avatar & Status */}
              <div className="flex items-start justify-between">
                <div className="relative">
                  <Avatar className="w-13 h-13 ring-2 ring-[#E5E9EE]">
                    <AvatarImage src={contact.avatar} />
                    <AvatarFallback className="bg-[#E8EEF5] text-[#293B52] font-semibold text-sm">
                      {getInitials(contact.name)}
                    </AvatarFallback>
                  </Avatar>
                  {/* Status Indicator Dot */}
                  <span
                    className={`absolute bottom-0 right-0 w-3.5 h-3.5 rounded-full border-2 border-white ${
                      contact.status === "online"
                        ? "bg-[#739B85]"
                        : contact.status === "in_meeting"
                        ? "bg-[#D9B36D]"
                        : "bg-[#7B8795]"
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
                  className="text-[10px] capitalize font-medium"
                >
                  {contact.status === "in_meeting"
                    ? (isVietnamese ? "Đang họp" : "In Meeting")
                    : contact.status === "online"
                    ? (isVietnamese ? "Trực tuyến" : "Online")
                    : (isVietnamese ? "Ngoại tuyến" : "Offline")}
                </Badge>
              </div>

              {/* Name & Role */}
              <div className="mt-3.5">
                <h3 className="text-sm font-bold text-[#263345] group-hover:text-[#293B52] transition-colors truncate">
                  {contact.name}
                </h3>
                <p className="text-xs text-[#7B8795] truncate mt-0.5">{contact.role}</p>

                <div className="flex items-center gap-1.5 mt-2 text-[11px] text-[#7B8795]">
                  <Building className="w-3.5 h-3.5 text-[#293B52]" />
                  <span>{contact.department}</span>
                </div>

                <div className="flex items-center gap-1.5 mt-1 text-[11px] text-[#7B8795] font-mono truncate">
                  <Mail className="w-3.5 h-3.5 text-[#293B52]" />
                  <span className="truncate">{contact.email}</span>
                </div>
              </div>
            </div>

            {/* Quick Actions Footer */}
            <div className="mt-5 pt-3.5 border-t border-[#E5E9EE] flex items-center justify-between gap-2">
              <span className="text-[10px] text-[#7B8795]">
                {contact.status === "offline" && contact.lastSeen
                  ? `${t.lastSeen} ${contact.lastSeen}`
                  : t.availableNow}
              </span>

              <div className="flex items-center gap-1.5">
                <Button
                  size="sm"
                  onClick={() => handleStartCallWith(contact)}
                  className="bg-[#293B52] hover:bg-[#1E2D3E] text-white text-xs h-8 px-3 font-semibold flex items-center gap-1"
                >
                  <Video className="w-3.5 h-3.5" />
                  <span>{t.callAction}</span>
                </Button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Invite Colleague Dialog */}
      <Dialog open={inviteModalOpen} onOpenChange={setInviteModalOpen}>
        <DialogContent className="sm:max-w-[420px] p-6 border-[#E5E9EE]">
          <form onSubmit={handleSendInvite}>
            <DialogHeader>
              <div className="flex items-center gap-2 mb-1">
                <span className="p-2 rounded-xl bg-[#E8EEF5] text-[#293B52]">
                  <UserPlus className="w-5 h-5" />
                </span>
                <DialogTitle className="text-xl">{t.inviteModalTitle}</DialogTitle>
              </div>
              <DialogDescription>
                {t.inviteModalDesc}
              </DialogDescription>
            </DialogHeader>

            <div className="py-4 space-y-3">
              <div>
                <label className="text-xs font-semibold text-[#263345] mb-1.5 block">
                  {t.workEmailLabel}
                </label>
                <Input
                  type="email"
                  value={inviteEmail}
                  onChange={(e) => setInviteEmail(e.target.value)}
                  placeholder="colleague@yourcompany.com"
                  required
                  className="text-xs"
                />
              </div>

              {invitedSuccess && (
                <div className="p-3 rounded-xl bg-[#EBF2EE] text-[#4A725D] text-xs font-semibold flex items-center gap-2">
                  <Check className="w-4 h-4" />
                  <span>{t.inviteSentSuccess}</span>
                </div>
              )}
            </div>

            <DialogFooter className="gap-2 sm:gap-0">
              <Button
                type="button"
                variant="ghost"
                onClick={() => setInviteModalOpen(false)}
              >
                {t.cancel}
              </Button>
              <Button
                type="submit"
                className="bg-[#293B52] text-white hover:bg-[#1E2D3E]"
              >
                {t.sendInviteBtn}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
