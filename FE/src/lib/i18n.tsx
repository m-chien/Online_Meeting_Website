"use client";

import * as React from "react";

export type Language = "vi" | "en";

export interface Translations {
  // Common / General
  appName: string;
  appTagline: string;
  cancel: string;
  save: string;
  close: string;
  copyLink: string;
  linkCopied: string;
  loading: string;
  error: string;
  success: string;
  back: string;
  confirm: string;
  delete: string;
  edit: string;
  search: string;
  statusOnline: string;

  // Header & Nav
  searchPlaceholder: string;
  joinRoom: string;
  newMeeting: string;
  navDashboard: string;
  navMeetings: string;
  navSchedule: string;
  navContacts: string;
  navRecordings: string;
  navHistory: string;
  navSettings: string;
  languageSelect: string;
  languageVi: string;
  languageEn: string;
  accountRole: string;

  // Dashboard
  greeting: string;
  dashboardSubtitle: string;
  featuredMeeting: string;
  liveBadge: string;
  startedAt: string;
  enterRoomNow: string;
  copyInviteLink: string;
  meetingOverview: string;
  weeklyInsights: string;
  scheduledCardTitle: string;
  scheduledCardDesc: string;
  totalHoursTitle: string;
  participantsTitle: string;
  liveChatTitle: string;
  typeMessagePlaceholder: string;
  quickActions: string;
  startInstantMeeting: string;
  scheduleForLater: string;
  enterCodePlaceholder: string;

  // Meetings List Page
  meetingsTitle: string;
  meetingsSubtitle: string;
  allFilter: string;
  liveFilter: string;
  upcomingFilter: string;
  completedFilter: string;
  cancelledFilter: string;
  refresh: string;
  dbConnectedBadge: string;
  searchMeetingPlaceholder: string;
  noMeetingsFound: string;
  createOneNow: string;
  hostBy: string;
  participantsCount: string;
  actionJoin: string;
  actionCopyCode: string;

  // Schedule Page
  schedulePageTitle: string;
  schedulePageSubtitle: string;
  meetingTopicLabel: string;
  meetingTopicPlaceholder: string;
  descriptionLabel: string;
  descriptionPlaceholder: string;
  dateLabel: string;
  startTimeLabel: string;
  durationLabel: string;
  passcodeLabel: string;
  passcodePlaceholder: string;
  allowGuestsOption: string;
  waitingRoomOption: string;
  muteOnEntryOption: string;
  scheduleSubmitBtn: string;
  scheduleSuccessMsg: string;

  // In-Meeting Room
  inCallTitle: string;
  micOn: string;
  micOff: string;
  cameraOn: string;
  cameraOff: string;
  shareScreen: string;
  stopShare: string;
  raiseHand: string;
  lowerHand: string;
  leaveRoom: string;
  confirmLeave: string;
  participantsPanelTitle: string;
  chatPanelTitle: string;
  infoPanelTitle: string;
  muteAllBtn: string;
  allMutedToast: string;
  sendChatPlaceholder: string;
  sendBtn: string;
  cameraDisabledNotice: string;
  youBadge: string;
  hostBadge: string;
  isSharingScreen: string;
  webcamLiveBadge: string;
  webSocketLiveBadge: string;
  meetingInfoCode: string;
  meetingInfoLink: string;
  copyCodeBtn: string;
  copyLinkBtn: string;
  durationLabelText: string;
  galleryMode: string;
  speakerMode: string;

  // Modals
  instantModalTitle: string;
  instantModalDesc: string;
  scheduledModalTitle: string;
  scheduledModalDesc: string;
  joinModalTitle: string;
  joinModalDesc: string;
  meetingCodeInputLabel: string;
  yourNameInputLabel: string;
  startInstantBtn: string;
  joinRoomBtn: string;

  // Contacts Page
  contactsTitle: string;
  contactsSubtitle: string;
  inviteColleague: string;
  searchContactsPlaceholder: string;
  filterAll: string;
  filterOnline: string;
  filterInMeeting: string;
  filterOffline: string;
  callAction: string;
  availableNow: string;
  lastSeen: string;
  inviteModalTitle: string;
  inviteModalDesc: string;
  workEmailLabel: string;
  inviteSentSuccess: string;
  sendInviteBtn: string;

