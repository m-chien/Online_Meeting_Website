# BÁO CÁO PHÂN TÍCH NGHIỆP VỤ HỆ THỐNG MEETSPACE

> **Phiên bản khảo sát:** 23/11/2026  
> **Phạm vi:** mã nguồn hiện có trong `FE/` và `BE/`, cấu hình Spring/Docker, API contract. Báo cáo mô tả trạng thái mã nguồn; không xác nhận khả năng vận hành của dịch vụ bên ngoài hoặc môi trường triển khai thực tế.

## Mục lục

1. [Chương 1. Tổng quan hệ thống](#chương-1-tổng-quan-hệ-thống)
2. [Chương 2. Phân tích yêu cầu nghiệp vụ](#chương-2-phân-tích-yêu-cầu-nghiệp-vụ)
3. [Chương 3. Phân tích và thiết kế hệ thống](#chương-3-phân-tích-và-thiết-kế-hệ-thống)
4. [Chương 4. Mô tả chi tiết các chức năng](#chương-4-mô-tả-chi-tiết-các-chức-năng)
5. [Chương 5. Quy trình hoạt động của hệ thống](#chương-5-quy-trình-hoạt-động-của-hệ-thống)
6. [Chương 6. Đánh giá hệ thống](#chương-6-đánh-giá-hệ-thống)
7. [Chương 7. Kết luận](#chương-7-kết-luận)
8. [Phụ lục A. Danh mục API khảo sát](#phụ-lục-a-danh-mục-api-khảo-sát)

## Phạm vi và cách đọc kết quả

Các kết luận được đối chiếu giữa trang/component FE, lớp API client `FE/src/lib/api.ts`, controller/service/DTO/repository/entity BE và cấu hình. Tên tính năng, nội dung quảng bá, mock/demo data và API contract không được xem là bằng chứng duy nhất về triển khai.

Trong báo cáo, “đã triển khai” nghĩa là tìm thấy luồng xử lý tương ứng trong source code. Điều đó không đồng nghĩa đã kiểm thử trên hạ tầng thật. Những vấn đề thấy rõ từ việc đối chiếu được ghi riêng, đặc biệt là: FE đang dùng WebRTC P2P mesh thay vì LiveKit client; trang lịch sử gọi danh sách meeting chung và tự suy ra một số trường hiển thị; API lịch sử phía BE truy vấn các cuộc họp do người dùng làm host; và signaling WebRTC được giữ trong bộ nhớ tiến trình.

# CHƯƠNG 1. TỔNG QUAN HỆ THỐNG

## 1.1. Giới thiệu và mục tiêu

MeetSpace là ứng dụng web hỗ trợ tạo và tham gia phòng họp trực tuyến. Source hiện có gồm frontend Next.js/React và backend Spring Boot cung cấp REST API, WebSocket/STOMP, quản lý dữ liệu MongoDB, xác thực JWT, gửi email và mã cấp thông tin kết nối LiveKit. Giao diện phòng họp hiện sử dụng WebRTC peer-to-peer mesh với STUN và signaling qua STOMP, có polling HTTP dự phòng.

Mục tiêu nghiệp vụ quan sát được là hỗ trợ tài khoản cá nhân, tạo/phân lịch họp, tham gia bằng mã hoặc liên kết, quản lý thành viên, trao đổi chat, gọi âm thanh/video, chia sẻ màn hình và lưu trữ bản ghi được tải lên. Hệ thống cũng có quản lý danh bạ, thư mời email, hồ sơ, cài đặt tài khoản và phiên đăng nhập.

## 1.2. Phạm vi hiện tại

Phạm vi đang có trong code:

- Tài khoản: đăng ký, đăng nhập mật khẩu, OAuth payload Google/GitHub, làm mới và thu hồi phiên, quên/đặt lại/đổi mật khẩu.
- Cuộc họp: tạo tức thời, lên lịch, tra cứu/liệt kê, cập nhật, bắt đầu, kết thúc, hủy, khóa phòng và mời email.
- Thành viên: tham gia bằng tài khoản hoặc khách, phòng chờ, rời phòng, xem danh sách, duyệt, loại và đổi vai trò.
- Phiên họp: camera/micro, WebRTC mesh, chia sẻ màn hình, trạng thái người dùng, giơ tay, điều khiển host qua signaling; chat lưu MongoDB và gửi thời gian thực.
- Bản ghi: FE dùng `MediaRecorder`, tải tệp lên BE; BE lưu tệp cục bộ cùng metadata MongoDB, cho phép xem/tải/xóa.
- Hồ sơ, avatar, tìm kiếm người dùng, kết bạn/duyệt/xóa quan hệ.

Chưa thấy trong code chức năng quản trị hệ thống riêng, thông báo push, lịch nhắc tự động, ghi hình phía server/SFU, lưu trữ cloud, hoặc collection lịch sử độc lập. Một số cờ như `allowChat`, `allowScreenShare`, `allowRecording` được lưu trong cuộc họp, nhưng cần lưu ý chúng không được kiểm tra đồng đều ở mọi luồng thao tác.

## 1.3. Đối tượng sử dụng và tác nhân

| Tác nhân | Bằng chứng và phạm vi quyền |
|---|---|
| Người dùng đã đăng nhập | Vai trò tài khoản mặc định `USER`; tạo họp, sửa hồ sơ, quản lý danh bạ, xem các chức năng trong dashboard. |
| Chủ phòng (`HOST`) | Người tạo/được ghi trong `Meeting.host`; được cập nhật, bắt đầu/kết thúc/hủy/khóa phòng; duyệt khách và đổi vai trò. |
| Đồng chủ phòng (`CO_HOST`) | Vai trò trên bản ghi participant; có thể duyệt hoặc loại người khác theo service. Chỉ host chính được đổi vai trò. |
| Người tham gia (`PARTICIPANT`) | Tài khoản hoặc khách, tham gia theo chính sách phòng; có thể chat/media/leave theo giao diện. |
| Khách | Không có `AppUser`; có thể tham gia nếu `allowGuest=true`, dùng tên hiển thị và participant record. |
| Quản trị viên tài khoản | `AccountRole.ADMIN` tồn tại, có dữ liệu seed; chưa tìm thấy module/API quản trị hoặc phân quyền thao tác quản trị riêng. |

Đây là vai trò trong nghiệp vụ cuộc họp và role tài khoản. Code không thể hiện một bảng RBAC quản trị tổng quát hay màn hình admin.

# CHƯƠNG 2. PHÂN TÍCH YÊU CẦU NGHIỆP VỤ

## 2.1. Yêu cầu chức năng được xác minh

| Nhóm | Yêu cầu thực tế có trong source |
|---|---|
| Tài khoản | Đăng ký/đăng nhập, OAuth theo payload, JWT access và refresh, đăng xuất, quản lý phiên, đổi và đặt lại mật khẩu. |
| Hồ sơ | Đọc/cập nhật hồ sơ, tải avatar, tìm kiếm người dùng. |
| Phòng họp | Tạo phòng tức thời/lịch; tìm theo mã/ID; liệt kê, cập nhật, bắt đầu, kết thúc, hủy, khóa; xem lịch sử theo truy vấn hiện tại. |
| Thành viên | Tham gia/rời, trạng thái chờ/đã vào/đã rời/bị loại, xem thành viên, duyệt, loại, đổi role. |
| Giao tiếp | Chat REST và STOMP, lưu tin nhắn; signaling WebRTC STOMP và HTTP polling. |
| Media | Capture thiết bị và WebRTC mesh trên trình duyệt; chia sẻ màn hình; tùy chọn ghi bằng MediaRecorder và tải lên. |
| Hỗ trợ họp | Mời email; danh bạ và lời mời kết bạn. |
| Bản ghi | Upload, liệt kê, chi tiết, stream, download, delete. |

## 2.2. Yêu cầu phi chức năng quan sát được

- Backend chạy Java 21, Spring Boot 3.4.2; REST JSON, validation và response/error envelope chung.
- Xác thực stateless JWT; mật khẩu mã hóa BCrypt; refresh token lưu dạng hash và gửi trong cookie HttpOnly.
- MongoDB là persistence chính; dữ liệu file bản ghi lưu trên filesystem backend.
- STOMP/WebSocket có SockJS fallback; WebRTC dùng STUN Google và cho phép cấu hình TURN qua biến môi trường FE.
- Multipart được cấu hình tối đa 250 MB mỗi file và 260 MB mỗi request.
- Có Swagger/OpenAPI; CORS đọc danh sách origin từ cấu hình.

Không có cơ sở trong code để khẳng định SLA, mã hóa media server-side, sao lưu dữ liệu, giám sát, rate limiting, xác thực OAuth với nhà cung cấp, hay khả năng mở rộng ngang. Trang privacy mô tả media được mã hóa DTLS-SRTP; đây là đặc tính giao thức WebRTC của kết nối, không phải bằng chứng audit bảo mật độc lập.

## 2.3. Quy tắc nghiệp vụ chính

1. Email tài khoản được chuẩn hóa khi đăng nhập/đăng ký theo service; mật khẩu được băm BCrypt.
2. Mã họp được tạo duy nhất; nếu sinh trùng được thử lại tối đa 10 lần trước fallback mã thời gian.
3. Họp tức thời tạo trạng thái `LIVE`, thời điểm bắt đầu và participant host ngay.
4. Họp lịch phải có thời điểm bắt đầu không quá khứ (cho phép sai lệch tối đa một phút theo code) và thời điểm kết thúc lớn hơn thời điểm bắt đầu.
5. Phòng `CANCELLED` hoặc `ENDED` không thể tham gia. Nếu đặt password, người tham gia phải cung cấp password hợp lệ. Khách bị từ chối khi `allowGuest=false`; phòng bị khóa từ chối người không phải host.
6. Bật waiting room làm người không phải host vào trạng thái `WAITING`; connection details chỉ được tạo nếu participant đã `JOINED`.
7. Chỉ host chính được bắt đầu/kết thúc/hủy/cập nhật/khóa họp và đổi role. Host hoặc co-host được duyệt/loại participant. Không thể xóa host hoặc đổi role participant thành `HOST` qua endpoint role.
8. Kết thúc họp chuyển những participant đang `JOINED` sang `LEFT`; không thấy hành động đóng room LiveKit được gọi trong `MeetingService`.
9. Chat không ghi nếu không xác định được meeting/participant hoặc nội dung rỗng; tin nhắn bị xóa mềm nếu có trường `deletedAt` (chưa thấy endpoint chỉnh sửa/xóa trong controller hiện tại).
10. Signaling HTTP lưu tối đa 200 signal gần nhất cho mỗi meeting trong RAM tiến trình, không phải MongoDB/Redis.

# CHƯƠNG 3. PHÂN TÍCH VÀ THIẾT KẾ HỆ THỐNG

## 3.1. Kiến trúc tổng thể

```mermaid
flowchart LR
  U["Người dùng / Trình duyệt"] --> FE["FE Next.js :3000"]
  FE -->|"REST JSON / JWT"| BE["BE Spring Boot :8080"]
  FE <-->|"STOMP WebSocket / HTTP signaling"| BE
  FE <-->|"WebRTC P2P media"| PEERS["Trình duyệt người tham gia"]
  BE -->|"Spring Data MongoDB"| MDB["MongoDB :27017"]
  BE -. "SMTP nếu cấu hình" .-> MAIL["SMTP provider"]
  BE -. "SDK token endpoint; chưa là media transport FE" .-> LK["LiveKit :7880"]
  BE -. "Redis connection được cấu hình; chưa thấy code dùng" .-> REDIS["Redis :6379"]
```

Trong Docker Compose của BE có MongoDB, Mongo Express, Redis, LiveKit và backend. Frontend không có service trong Compose này; README hướng dẫn chạy FE riêng. `FE/next.config.ts` cần được đọc khi triển khai proxy/rewrite; API client mặc định dùng `/api/v1` phía browser, và URL backend nội bộ hoặc `NEXT_PUBLIC_API_URL` có thể ghi đè.

## 3.2. Thành phần và công nghệ

| Thành phần | Vai trò hiện tại | Căn cứ |
|---|---|---|
| FE | Next.js App Router, React, TypeScript; trang auth/dashboard/meeting; API client; STOMP và browser WebRTC. | `FE/package.json`, `FE/src/app/`, `FE/src/lib/api.ts`, `stomp.ts`, `webrtc.ts` |
| BE | REST API, validation, nghiệp vụ, JWT, WebSocket/STOMP, email, LiveKit token service. | `BE/pom.xml`, `BE/src/main/java/com/meetspace/be/` |
| MongoDB | Tài khoản, họp, participant, chat, bản ghi metadata, friendship, invitations, tokens. | Các entity `@Document` và Mongo repositories |
| Filesystem | Tệp media recording đã upload dưới `uploads/recordings`. | `recording/service/RecordingService.java` |
| Redis | Có dependency, cấu hình host/port và `RedisConfig` có điều kiện; không thấy `RedisTemplate` được inject/được sử dụng trong nghiệp vụ. | `config/RedisConfig.java`, `application.yml` |
| LiveKit | BE có `LiveKitService` tạo room join token khi cấu hình. FE không có package LiveKit và luồng phòng gọi WebRTCMeetingService. | `livekit/service/LiveKitService.java`, `FE/package.json`, `FE/src/app/meeting/[roomId]/page.tsx` |
| SMTP | Gửi thư mời và reset mật khẩu; nếu thiếu SMTP, logger giả lập việc gửi trong môi trường dev. | `mail/service/EmailService.java` |
| Mongo Express | UI xem DB ở cổng 8081, không phải backend nghiệp vụ. | `BE/docker-compose.yml` |

## 3.3. Cấu hình triển khai và cổng

| Dịch vụ | Cổng công bố | Ghi chú |
|---|---:|---|
| FE dev | 3000 | Chạy riêng theo README. |
| Backend | 8080 | REST, Swagger, STOMP endpoint `/ws`; Docker Compose map `8080:8080`. |
| MongoDB | 27017 | DB mặc định `meetspace`; volume `mongodb-data`. |
| Mongo Express | 8081 | Web UI DB; `ME_CONFIG_BASICAUTH=false` trong compose hiện tại. |
| Redis | 6379 | Volume `redis-data`, AOF bật. |
| LiveKit | 7880 TCP, 7881 TCP, 7882 UDP | Compose chạy `livekit-server --dev`; môi trường phát triển. |

Biến quan trọng: `MONGODB_URI` hoặc `MONGO_HOST/MONGO_PORT/MONGO_DB`; `REDIS_HOST/REDIS_PORT/REDIS_PASSWORD`; `JWT_SECRET`, `JWT_ACCESS_EXPIRATION_MS`, `JWT_REFRESH_EXPIRATION_MS`; `CORS_ALLOWED_ORIGINS`; `LIVEKIT_URL`, `LIVEKIT_API_KEY`, `LIVEKIT_API_SECRET`, `LIVEKIT_TOKEN_TTL_SECONDS`; cấu hình SMTP `SPRING_MAIL_*`; FE `NEXT_PUBLIC_API_URL`, `BACKEND_INTERNAL_URL`, `NEXT_PUBLIC_TURN_*`.

`application.yml` đặt access-token 15 phút, refresh-token 7 ngày và LiveKit TTL cấu hình 86400 giây. Riêng `LiveKitService` tạo `expiresAt` sáu giờ sau hiện tại và token grants room join. Cấu hình JWT mặc định và secret đặt trong compose là giá trị dev, không nên xem là cấu hình production.

## 3.4. Thiết kế dữ liệu MongoDB

MongoDB dùng document model Spring Data. Các trường tham chiếu tới entity khác là object Java; không thấy khai báo `@DBRef` trong các entity khảo sát, vì vậy không mô tả chúng như quan hệ khóa ngoại MongoDB. Collection được xác định trực tiếp bởi `@Document`:

| Collection | Entity | Trường nghiệp vụ chính | Liên hệ |
|---|---|---|---|
| `users` | `user/entity/AppUser.java` | `fullName`, `email`, `passwordHash`, `avatarUrl`, `bio`, các cờ notification, `accountRole`, `enabled`, thời gian | Tài khoản sở hữu họp, participant, friendship, invitation, refresh/reset token. |
| `meetings` | `meeting/entity/Meeting.java` | `meetingCode`, title/description, type/status/visibility, `passwordHash`, lịch, thời gian bắt đầu/kết thúc, waiting room, cờ guest/chat/share/recording, `locked`, host | Được tham chiếu bởi participants/messages/invitations. |
| `meeting_participants` | `participant/entity/MeetingParticipant.java` | meeting, user tùy chọn, displayName/email, role/status, joined/left timestamps | Ghi cả khách và người dùng; lịch sử theo mỗi lần vào tùy logic tái sử dụng participant đang joined. |
| `meeting_messages` | `chat/entity/MeetingMessage.java` | meeting, sender participant, content, type, sentAt, editedAt, deletedAt | Chat được truy vấn theo meeting, theo sentAt; xóa mềm được mô hình hóa. |
| `meeting_invitations` | `invitation/entity/MeetingInvitation.java` | meeting, inviter/invitee tùy chọn, email, token hash, status, expiry, respondedAt | Lời mời trong ứng dụng/token. Không đồng nhất với endpoint gửi email `/invite`, endpoint này gọi EmailService. |
| `friendships` | `friend/entity/Friendship.java` | requester, recipient, status, created/updated | Quan hệ kết bạn và trạng thái yêu cầu. |
| `refresh_tokens` | `auth/entity/RefreshToken.java` | user, tokenHash, expiresAt, revokedAt, createdAt | Token gốc trả qua cookie; DB lưu hash. |
| `password_reset_tokens` | `auth/entity/PasswordResetToken.java` | user, tokenHash, expiresAt, usedAt, createdAt | Mã/token đặt lại; token dùng một lần theo trạng thái `usedAt`. |
| `recordings` | `recording/entity/Recording.java` | meetingId, title, hostName, fileName/filePath, contentType, fileSize, duration, views, createdAt | Metadata trong Mongo, nội dung file trên ổ đĩa backend. |

Không có entity/collection riêng cho thông báo, lịch sử họp, OAuth identity, phòng chờ, signaling hoặc trạng thái hiện diện. Lịch sử participant nằm trong `meeting_participants`; lịch sử họp endpoint hiện không tổng hợp từ participant mà truy vấn meeting theo host và trạng thái kết thúc/hủy.

## 3.5. Luồng xác thực và bảo mật

`SecurityConfig` cấu hình session stateless, BCrypt, JWT filter, CORS, JSON 401/403; auth endpoints phần lớn public, `/auth/me`, đổi mật khẩu và sessions yêu cầu login. GET meeting endpoints và API join/leave/messages/webrtc/recordings được mở công khai theo matcher. Các API quản lý khác yêu cầu JWT. Mức hạn chế endpoint HTTP không thay thế kiểm tra quyền nghiệp vụ trong service.

FE lưu access token trong `localStorage` (`meetspace_access_token`), refresh token ở cookie HttpOnly `meetspace_refresh_token`. API client tự thử refresh khi token hết hạn/401. Đáng chú ý, `ensureDemoToken()` tự đăng nhập tài khoản demo `alex@meetspace.io`/`Password123!` khi thiếu token ở các API không public; đây là cơ chế demo có ảnh hưởng trực tiếp tới cách trải nghiệm đăng nhập và phải được mô tả như hiện trạng.

## 3.6. Thiết kế API

API base `/api/v1`, response thành công thường bọc trong `{success,message,data,timestamp}`; lỗi được chuẩn hóa bởi `GlobalExceptionHandler`/`ApiErrorResponse`. DTO được xác thực bằng Jakarta Validation. Danh mục chi tiết ở [Phụ lục A](#phụ-lục-a-danh-mục-api-khảo-sát).

# CHƯƠNG 4. MÔ TẢ CHI TIẾT CÁC CHỨC NĂNG

## 4.1. Tài khoản và xác thực

**Mục đích/đối tượng:** tạo và bảo vệ tài khoản người dùng; khách truy cập được dùng các luồng họp cho phép khách.  
**Điều kiện:** đăng ký gửi họ tên/email/password hợp lệ; đăng nhập cần email/password; API bảo vệ yêu cầu access JWT.  
**Luồng:** trang `/register` hoặc `/login` gọi `authApi` → `AuthController` → `AuthService` kiểm tra/lưu `AppUser`, tạo access/refresh → Mongo lưu user và refresh hash; BE đặt refresh token cookie HttpOnly → FE giữ access token ở localStorage. Refresh rotation và logout thu hồi refresh token.  
**Quy tắc/kết quả:** password BCrypt; email chuẩn hóa; access mặc định 15 phút, refresh mặc định 7 ngày. Hỗ trợ OAuth controller theo provider `google`/`github`, nhưng request nhận thông tin profile từ FE; code khảo sát không cho thấy redirect/callback hoặc xác minh token trực tiếp với nhà cung cấp. Quên mật khẩu tạo reset token và gửi mail; khi cấu hình thiếu SMTP, controller có thể trả `devResetToken`.  
**Ngoại lệ:** email trùng, thông tin không hợp lệ, sai thông tin đăng nhập, token hết hạn/đã dùng hoặc phiên đã thu hồi.  
**Source:** `FE/src/app/(auth)/{login,register,forgot-password}/page.tsx`, `FE/src/lib/api.ts`; BE `auth/controller/AuthController.java`, `auth/service/{AuthService,AccountSecurityService}.java`, `auth/entity/`.

## 4.2. Hồ sơ và cài đặt

**Mục đích/đối tượng:** người dùng đã đăng nhập xem/sửa tên, avatar, bio và các cờ notification; đổi mật khẩu, xem/thu hồi session.  
**Luồng:** trang settings gọi `userApi`/`authApi` → controller/service xác định user từ JWT → Mongo cập nhật `users` hoặc token session; avatar multipart được lưu theo logic `UserService` và URL trả về.  
**Quy tắc/kết quả:** người dùng sửa hồ sơ của chính mình; giới hạn upload phụ thuộc validation/service và cấu hình multipart. Các cờ notification có dữ liệu lưu, nhưng không thấy worker gửi thông báo/reminder tương ứng.  
**Source:** `FE/src/app/(dashboard)/settings/page.tsx`; `BE/user/controller/UserController.java`, `user/service/UserService.java`, `auth/controller/AuthController.java`.

## 4.3. Tạo phòng tức thời và lịch họp

**Mục đích/đối tượng:** người dùng đã xác thực tạo phòng ngay hoặc đặt lịch.  
**Luồng:** dashboard/dialog/schedule nhập title, mô tả, thời gian, visibility, password, waiting room và cờ tính năng → API create → service tạo mã phòng, lưu document meeting; phòng tức thời đồng thời lưu participant host → FE nhận meeting code và chuyển sang join/meeting. Lịch mời email được gửi qua endpoint `/invite`.  
**Quy tắc:** ngày kết thúc sau ngày bắt đầu; lịch bắt đầu không quá khứ quá một phút; password được hash. Tạo tức thời đặt trạng thái LIVE; tạo lịch đặt SCHEDULED. Một số flag instant mặc định false nếu request bỏ trống do service dùng `Boolean.TRUE.equals`.  
**Kết quả:** meeting document và mã phòng; với instant có host participant.  
**Ngoại lệ:** ngày giờ không hợp lệ, host không tồn tại, mã sinh lỗi.  
**Source:** `FE/src/components/shared/create-meeting-dialog.tsx`, `FE/src/app/(dashboard)/schedule/page.tsx`; `BE/meeting/controller/MeetingController.java`, `meeting/service/MeetingService.java`, DTO `Create*MeetingRequest.java`.

## 4.4. Tham gia và rời phòng

**Mục đích/đối tượng:** user hoặc guest vào cuộc họp bằng code/ID.  
**Điều kiện:** họp chưa kết thúc/hủy; password đúng nếu có; khách được phép; phòng không bị khóa với người không phải host.  
**Luồng:** trang `/join` tra cứu meeting code; gửi displayName/password; BE xác định user JWT nếu có, tạo/cập nhật participant. Bật waiting room thì người không phải host vào `WAITING`; host/co-host duyệt để chuyển `JOINED`. Participant đã joined mới được cấp connection details từ LiveKitService nếu cấu hình; nếu lỗi, BE vẫn trả object LIVEKIT với URL `NOT_CONFIGURED` và token null. FE thực tế sau đó khởi tạo WebRTC mesh, không sử dụng token LiveKit để kết nối.  
**Rời phòng:** FE gọi leave API; BE đánh dấu `LEFT` và `leftAt`, còn browser dừng local tracks/ngắt signaling.  
**Ngoại lệ:** meeting không tồn tại, password sai, guest bị cấm, phòng khóa/kết thúc/hủy.  
**Source:** `FE/src/app/join/page.tsx`, `FE/src/app/meeting/[roomId]/page.tsx`; `BE/participant/service/ParticipantService.java`, `ParticipantController.java`, `livekit/service/LiveKitService.java`.

## 4.5. Âm thanh, video và chia sẻ màn hình

**Mục đích/đối tượng:** trao đổi media trong cuộc họp.  
**Luồng:** trình duyệt xin quyền camera/micro, dựng `RTCPeerConnection` cho peer, signaling offer/answer/ICE qua STOMP topic hoặc HTTP fallback; STUN Google cấu hình mặc định, TURN lấy từ biến môi trường FE. Chia sẻ màn hình dùng `getDisplayMedia`; trạng thái cục bộ và remote stream hiển thị qua video grid.  
**Quy tắc/kết quả:** cần trình duyệt hỗ trợ WebRTC và quyền thiết bị; TURN chỉ hoạt động khi được cấu hình. Mesh tạo kết nối theo cặp, do đó tải kết nối tăng theo số người tham dự. UI hỗ trợ mute/camera, trạng thái media và các thao tác host được phát signal. Chưa thấy enforcement thống nhất của `allowScreenShare` ở FE/BE.  
**Source:** `FE/src/lib/webrtc.ts`, `stomp.ts`, `FE/src/app/meeting/[roomId]/page.tsx`, components `meeting-controls.tsx`, `video-grid.tsx`; BE `webrtc/controller/WebRTCWebSocketController.java`, `config/WebSocketConfig.java`.

## 4.6. Chat trong cuộc họp

**Mục đích/đối tượng:** participant gửi/nhận tin nhắn và xem lịch sử.  
**Luồng:** UI gọi REST để tải lịch sử; gửi message qua STOMP `/app/meetings/{meetingId}/chat.send` hoặc REST POST; `ChatService` xác định meeting/participant, lưu `meeting_messages`, broadcast `/topic/meetings/{meetingId}/messages`.  
**Quy tắc/kết quả:** message có content, type (mặc định TEXT), người gửi và timestamp. Có phân trang.  
**Lưu ý:** matcher Security mở REST message và WebSocket handshake; interceptor xác thực STOMP nếu có Authorization header. Phải đánh giá service hiện tại để đảm bảo caller participant thuộc đúng meeting; contract không thay thế kiểm chứng quyền.  
**Source:** `FE/src/components/meeting/meeting-chat-panel.tsx`, `FE/src/lib/stomp.ts`; BE `chat/controller/ChatController.java`, `chat/service/ChatService.java`, `chat/websocket/ChatWebSocketController.java`, `chat/entity/MeetingMessage.java`.

## 4.7. Quản lý thành viên và quyền

Host/co-host có thể xem danh sách, duyệt người đang chờ, loại participant. Host chính có thể nâng/hạ co-host/participant. Quyền được kiểm tra trong `ParticipantService`; remove từ chối xóa host; role endpoint cấm gán `HOST`. Tín hiệu kick/room-lock/media được FE khai báo và signaling relay phát đi, nhưng việc cập nhật trạng thái server đối với các signal này không tương đương endpoint quản trị participant.

`GET participants` trả tất cả participant theo meeting, không chỉ người đang hoạt động. API leave nhận participantId và hiện không xác minh ownership bằng `optionalUserId`; chỉ kiểm tra participant thuộc meeting. Đây là hạn chế kiểm soát truy cập cần xem xét trước triển khai công khai.

## 4.8. Lời mời và danh bạ

Có hai luồng khác nhau:

- **Email mời họp:** endpoint `POST /meetings/{meetingId}/invite?email=...&joinUrl=...` gọi `EmailService`; nếu SMTP thiếu, log nội dung giả lập. Code controller hiện gọi `getMeetingById` nhưng không kiểm tra người gửi có phải host trước khi gửi email.
- **Invitation token:** `POST /meetings/{id}/invitations`, list, accept/decline token qua `InvitationService`, lưu `meeting_invitations`.
- **Bạn bè:** tìm directory, gửi yêu cầu, chấp nhận, xóa/từ chối; lưu `friendships`.

FE tích hợp danh bạ trong `/contacts`; trang schedule mời email sau khi tạo. Source: `FE/src/app/(dashboard)/contacts/page.tsx`, `schedule/page.tsx`; BE `invitation/`, `friend/`, `mail/service/EmailService.java`.

## 4.9. Lịch sử cuộc họp

FE có route `/history`; backend endpoint `/meetings/history` tồn tại nhưng trang này không gọi endpoint đó. `FE/src/app/(dashboard)/history/page.tsx` gọi `GET /meetings?size=50`, nhận danh sách meeting chung, rồi tự gán thời lượng theo loại họp, dùng fallback ngày nếu thiếu timestamp và chỉ dựng host trong mảng participant hiển thị. Endpoint history BE hiện gọi `findByHostAndStatusIn(user, [ENDED,CANCELLED])`, do đó chỉ trả cuộc họp đã kết thúc/hủy mà người dùng làm host, không phải mọi cuộc họp từng tham gia. Không có collection history riêng; participant có joinedAt/leftAt trong `meeting_participants`.

## 4.10. Ghi, xem và quản lý bản ghi

**Luồng:** ở room, FE ghép media stream cục bộ/remote theo code hiện có, dùng `MediaRecorder` ở trình duyệt; khi dừng, dựng Blob/FormData và upload. Backend ghi file vào `uploads/recordings`, tạo metadata document. Trang recordings gọi list/detail/stream/download/delete.  
**Điều kiện:** browser hỗ trợ MediaRecorder; kích thước file không vượt giới hạn multipart.  
**Hạn chế:** không có tác vụ record phía LiveKit; tệp cục bộ không có volume mount riêng được khai báo trong Docker Compose nên tính bền vững sau khi thay container chưa được bảo đảm bởi cấu hình này. API recordings được SecurityConfig mở công khai; delete/list/detail/stream cần được đánh giá lại về quyền truy cập. Cờ `allowRecording` không được chứng minh là đang được enforcement nhất quán.  
**Source:** `FE/src/app/meeting/[roomId]/page.tsx`, `FE/src/app/(dashboard)/recordings/page.tsx`, `[id]/page.tsx`; BE `recording/controller/RecordingController.java`, `recording/service/RecordingService.java`, `recording/entity/Recording.java`.

## 4.11. Quản trị hệ thống, notification và tính năng chưa thấy

`AccountRole.ADMIN` có trong enum/seed nhưng chưa tìm thấy admin controller/page hoặc nghiệp vụ phân quyền admin. Các trường cài đặt email/reminder/push notification tồn tại, nhưng không thấy module gửi push/reminder hoặc collection notification. Không thấy lịch sử audit, báo cáo analytics vận hành hoặc cấu hình chính sách tenant.

# CHƯƠNG 5. QUY TRÌNH HOẠT ĐỘNG CỦA HỆ THỐNG

## 5.1. Đăng ký/đăng nhập

```mermaid
sequenceDiagram
  actor User as Người dùng
  participant FE as FE
  participant Auth as AuthController / AuthService
  participant DB as MongoDB
  User->>FE: Nhập thông tin đăng ký/đăng nhập
  FE->>Auth: POST /auth/register hoặc /auth/login
  Auth->>DB: Tìm hoặc lưu users; lưu refresh token hash
  DB-->>Auth: Kết quả truy vấn/lưu
  Auth-->>FE: access token + user; đặt cookie refresh HttpOnly
  FE-->>User: Vào dashboard / hiển thị lỗi
```

## 5.2. Tạo phòng họp

```mermaid
flowchart TD
  A["Người dùng đã đăng nhập"] --> B{"Chọn họp ngay hay lên lịch?"}
  B -->|"Ngay"| C["POST /meetings/instant"]
  B -->|"Lịch"| D["Nhập thời gian và tùy chọn"]
  D --> E["POST /meetings/scheduled"]
  C --> F["Service tạo meeting + host participant"]
  E --> G["Service kiểm tra thời gian và lưu meeting"]
  F --> H["Trả mã phòng / chuyển vào phòng"]
  G --> I{"Có nhập email mời?"}
  I -->|"Có"| J["Gọi /meetings/{id}/invite"]
  I -->|"Không"| K["Hiển thị cuộc họp đã lên lịch"]
  J --> K
```

## 5.3. Tham gia phòng

```mermaid
sequenceDiagram
  actor User as Người tham gia
  participant FE as FE
  participant BE as Meeting / Participant API
  participant DB as MongoDB
  participant LK as LiveKitService
  User->>FE: Nhập mã, tên, password nếu cần
  FE->>BE: GET meeting/code/{code}; POST {id}/join
  BE->>DB: Đọc meeting; kiểm tra và lưu participant
  alt Waiting room bật, không phải host
    BE-->>FE: participant WAITING; connection null
  else Được vào
    BE->>LK: Tạo connection details nếu đã cấu hình
    LK-->>BE: LiveKit URL/token hoặc lỗi cấu hình
    BE-->>FE: participant + connection details
  end
  Note over FE: Source FE khởi tạo WebRTC mesh/signaling; không dùng LiveKit client.
```

## 5.4. Diễn ra cuộc họp

```mermaid
sequenceDiagram
  participant A as Trình duyệt A
  participant BE as Backend signaling/chat
  participant DB as MongoDB
  participant B as Trình duyệt B
  A->>BE: STOMP offer/ICE hoặc HTTP signal
  BE-->>B: Broadcast topic / HTTP poll
  B->>A: WebRTC peer connection trực tiếp
  A->>BE: Chat qua STOMP hoặc REST
  BE->>DB: Lưu meeting_messages
  BE-->>B: Broadcast tin nhắn
  Note over A,B: Media camera/micro/screen đi qua WebRTC peer mesh; signaling không phải media.
```

## 5.5. Kết thúc/rời cuộc họp

```mermaid
flowchart TD
  A["Participant bấm rời hoặc host kết thúc"] --> B{"Ai thao tác?"}
  B -->|"Participant"| C["POST participants/leave?participantId"]
  C --> D["BE cập nhật status LEFT, leftAt"]
  D --> E["FE dừng tracks và ngắt signaling"]
  B -->|"Host"| F["POST meetings/{id}/end"]
  F --> G["BE kiểm tra host; cập nhật meeting ENDED"]
  G --> H["Các participant JOINED chuyển LEFT"]
  H --> E
```

## 5.6. Quản lý thành viên/quyền

```mermaid
flowchart TD
  A["Participant gửi yêu cầu vào"] --> B{"Waiting room?"}
  B -->|"Không"| C["Status JOINED; có thể nhận connection details"]
  B -->|"Có"| D["Status WAITING"]
  D --> E{"Host hoặc co-host duyệt?"}
  E -->|"Duyệt"| F["Status JOINED"]
  E -->|"Không"| D
  C --> G{"Host/co-host quản lý?"}
  F --> G
  G -->|"Remove"| H["Status REMOVED"]
  G -->|"Host chính đổi role"| I["Role CO_HOST / PARTICIPANT"]
```

## 5.7. Ghi và lưu bản ghi

```mermaid
sequenceDiagram
  actor Host as Người ghi
  participant FE as Browser MediaRecorder
  participant BE as Recording API
  participant FS as Filesystem
  participant DB as MongoDB
  Host->>FE: Bắt đầu/dừng ghi
  FE->>FE: Thu media stream; tạo Blob
  FE->>BE: POST /recordings/upload (multipart)
  BE->>FS: Lưu tệp trong uploads/recordings
  BE->>DB: Lưu metadata recording
  BE-->>FE: Trả thông tin bản ghi
```

# CHƯƠNG 6. ĐÁNH GIÁ HỆ THỐNG

## 6.1. Bảng mức độ triển khai

| STT | Chức năng | Mức độ triển khai | Vị trí source code | Ghi chú |
|---:|---|---|---|---|
| 1 | Đăng ký/đăng nhập, refresh/logout | Hoàn thiện | FE auth pages, `FE/src/lib/api.ts`; BE `auth/` | Luồng JWT/cookie có xử lý; OAuth chỉ nhận payload, chưa xác minh trực tiếp provider trong code khảo sát. Cơ chế auto demo login trong FE. |
| 2 | Quên/đặt lại/đổi mật khẩu, session | Hoàn thiện | FE forgot-password/settings; BE `auth/` | Gửi SMTP thực khi cấu hình; fallback trả dev token/log. |
| 3 | Hồ sơ và avatar | Hoàn thiện | FE settings; BE `user/` | Có profile, multipart upload. |
| 4 | Tạo phòng tức thời | Hoàn thiện | Create dialog; BE meeting controller/service | Lưu DB và host participant. |
| 5 | Lên lịch/hủy họp | Hoàn thiện | FE schedule; BE meeting | Tạo, validate và cancel có DB flow. |
| 6 | Lịch sử cuộc họp | Một phần | FE `(dashboard)/history`; BE `MeetingService.getUserMeetingHistory` | FE gọi `/meetings` chung, tự suy ra duration/fallback date và chỉ hiện host như participant; BE `/history` chỉ lọc họp ended/cancelled do user host. |
| 7 | Tham gia/rời phòng | Hoàn thiện | FE join/meeting; BE participant | Có khách, password, lock, waiting; leave chỉ xác minh participant thuộc phòng, chưa ownership. |
| 8 | WebRTC audio/video | Một phần | FE `lib/webrtc.ts`, meeting page; BE webrtc signaling | Có P2P mesh signaling; chưa dùng LiveKit client/SFU. TURN chỉ tùy cấu hình. |
| 9 | Chia sẻ màn hình | Một phần | FE meeting page/video-grid; BE meeting flags | Browser `getDisplayMedia`; chưa thấy enforcement `allowScreenShare` nhất quán hoặc test nhiều peer. |
| 10 | Chat cuộc họp | Hoàn thiện | FE meeting chat/stomp; BE `chat/` | REST/STOMP, lưu Mongo và phân trang. |
| 11 | Waiting room, duyệt participant | Hoàn thiện | FE participants panel; BE participant service | State `WAITING` và endpoint admit. |
| 12 | Remove, role host/co-host | Hoàn thiện | FE meeting controls/panel; BE participant service | Backend có checks host/co-host; cập nhật role chỉ host chính. |
| 13 | Gửi lời mời qua email | Một phần | FE schedule/contacts; BE meeting invite + EmailService | SMTP có thể dev-simulate; controller chưa kiểm tra host quyền trước khi gửi. |
| 14 | Invitation token accept/decline | Chỉ có Backend | BE `invitation/` | Chưa thấy client API/UI tương ứng trong FE API client. |
| 15 | Danh bạ/kết bạn | Hoàn thiện | FE contacts; BE `friend/` | Tìm directory, gửi/nhận/chấp nhận/xóa. |
| 16 | Ghi và lưu bản ghi | Một phần | FE meeting MediaRecorder; BE `recording/` | Upload và lưu local có thật; không phải recording cloud/server. Filesystem không được mount volume riêng trong Compose; endpoint recordings public. |
| 17 | Redis cache/presence | Chỉ cấu hình | `BE/application.yml`, `config/RedisConfig.java`, Compose | Không thấy code nghiệp vụ sử dụng RedisTemplate. |
| 18 | LiveKit conferencing | Một phần / tích hợp chưa nối FE | BE `livekit/`, participant service; Compose | BE token service có thật; FE kết nối mesh, không có `livekit-client`. |
| 19 | Thông báo push/reminder | Chỉ có giao diện/dữ liệu cấu hình | FE settings; `AppUser` flags | Không thấy hệ thống gửi notification/reminder. |
| 20 | Quản trị admin | Chưa triển khai | `AccountRole`, seeder | Có role ADMIN nhưng không tìm thấy module/màn quản trị. |
| 21 | WebRTC signaling fallback HTTP | Một phần | FE `lib/stomp.ts`; BE `webrtc/controller/WebRTCWebSocketController.java` | Buffer RAM tối đa 200 signals/phòng; mất khi restart, không chia sẻ giữa replicas, polling API public. |

## 6.2. Ưu điểm

- Tổ chức BE theo domain rõ ràng, có lớp controller/service/repository/entity/DTO.
- Có validation, envelope lỗi, JWT, hash password/token, lưu trạng thái participant và cuộc họp.
- Hỗ trợ cả REST lẫn WebSocket cho chat/signaling; UI có luồng họp trực tiếp và nhiều state thực tế.
- Có phân biệt được guest, host, co-host; có trạng thái meeting/participant cụ thể.
- Có Docker Compose cho các dịch vụ nền và Swagger/OpenAPI.

## 6.3. Hạn chế và điểm cần lưu ý

- README/API contract mô tả LiveKit như đường truyền họp; thực tế FE chạy WebRTC mesh. Cần thống nhất implementation và tài liệu trước khi đánh giá hiệu năng/scale.
- WebRTC signal buffer chỉ ở RAM; không bền vững hoặc hoạt động đúng khi backend chạy nhiều replica. HTTP polling cứ 800ms theo FE.
- `ensureDemoToken()` tự đăng nhập user demo làm sai lệch luồng bảo mật và quyền người dùng khi triển khai ngoài demo.
- Một số API được cấu hình public rộng (GET meetings, messages/join/leave/webrtc, recordings); cần rà quyền và dữ liệu nhạy cảm.
- Endpoint leave chỉ kiểm tra participant thuộc meeting chứ không xác thực participant có phải chính người gọi; endpoint gửi email invite không xác minh host.
- API lịch sử lọc theo host thay vì membership participant. UI có các nội dung diễn đạt tính năng rộng hơn bằng chứng backend (ví dụ AI transcript, cloud recordings).
- Lưu recording trên filesystem container, không có persistent volume trong compose; metadata có thể còn trong Mongo trong khi file mất khi container bị thay thế.
- Redis được khởi chạy và cấu hình nhưng không được dùng; các cờ notification/recording/chat không được chứng minh enforcement nhất quán.
- `DatabaseSeeder` tạo user/meeting/demo data khi database trống; dữ liệu demo cần được phân biệt với dữ liệu người dùng thật.

## 6.4. Hướng phát triển đề xuất (ngoài phạm vi triển khai hiện tại)

1. Chọn một media architecture nhất quán: nối FE với LiveKit SDK hoặc loại bỏ mô tả LiveKit và chuẩn hóa P2P mesh với giới hạn quy mô rõ ràng.
2. Bổ sung authorization theo participant/user ở join/leave/chat/recording/invite và kiểm tra mọi feature flag tại BE.
3. Loại cơ chế demo auto-login khỏi flow người dùng thông thường; quản lý secrets qua cấu hình an toàn.
4. Chuyển signal/presence phù hợp sang hạ tầng dùng chung nếu cần chạy nhiều instance; đặt TTL và chính sách dọn dữ liệu.
5. Lưu recording trong object storage hoặc persistent volume; ràng buộc quyền xem/tải/xóa theo meeting.
6. Sửa history truy vấn qua participant records để phản ánh người tham dự; đồng bộ FE với response backend.
7. Chỉ bật Redis khi có nghiệp vụ cache/presence rõ ràng; nếu không, bỏ cấu hình không dùng trong bản triển khai tương lai.
8. Bổ sung quản lý lịch reminder/notification và admin nếu nằm trong phạm vi sản phẩm.

# CHƯƠNG 7. KẾT LUẬN

MeetSpace hiện có nền tảng nghiệp vụ đáng kể: tài khoản, quản lý phòng, tham gia có waiting room, chat lưu trữ, danh bạ, email và bản ghi tải lên. Tuy nhiên, cần mô tả đúng ranh giới giữa phần chạy thật trong FE/BE và phần mới cấu hình hoặc chỉ được quảng bá trong UI/tài liệu. Đặc biệt, media transport hiện tại là WebRTC P2P mesh; LiveKit mới được tích hợp ở backend để tạo token, còn Redis chưa được dùng bởi nghiệp vụ. Lịch sử họp, kiểm soát quyền một số endpoint, storage recording và demo auto-login là các điểm ảnh hưởng trực tiếp đến độ hoàn chỉnh và an toàn khi triển khai.

Báo cáo phản ánh source code tại thời điểm khảo sát; để kết luận chất lượng vận hành cần kiểm thử tích hợp với MongoDB, SMTP, trình duyệt/thiết bị, cấu hình TURN và các dịch vụ Docker thực tế.

# PHỤ LỤC A. DANH MỤC API KHẢO SÁT

Các endpoint dưới đây suy ra từ mapping hiện tại trong controller. `{id}`/`{meetingId}` là mã Mongo ID hoặc khóa được service chấp nhận tùy endpoint; một số endpoint meeting cũng tìm theo meetingCode. Payload chi tiết nằm trong DTO tương ứng. Các lỗi chung gồm 400 validation/quy tắc, 401 chưa xác thực/sai token, 403 thiếu quyền, 404 không tồn tại, 409/trạng thái xung đột nếu được ánh xạ bởi exception handler. Không liệt kê lỗi không có bằng chứng tại service.

## A.1. Auth — `auth/controller/AuthController.java`

| Method | Endpoint | Mục đích / đầu vào | Điều kiện và kết quả |
|---|---|---|---|
| POST | `/auth/register` | `RegisterRequest` (fullName/email/password) | Tạo user, trả access token/user, set refresh cookie; lỗi validation/email đã tồn tại. |
| POST | `/auth/login` | email/password | Xác thực, trả token/user, set cookie; sai thông tin bị từ chối. |
| POST | `/auth/oauth/{provider}` | provider + OAuthLoginRequest | Login/tạo theo dữ liệu profile nhận từ client; chưa thấy verify trực tiếp provider token. |
| POST | `/auth/refresh` | refresh cookie | Rotate refresh, trả access token và đặt cookie mới; token thiếu/hết hạn/revoked lỗi. |
| POST | `/auth/logout` | cookie hiện tại, có thể JWT | Thu hồi refresh session và xóa cookie. |
| GET | `/auth/me` | JWT | Trả profile người dùng hiện tại. |
| POST | `/auth/forgot-password` | email | Tạo reset token; gửi email hoặc trả dev token tùy config. |
| POST | `/auth/reset-password` | token, newPassword | Kiểm tra token và đổi password. |
| POST | `/auth/change-password` | currentPassword, newPassword + JWT | Đổi password tài khoản hiện tại. |
| GET | `/auth/sessions` | JWT + refresh cookie | Danh sách session đang hiệu lực, nhận diện session hiện tại. |
| DELETE | `/auth/sessions/{sessionId}` | JWT | Thu hồi session thuộc user hiện tại. |

## A.2. Users — `user/controller/UserController.java`

| Method | Endpoint | Mục đích / đầu vào | Điều kiện và kết quả |
|---|---|---|---|
| GET | `/users/me` | JWT | Lấy hồ sơ hiện tại. |
| PUT | `/users/me` | JWT + các trường profile/preferences | Cập nhật hồ sơ, trả user. |
| POST | `/users/me/avatar` | JWT + multipart `file` | Upload avatar, trả user/avatar URL. |
| GET | `/users/search?query=&page=&size=` | Từ khóa và phân trang | Tìm user; yêu cầu xác thực theo SecurityConfig. |
| GET | `/users/{id}` | ID | Lấy profile user; yêu cầu xác thực. |

## A.3. Meetings — `meeting/controller/MeetingController.java`

| Method | Endpoint | Mục đích / đầu vào | Quy tắc chính / kết quả |
|---|---|---|---|
| POST | `/meetings/instant` | `CreateInstantMeetingRequest` | JWT; tạo meeting LIVE và host participant. |
| POST | `/meetings/scheduled` | `CreateScheduledMeetingRequest` | JWT; thời gian hợp lệ; tạo SCHEDULED. |
| GET | `/meetings?status=&search=&page=&size=` | Bộ lọc/phân trang | Public theo SecurityConfig; trả danh sách meeting. |
| GET | `/meetings/{meetingId}` | ID/khóa | Public; trả chi tiết. |
| GET | `/meetings/code/{code}` | Meeting code | Public; tra cứu theo mã. |
| PATCH | `/meetings/{meetingId}` | `UpdateMeetingRequest` | Host; không cập nhật meeting ended/cancelled. |
| POST | `/meetings/{meetingId}/start` | Không body | Host; đổi SCHEDULED sang LIVE; không start ended/cancelled. |
| POST | `/meetings/{meetingId}/end` | Không body | Host; LIVE thành ENDED; participant joined thành LEFT. |
| POST | `/meetings/{meetingId}/cancel` | Không body | Host; không hủy ENDED. |
| POST | `/meetings/{meetingId}/lock?locked=` | boolean | Host khóa/mở phòng. |
| POST | `/meetings/{meetingId}/invite?email=&joinUrl=` | Email, URL tùy chọn | Gửi email; code controller hiện không kiểm tra host. |
| POST | `/meetings/{meetingId}/join` | `JoinMeetingRequest` | Public/guest; validation meeting/password/guest/lock; trả participant và connection. |
| GET | `/meetings/history?page=&size=` | JWT | Hiện truy vấn các meeting ended/cancelled do user host. |

## A.4. Participants — `participant/controller/ParticipantController.java`

| Method | Endpoint | Mục đích / đầu vào | Quy tắc chính / kết quả |
|---|---|---|---|
| POST | `/meetings/{meetingId}/participants/join` | Join request | Cùng service với meeting join; route thứ hai cho cùng nghiệp vụ. |
| POST | `/meetings/{meetingId}/participants/leave?participantId=` | Participant ID | Public; đánh dấu LEFT nếu participant thuộc meeting. |
| GET | `/meetings/{meetingId}/participants` | Meeting ID | Trả tất cả participant lưu cho phòng. |
| DELETE | `/meetings/{meetingId}/participants/{participantId}` | Participant ID + JWT | Host/co-host; không loại host. |
| PATCH | `/meetings/{meetingId}/participants/{participantId}/role` | `UpdateRoleRequest` + JWT | Host chính; không gán role HOST. |
| POST | `/meetings/{meetingId}/participants/{participantId}/admit` | Participant ID + JWT | Host/co-host chuyển WAITING thành JOINED. |

## A.5. Chat — `chat/controller/ChatController.java`, `ChatWebSocketController.java`

| Method / transport | Endpoint | Đầu vào và xử lý |
|---|---|---|
| GET | `/meetings/{meetingId}/messages?page=&size=` | Lịch sử theo thời gian; trả trang tin nhắn. |
| POST | `/meetings/{meetingId}/messages?participantId=` | `SendMessagePayload`; lưu tin nhắn, trả message. |
| STOMP SEND | `/app/meetings/{meetingId}/chat.send` | Payload nội dung, participantId, messageType; lưu rồi broadcast topic. |
| STOMP SUBSCRIBE | `/topic/meetings/{meetingId}/messages` | Nhận tin nhắn realtime. |

## A.6. WebRTC signaling

| Method / transport | Endpoint | Mục đích / giới hạn |
|---|---|---|
| STOMP SEND | `/app/meetings/{meetingId}/webrtc.signal` | Relay signal đến topic `/topic/meetings/{meetingId}/webrtc`; append buffer memory. |
| POST | `/api/v1/meetings/{meetingId}/webrtc/signal` | HTTP relay, trả sequence; public theo matcher. |
| GET | `/api/v1/meetings/{meetingId}/webrtc/signals?afterSeq=` | Poll các signal mới hơn; RAM buffer giới hạn 200/phòng. |

## A.7. Invitations — `invitation/controller/InvitationController.java`

| Method | Endpoint | Mục đích / đầu vào |
|---|---|---|
| POST | `/meetings/{meetingId}/invitations` | `CreateInvitationRequest`; tạo invitation token theo nghiệp vụ. |
| GET | `/meetings/{meetingId}/invitations` | Danh sách invitation của meeting. |
| POST | `/invitations/accept` | `RespondInvitationRequest` token; public; accept invitation. |
| POST | `/invitations/decline` | Token; public; decline invitation. |

## A.8. Friends — `friend/controller/FriendController.java`

| Method | Endpoint | Mục đích / đầu vào |
|---|---|---|
| GET | `/friends` | Overview friends, incoming/outgoing requests; yêu cầu JWT. |
| GET | `/friends/directory?query=` | Tìm directory; yêu cầu JWT. |
| POST | `/friends/request` | `FriendRequestDto` gồm target user ID hoặc email; gửi yêu cầu. |
| POST | `/friends/{friendshipId}/accept` | Chấp nhận yêu cầu; yêu cầu JWT. |
| DELETE | `/friends/{friendshipId}` | Xóa hoặc từ chối quan hệ/yêu cầu. |

## A.9. Recordings — `recording/controller/RecordingController.java`

| Method | Endpoint | Mục đích / đầu vào |
|---|---|---|
| POST | `/recordings/upload` | Multipart recording + meetingId/title/hostName/duration; lưu file và metadata. |
| GET | `/recordings?page=&size=` | Liệt kê metadata. |
| GET | `/recordings/{id}` | Lấy metadata và tăng views. |
| GET | `/recordings/{id}/stream` | Trả nội dung file để phát. |
| GET | `/recordings/{id}/download` | Tải file. |
| DELETE | `/recordings/{id}` | Xóa file nếu tồn tại và metadata. |

**Lưu ý API contract:** `BE/docs/API_CONTRACT.md` là tài liệu tích hợp hữu ích nhưng không khớp hoàn toàn source hiện tại. Ví dụ contract mô tả route leave dạng `/participants/{participantId}/leave` và role dạng PUT, trong khi controller hiện dùng `/participants/leave?participantId=` và PATCH `/participants/{participantId}/role`; FE `api.ts` khớp phần lớn route hiện tại. Khi tích hợp, controller/DTO hiện hành là căn cứ thực tế.
