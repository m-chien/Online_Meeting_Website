# Hướng dẫn triển khai Production — MeetSpace

## Kiến trúc tổng quan
- **Frontend (`FE/`)**: Next.js 16 + React 19 + Tailwind CSS v4 (cổng mặc định `3000`).
- **Backend (`BE/`)**: Spring Boot 3 (Java 21) + MongoDB + STOMP WebSocket + REST signaling fallback (cổng mặc định `8080`).
- **Media (WebRTC)**: P2P Mesh cho nhóm nhỏ; hỗ trợ bổ sung TURN server qua biến môi trường cho mạng 4G/NAT chặt và tùy chọn LiveKit SFU cho phòng đông người.

---

## 1. Chuẩn bị Database & Biến môi trường Backend (`BE/`)
1. Tạo MongoDB (MongoDB Atlas hoặc server riêng) và lấy chuỗi `MONGODB_URI`.
2. Tạo file `.env` (hoặc cấu hình Environment Variables trên Render / Railway / VPS) dựa theo `BE/.env.example`:
   - Bắt buộc đổi `JWT_SECRET` sang chuỗi ngẫu nhiên tối thiểu 32 ký tự.
   - Đặt `CORS_ALLOWED_ORIGINS` khớp chính xác domain Frontend (vd. `https://meet.yourdomain.com`).
   - Nếu cần gửi email mời họp / quên mật khẩu: điền `SPRING_MAIL_USERNAME` và App Password `SPRING_MAIL_PASSWORD`.
3. Chạy build & start Backend:
   ```bash
   cd BE
   ./mvnw clean package -DskipTests
   java -jar target/BE-0.0.1-SNAPSHOT.jar
   ```

---

## 2. Cấu hình Frontend (`FE/`) & TURN Server
1. Tạo `FE/.env.local` (hoặc cấu hình trên Vercel / Node server) theo `FE/.env.example`:
   - `NEXT_PUBLIC_SITE_URL`: domain công khai của Frontend.
   - `BACKEND_INTERNAL_URL`: địa chỉ nội bộ hoặc public của Backend để Next.js rewrite `/api/v1/*`.
   - `NEXT_PUBLIC_WS_URL`: URL WebSocket `wss://<be-domain>/ws` (nếu WebSocket bị chặn qua reverse proxy 1 cổng, ứng dụng vẫn tự chuyển sang HTTP polling `/api/v1/meetings/{id}/webrtc/*`).
2. **TURN Server (khuyến nghị khi chạy giữa Wi-Fi & 4G)**:
   - Đăng ký tài khoản miễn phí/trả phí tại Metered Open Relay / Cloudflare Calls / tự dựng `coturn`.
   - Điền `NEXT_PUBLIC_TURN_URLS`, `NEXT_PUBLIC_TURN_USERNAME`, `NEXT_PUBLIC_TURN_CREDENTIAL`.
3. Build & chạy Frontend:
   ```bash
   cd FE
   npm ci
   npm run build
   npm run start
   ```

---

## 3. Kiểm tra nhanh trên Local + Điện thoại (`ngrok`)
1. Terminal 1: chạy Backend Spring Boot (`8080`).
2. Terminal 2: chạy `cd FE && npm run dev` (`3000`).
3. Terminal 3: chạy `ngrok http 3000`.
4. Laptop mở `http://localhost:3000`, điện thoại mở link `https://...ngrok-free.dev` với tên hiển thị khác để kiểm tra vào phòng, chat và WebRTC.

---

## 4. Checklist trước khi công bố
- [ ] Cập nhật nội dung chính thức tại `/terms`, `/privacy`, `/contact` (`FE/src/app/*/page.tsx`).
- [ ] Đổi `JWT_SECRET` và kiểm tra `CORS_ALLOWED_ORIGINS` không chứa wildcard thừa.
- [ ] Xác minh HTTPS đang bật trên cả Frontend & Backend (trình duyệt chỉ cấp quyền `getUserMedia` trên `https://` hoặc `localhost`).
- [ ] Kiểm tra header `Permissions-Policy` trong `FE/next.config.ts` vẫn giữ `camera=(self), microphone=(self), display-capture=(self)`.