  // History Page
  historyTitle: string;
  historySubtitle: string;
  totalCallsMonth: string;
  searchHistoryPlaceholder: string;
  thSessionTitle: string;
  thHost: string;
  thParticipants: string;
  thDateTime: string;
  thDuration: string;
  thRecording: string;
  thActions: string;
  attendedCount: string;
  watchReplay: string;
  noRecording: string;
  viewSummary: string;

  // Recordings Page
  recordingsTitle: string;
  recordingsSubtitle: string;
  storageUsed: string;
  searchRecordingsPlaceholder: string;
  savedRecordingsCount: string;
  recordedBy: string;
  viewsCount: string;
  shareRecording: string;
  exportRecording: string;
  deleteRecording: string;
  closeReplay: string;

  // Settings Page
  settingsTitle: string;
  settingsSubtitle: string;
  tabProfile: string;
  tabAV: string;
  tabAppearance: string;
  tabNotifications: string;
  tabSecurity: string;
  profileHeading: string;
  profileDesc: string;
  uploadPhoto: string;
  photoFormatHint: string;
  fullNameLabel: string;
  workEmailField: string;
  jobRoleLabel: string;
  bioLabel: string;
  saveChangesBtn: string;
  profileUpdatedToast: string;
  avHeading: string;
  avDesc: string;
  cameraPreview: string;
  cameraSelect: string;
  micSelect: string;
  micInputLevel: string;
  testMicBtn: string;
  stopTestMicBtn: string;
  speakerSelect: string;
  playTestChime: string;
  appearanceHeading: string;
  appearanceDesc: string;
  languageSettingLabel: string;
  autoHideControlsLabel: string;
  autoHideControlsDesc: string;
  speakingRippleLabel: string;
  speakingRippleDesc: string;
  notificationsHeading: string;
  notificationsDesc: string;
  emailNotifsLabel: string;
  emailNotifsDesc: string;
  remindersLabel: string;
  remindersDesc: string;
  pushNotifsLabel: string;
  pushNotifsDesc: string;
  securityHeading: string;
  securityDesc: string;
  activeSessions: string;
  thisDevice: string;
  revokeSession: string;
  changePassword: string;
  currentPassword: string;
  newPassword: string;
  updatePasswordBtn: string;
}

const translations: Record<Language, Translations> = {
  vi: {
    // Common / General
    appName: "MeetSpace",
    appTagline: "Nền tảng họp & gọi video trực tuyến cho mọi người",
    cancel: "Hủy bỏ",
    save: "Lưu thay đổi",
    close: "Đóng",
    copyLink: "Sao chép link",
    linkCopied: "Đã chép link cuộc họp!",
    loading: "Đang tải dữ liệu...",
    error: "Đã xảy ra lỗi, vui lòng thử lại.",
    success: "Thực hiện thành công!",
    back: "Quay lại",
    confirm: "Xác nhận",
    delete: "Xóa",
    edit: "Chỉnh sửa",
    search: "Tìm kiếm",
    statusOnline: "Trực tuyến",

    // Header & Nav
    searchPlaceholder: "Tìm kiếm cuộc họp, liên hệ, tài liệu...",
    joinRoom: "Tham gia phòng",
    newMeeting: "Cuộc họp mới",
    navDashboard: "Bảng điều khiển",
    navMeetings: "Cuộc họp",
    navSchedule: "Lên lịch",
    navContacts: "Danh bạ",
    navRecordings: "Bản ghi",
    navHistory: "Lịch sử họp",
    navSettings: "Cài đặt",
    languageSelect: "Ngôn ngữ",
    languageVi: "Tiếng Việt",
    languageEn: "English",
    accountRole: "Thành viên",

    // Dashboard
    greeting: "Xin chào",
    dashboardSubtitle: "Chào mừng trở lại! Dưới đây là các cuộc họp và phòng gọi video của bạn hôm nay.",
    featuredMeeting: "Cuộc họp đang diễn ra",
    liveBadge: "TRỰC TIẾP",
    startedAt: "Bắt đầu lúc",
    enterRoomNow: "Tham gia phòng ngay",
    copyInviteLink: "Sao chép link mời",
    meetingOverview: "Tổng quan các cuộc họp",
    weeklyInsights: "Chỉ số tuần này",
    scheduledCardTitle: "Cuộc họp đã đặt lịch",
    scheduledCardDesc: "Lên kế hoạch trong tuần",
    totalHoursTitle: "Giờ họp tích lũy",
    participantsTitle: "Người tham gia",
    liveChatTitle: "Trò chuyện trong phòng",
    typeMessagePlaceholder: "Nhập tin nhắn nhanh...",
    quickActions: "Thao tác nhanh",
    startInstantMeeting: "Tạo phòng tức thì",
    scheduleForLater: "Đặt lịch cho sau này",
    enterCodePlaceholder: "Nhập mã phòng (ví dụ: msp-123)",

    // Meetings List Page
    meetingsTitle: "Danh sách cuộc họp",
    meetingsSubtitle: "Dữ liệu được tải trực tiếp từ cơ sở dữ liệu MongoDB theo thời gian thực.",
    allFilter: "Tất cả",
    liveFilter: "Đang diễn ra",
    upcomingFilter: "Sắp tới",
    completedFilter: "Đã kết thúc",
    cancelledFilter: "Đã hủy",
    refresh: "Làm mới",
    dbConnectedBadge: "Đã kết nối MongoDB",
    searchMeetingPlaceholder: "Tìm theo tiêu đề hoặc mã phòng...",
    noMeetingsFound: "Không tìm thấy cuộc họp nào phù hợp trong MongoDB.",
    createOneNow: "Bắt đầu cuộc họp mới ngay",
    hostBy: "Chủ phòng",
    participantsCount: "người tham gia",
    actionJoin: "Tham gia",
    actionCopyCode: "Mã phòng",

    // Schedule Page
    schedulePageTitle: "Lên lịch cuộc họp mới",
    schedulePageSubtitle: "Thiết lập thông tin phòng họp và lưu trực tiếp vào cơ sở dữ liệu MongoDB.",
    meetingTopicLabel: "Tiêu đề cuộc họp",
    meetingTopicPlaceholder: "Ví dụ: Họp nhóm học tập / Trao đổi đồ án",
    descriptionLabel: "Mô tả nội dung",
    descriptionPlaceholder: "Tóm tắt mục tiêu và nội dung cần thảo luận...",
    dateLabel: "Ngày diễn ra",
    startTimeLabel: "Giờ bắt đầu",
    durationLabel: "Thời lượng",
    passcodeLabel: "Mật khẩu phòng (Tùy chọn)",
    passcodePlaceholder: "Bỏ trống nếu không đặt mật khẩu",
    allowGuestsOption: "Cho phép khách vãng lai tham gia không cần tài khoản",
    waitingRoomOption: "Kích hoạt phòng chờ (Host duyệt trước khi vào)",
    muteOnEntryOption: "Tự động tắt tiếng người tham gia khi mới vào phòng",
    scheduleSubmitBtn: "Tạo lịch họp ngay",
    scheduleSuccessMsg: "Lên lịch cuộc họp thành công vào MongoDB!",

    // In-Meeting Room
    inCallTitle: "Phòng họp trực tuyến",
    micOn: "Bật Micro",
    micOff: "Tắt Micro",
    cameraOn: "Bật Camera",
    cameraOff: "Tắt Camera",
    shareScreen: "Chia sẻ màn hình",
    stopShare: "Dừng chia sẻ",
    raiseHand: "Giơ tay phát biểu",
    lowerHand: "Hạ tay",
    leaveRoom: "Rời cuộc họp",
    confirmLeave: "Bạn có chắc muốn rời phòng họp?",
    participantsPanelTitle: "Người tham gia",
    chatPanelTitle: "Trò chuyện cuộc họp",
    infoPanelTitle: "Thông tin phòng họp",
    muteAllBtn: "Tắt tiếng tất cả",
    allMutedToast: "Chủ phòng đã tắt tiếng tất cả thành viên",
    sendChatPlaceholder: "Nhập tin nhắn đến mọi người...",
    sendBtn: "Gửi",
    cameraDisabledNotice: "Camera đang tắt",
    youBadge: "Bạn",
    hostBadge: "Chủ phòng",
    isSharingScreen: "đang trình chiếu màn hình",
    webcamLiveBadge: "Webcam & Mic Thực",
    webSocketLiveBadge: "STOMP WebSocket Trực Tiếp",
    meetingInfoCode: "Mã cuộc họp",
    meetingInfoLink: "Liên kết tham gia",
    copyCodeBtn: "Sao chép mã",
    copyLinkBtn: "Sao chép liên kết",
    durationLabelText: "Thời gian",
    galleryMode: "Xem lưới",
    speakerMode: "Xem người nói",

    // Modals
    instantModalTitle: "Cuộc họp tức thì",
    instantModalDesc: "Bắt đầu ngay lập tức một phòng họp với Camera, Micro và Chat STOMP thực tế.",
    scheduledModalTitle: "Đặt lịch họp mới",
    scheduledModalDesc: "Chọn thời gian và thiết lập quyền truy cập cho cuộc họp tương lai.",
    joinModalTitle: "Tham gia cuộc họp",
    joinModalDesc: "Nhập mã cuộc họp hoặc đường dẫn để kết nối vào phòng.",
    meetingCodeInputLabel: "Mã cuộc họp",
    yourNameInputLabel: "Tên hiển thị của bạn",
    startInstantBtn: "Vào phòng họp ngay",
    joinRoomBtn: "Tham gia ngay",

    // Contacts Page
    contactsTitle: "Danh bạ & Thành viên",
    contactsSubtitle: "Kết nối nhanh với bạn bè, đồng đội và các thành viên trong nhóm.",
    inviteColleague: "Mời bạn bè",
    searchContactsPlaceholder: "Tìm kiếm theo tên hoặc email...",
    filterAll: "Tất cả",
    filterOnline: "Trực tuyến",
    filterInMeeting: "Đang họp",
    filterOffline: "Ngoại tuyến",
    callAction: "Gọi ngay",
    availableNow: "Sẵn sàng kết nối",
    lastSeen: "Hoạt động lúc",
    inviteModalTitle: "Mời bạn bè & thành viên tham gia",
    inviteModalDesc: "Gửi lời mời tham gia cuộc họp MeetSpace qua Email.",
    workEmailLabel: "Địa chỉ Email",
    inviteSentSuccess: "Đã gửi lời mời thành công!",
    sendInviteBtn: "Gửi lời mời",

    // History Page
    historyTitle: "Lịch sử & Lưu trữ cuộc họp",
    historySubtitle: "Xem lại hồ sơ tham gia chi tiết, thời lượng cuộc gọi và các phiên họp đã lưu trữ trong MongoDB.",
    totalCallsMonth: "Tổng cuộc gọi tháng này:",
    searchHistoryPlaceholder: "Tìm kiếm theo tiêu đề cuộc họp hoặc chủ trì...",
    thSessionTitle: "Tiêu đề cuộc họp",
    thHost: "Chủ trì",
    thParticipants: "Người tham dự",
    thDateTime: "Thời gian",
    thDuration: "Thời lượng",
    thRecording: "Bản ghi hình",
    thActions: "Thao tác",
    attendedCount: "người tham dự",
    watchReplay: "Xem lại",
    noRecording: "Không ghi hình",
    viewSummary: "Chi tiết",

    // Recordings Page
    recordingsTitle: "Bản ghi hình đám mây",
    recordingsSubtitle: "Truy cập các video phát lại độ phân giải cao, biên bản AI và tải về lưu trữ an toàn.",
    storageUsed: "Dung lượng lưu trữ:",
    searchRecordingsPlaceholder: "Tìm kiếm bản ghi theo tiêu đề hoặc chủ phòng...",
    savedRecordingsCount: "bản ghi đã lưu",
    recordedBy: "Ghi bởi",
    viewsCount: "lượt xem",
    shareRecording: "Chia sẻ",
    exportRecording: "Tải về",
    deleteRecording: "Xóa",
    closeReplay: "Đóng xem lại",

    // Settings Page
    settingsTitle: "Cài đặt hệ thống & Tài khoản",
    settingsSubtitle: "Tùy chỉnh thông tin cá nhân, thiết bị phần cứng, kiểm tra âm thanh/video và bảo mật.",
    tabProfile: "Hồ sơ cá nhân",
    tabAV: "Âm thanh & Video",
    tabAppearance: "Giao diện & Ngôn ngữ",
    tabNotifications: "Thông báo",
    tabSecurity: "Bảo mật & Phiên",
    profileHeading: "Chi tiết hồ sơ",
    profileDesc: "Quản lý cách tên và hình đại diện hiển thị với các thành viên khác.",
    uploadPhoto: "Tải ảnh mới",
    photoFormatHint: "Hỗ trợ JPG, PNG hoặc GIF. Tối đa 2MB.",
    fullNameLabel: "Họ và tên",
    workEmailField: "Địa chỉ Email",
    jobRoleLabel: "Vai trò / Giới thiệu",
    bioLabel: "Tiểu sử giới thiệu",
    saveChangesBtn: "Lưu thay đổi",
    profileUpdatedToast: "Cập nhật hồ sơ thành công!",
    avHeading: "Thiết bị Âm thanh & Video",
    avDesc: "Lựa chọn camera, microphone và kiểm tra hoạt động trực tiếp.",
    cameraPreview: "Xem trước Camera",
    cameraSelect: "Máy ảnh (Camera)",
    micSelect: "Microphone",
    micInputLevel: "Mức tín hiệu âm thanh vào:",
    testMicBtn: "Thử Micro",
    stopTestMicBtn: "Dừng thử",
    speakerSelect: "Loa / Thiết bị đầu ra",
    playTestChime: "Phát âm thử",
    appearanceHeading: "Chủ đề & Giao diện",
    appearanceDesc: "Tùy biến phong cách hiển thị và hành vi điều khiển cuộc họp.",
    languageSettingLabel: "Ngôn ngữ hiển thị",
    autoHideControlsLabel: "Tự động ẩn thanh điều khiển cuộc họp",
    autoHideControlsDesc: "Ẩn thanh công cụ họp sau 3 giây không di chuột.",
    speakingRippleLabel: "Hiệu ứng sóng âm thanh quanh người phát biểu",
    speakingRippleDesc: "Hiển thị viền sóng xanh lá xung quanh ô video của người đang nói.",
    notificationsHeading: "Tùy chọn thông báo",
    notificationsDesc: "Chọn cách bạn muốn nhận cảnh báo về các cuộc gọi hội nghị.",
    emailNotifsLabel: "Gửi thư mời qua Email",
    emailNotifsDesc: "Nhận tệp lịch .ics trực tiếp trong hộp thư đến của bạn.",
    remindersLabel: "Nhắc nhở trước 10 phút",
    remindersDesc: "Phát chuông cảnh báo 10 phút trước khi cuộc họp bắt đầu.",
    pushNotifsLabel: "Thông báo đẩy trên màn hình máy tính",
    pushNotifsDesc: "Hiển thị biểu ngữ thông báo khi có người tham gia phòng của bạn.",
    securityHeading: "Bảo mật & Phiên hoạt động",
    securityDesc: "Quản lý thiết bị đã đăng nhập, mã xác thực và mật khẩu tài khoản.",
    activeSessions: "Các phiên đăng nhập đang hoạt động",
    thisDevice: "Thiết bị này",
    revokeSession: "Đăng xuất",
    changePassword: "Đổi mật khẩu tài khoản",
    currentPassword: "Mật khẩu hiện tại",
    newPassword: "Mật khẩu mới",
    updatePasswordBtn: "Cập nhật mật khẩu",
  },
  en: {
    // Common / General
    appName: "MeetSpace",
    appTagline: "Next-Generation Video Conferencing",
    cancel: "Cancel",
    save: "Save Changes",
    close: "Close",
    copyLink: "Copy Link",
    linkCopied: "Meeting link copied to clipboard!",
    loading: "Loading data...",
    error: "An error occurred, please try again.",
    success: "Success!",
    back: "Back",
    confirm: "Confirm",
    delete: "Delete",
    edit: "Edit",
    search: "Search",
    statusOnline: "Online",

    // Header & Nav
    searchPlaceholder: "Search meetings, contacts, files...",
    joinRoom: "Join Room",
    newMeeting: "New Meeting",
    navDashboard: "Dashboard",
    navMeetings: "Meetings",
    navSchedule: "Schedule",
    navContacts: "Contacts",
    navRecordings: "Recordings",
    navHistory: "History",
    navSettings: "Settings",
    languageSelect: "Language",
    languageVi: "Tiếng Việt",
    languageEn: "English",
    accountRole: "Member",

    // Dashboard
    greeting: "Welcome back",
    dashboardSubtitle: "Here is what's happening with your meetings and active video calls today.",
    featuredMeeting: "Live Conference",
    liveBadge: "LIVE NOW",
    startedAt: "Started at",
    enterRoomNow: "Join Room Now",
    copyInviteLink: "Copy Invite Link",
    meetingOverview: "Meeting Overview",
    weeklyInsights: "Weekly Insights",
    scheduledCardTitle: "Scheduled Meetings",
    scheduledCardDesc: "Planned for this week",
    totalHoursTitle: "Total Hours In Call",
    participantsTitle: "Active Participants",
    liveChatTitle: "Live In-Call Chat",
    typeMessagePlaceholder: "Type a quick message...",
    quickActions: "Quick Actions",
    startInstantMeeting: "Start Instant Meeting",
    scheduleForLater: "Schedule for Later",
    enterCodePlaceholder: "Enter code (e.g. msp-123)",

    // Meetings List Page
    meetingsTitle: "Meeting Directory",
    meetingsSubtitle: "Live meeting data retrieved directly from MongoDB in real-time.",
    allFilter: "All",
    liveFilter: "Live",
    upcomingFilter: "Upcoming",
    completedFilter: "Completed",
    cancelledFilter: "Cancelled",
    refresh: "Refresh",
    dbConnectedBadge: "MongoDB Connected",
    searchMeetingPlaceholder: "Search by title or meeting code...",
    noMeetingsFound: "No matching meetings found in MongoDB.",
    createOneNow: "Create a new meeting now",
    hostBy: "Host",
    participantsCount: "participants",
    actionJoin: "Join",
    actionCopyCode: "Code",

    // Schedule Page
    schedulePageTitle: "Schedule a Meeting",
    schedulePageSubtitle: "Set up meeting details and save directly into the MongoDB database.",
    meetingTopicLabel: "Meeting Topic",
    meetingTopicPlaceholder: "e.g. Study Group / Project Catchup",
    descriptionLabel: "Agenda / Description",
    descriptionPlaceholder: "Summarize the key objectives and agenda items...",
    dateLabel: "Date",
    startTimeLabel: "Start Time",
    durationLabel: "Duration",
    passcodeLabel: "Room Passcode (Optional)",
    passcodePlaceholder: "Leave blank for no passcode",
    allowGuestsOption: "Allow guest participants without login",
    waitingRoomOption: "Enable waiting room (Host approves entrance)",
    muteOnEntryOption: "Mute participants upon joining",
    scheduleSubmitBtn: "Confirm & Schedule Meeting",
    scheduleSuccessMsg: "Meeting scheduled and saved to MongoDB!",

    // In-Meeting Room
    inCallTitle: "Video Conference",
    micOn: "Unmute",
    micOff: "Mute",
    cameraOn: "Turn On Camera",
    cameraOff: "Turn Off Camera",
    shareScreen: "Share Screen",
    stopShare: "Stop Sharing",
    raiseHand: "Raise Hand",
    lowerHand: "Lower Hand",
    leaveRoom: "Leave Meeting",
    confirmLeave: "Are you sure you want to leave this meeting?",
    participantsPanelTitle: "Participants",
    chatPanelTitle: "In-Call Messages",
    infoPanelTitle: "Meeting Details",
    muteAllBtn: "Mute All",
    allMutedToast: "Host has muted all participants",
    sendChatPlaceholder: "Send a message to everyone...",
    sendBtn: "Send",
    cameraDisabledNotice: "Camera is off",
    youBadge: "You",
    hostBadge: "Host",
    isSharingScreen: "is sharing their screen",
    webcamLiveBadge: "Real Webcam & Mic",
    webSocketLiveBadge: "STOMP WebSocket Live",
    meetingInfoCode: "Meeting Code",
    meetingInfoLink: "Join Link",
    copyCodeBtn: "Copy Code",
    copyLinkBtn: "Copy Link",
    durationLabelText: "Duration",
    galleryMode: "Gallery View",
    speakerMode: "Speaker View",

    // Modals
    instantModalTitle: "Instant Meeting",
    instantModalDesc: "Launch a room right away with real Camera, Mic, and STOMP Chat.",
    scheduledModalTitle: "Schedule Meeting",
    scheduledModalDesc: "Choose time and access rules for an upcoming conference.",
    joinModalTitle: "Join a Meeting",
    joinModalDesc: "Enter the meeting code or link to connect to the session.",
    meetingCodeInputLabel: "Meeting Code",
    yourNameInputLabel: "Your Display Name",
    startInstantBtn: "Start Meeting Now",
    joinRoomBtn: "Join Now",

    // Contacts Page
    contactsTitle: "Contacts & Members",
    contactsSubtitle: "Connect with friends, teammates, and group members.",
    inviteColleague: "Invite Friend",
    searchContactsPlaceholder: "Search by name or email...",
    filterAll: "All",
    filterOnline: "Online",
    filterInMeeting: "In Call",
    filterOffline: "Offline",
    callAction: "Call",
    availableNow: "Available now",
    lastSeen: "Seen",
    inviteModalTitle: "Invite Participants",
    inviteModalDesc: "Send an invite to join your MeetSpace video room via email.",
    workEmailLabel: "Email Address",
    inviteSentSuccess: "Invitation sent successfully!",
    sendInviteBtn: "Send Invite",

    // History Page
    historyTitle: "Meeting History & Archives",
    historySubtitle: "Review detailed participation records, call durations, and past discussion archives in MongoDB.",
    totalCallsMonth: "Total Calls This Month:",
    searchHistoryPlaceholder: "Search past meetings by title or host...",
    thSessionTitle: "Session Title",
    thHost: "Host",
    thParticipants: "Participants",
    thDateTime: "Date & Time",
    thDuration: "Duration",
    thRecording: "Recording",
    thActions: "Actions",
    attendedCount: "attended",
    watchReplay: "Watch Replay",
    noRecording: "No recording",
    viewSummary: "Summary",

    // Recordings Page
    recordingsTitle: "Meeting Cloud Recordings",
    recordingsSubtitle: "Access secure 4K replays, AI audio transcripts, and downloadable video archives.",
    storageUsed: "Storage used:",
    searchRecordingsPlaceholder: "Search recordings by title or host...",
    savedRecordingsCount: "Saved Recordings",
    recordedBy: "Recorded by",
    viewsCount: "views",
    shareRecording: "Share",
    exportRecording: "Export",
    deleteRecording: "Delete",
    closeReplay: "Close Replay",

    // Settings Page
    settingsTitle: "System & Account Settings",
    settingsSubtitle: "Configure personal preferences, hardware devices, audio/video testing, and security.",
    tabProfile: "Profile & Identity",
    tabAV: "Audio & Video",
    tabAppearance: "Appearance & Theme",
    tabNotifications: "Notifications",
    tabSecurity: "Security & Sessions",
    profileHeading: "Profile Details",
    profileDesc: "Manage how your name and avatar appear to others.",
    uploadPhoto: "Upload New Photo",
    photoFormatHint: "JPG, GIF or PNG. Max 2MB.",
    fullNameLabel: "Full Name",
    workEmailField: "Email Address",
    jobRoleLabel: "Role / Bio",
    bioLabel: "Bio",
    saveChangesBtn: "Save Changes",
    profileUpdatedToast: "Profile updated!",
    avHeading: "Audio & Video Devices",
    avDesc: "Select your camera, microphone, and run live diagnostic checks.",
    cameraPreview: "Camera Preview",
    cameraSelect: "Camera",
    micSelect: "Microphone",
    micInputLevel: "Input Audio Level:",
    testMicBtn: "Test Microphone",
    stopTestMicBtn: "Stop Test",
    speakerSelect: "Speaker / Output Device",
    playTestChime: "Play Test Chime",
    appearanceHeading: "Visual Theme & Display",
    appearanceDesc: "Customize the interface styling and meeting canvas controls.",
    languageSettingLabel: "Display Language",
    autoHideControlsLabel: "Auto-hide meeting controls",
    autoHideControlsDesc: "Fade out meeting controls bar after 3 seconds of mouse inactivity.",
    speakingRippleLabel: "Speaker voice ripple effect",
    speakingRippleDesc: "Display glowing green audio waves around the speaking participant tile.",
    notificationsHeading: "Notification Preferences",
    notificationsDesc: "Choose how you wish to be alerted about conference calls.",
    emailNotifsLabel: "Email Meeting Invitations",
    emailNotifsDesc: "Receive calendar invite .ics files directly in your email inbox.",
    remindersLabel: "10-Minute Prior Reminders",
    remindersDesc: "Sound an audible chime 10 minutes prior to your next scheduled call.",
    pushNotifsLabel: "Browser Desktop Push Alerts",
    pushNotifsDesc: "Show instant OS notification banners when participants enter your room.",
    securityHeading: "Security & Connected Sessions",
    securityDesc: "Manage active devices, MFA tokens, and password protection.",
    activeSessions: "Active Logged-in Sessions",
    thisDevice: "This Device",
    revokeSession: "Revoke",
    changePassword: "Change Master Password",
    currentPassword: "Current password",
    newPassword: "New password",
    updatePasswordBtn: "Update Password",
  },
};

interface LanguageContextType {
  language: Language;
  setLanguage: (lang: Language) => void;
  t: Translations;
  isVietnamese: boolean;
}

const LanguageContext = React.createContext<LanguageContextType | undefined>(undefined);

const STORAGE_KEY = "meetspace_preferred_language";
const LANG_EVENT = "meetspace:language-change";

function subscribeLanguage(onStoreChange: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  window.addEventListener("storage", onStoreChange);
  window.addEventListener(LANG_EVENT, onStoreChange);
  return () => {
    window.removeEventListener("storage", onStoreChange);
    window.removeEventListener(LANG_EVENT, onStoreChange);
  };
}

function getLanguageSnapshot(): Language {
  if (typeof window === "undefined") return "vi";
  try {
    const saved = localStorage.getItem(STORAGE_KEY) as Language | null;
    if (saved === "vi" || saved === "en") return saved;
  } catch {
    // ignore
  }
  return "vi";
}

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  // Default language is 'vi' (Vietnamese) cleanly synced via useSyncExternalStore
  const language = React.useSyncExternalStore(
    subscribeLanguage,
    getLanguageSnapshot,
    () => "vi" as Language
  );

  const setLanguage = (lang: Language) => {
    try {
      localStorage.setItem(STORAGE_KEY, lang);
      window.dispatchEvent(new CustomEvent(LANG_EVENT));
    } catch {
      // ignore
    }
  };

  const value: LanguageContextType = {
    language,
    setLanguage,
    t: translations[language],
    isVietnamese: language === "vi",
  };

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useLanguage(): LanguageContextType {
  const context = React.useContext(LanguageContext);
  if (!context) {
    // Graceful fallback if used outside provider
    return {
      language: "vi",
      setLanguage: () => {},
      t: translations.vi,
      isVietnamese: true,
    };
  }
  return context;
}
