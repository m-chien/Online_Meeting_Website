# MeetSpace — Premium Online Meeting Platform

Hệ thống nền tảng họp trực tuyến cao cấp, hiện đại được thiết kế theo phong cách Modern SaaS (Midnight Navy + Soft Blue + Warm Ivory) với kiến trúc độc lập giữa Frontend (Next.js) và Backend (Spring Boot REST API & WebSocket).

---

## 📂 Cấu trúc thư mục dự án

```text
Online_meeting_website/
├── FE/                      # Frontend Next.js 16 (App Router) + TypeScript + Tailwind CSS + shadcn/ui
│   ├── src/                 # Toàn bộ mã nguồn giao diện, components, hooks, types
│   │   ├── app/             # Các trang (dashboard, meeting room, meetings, schedule, contacts, recordings, settings, auth, join)
│   │   ├── components/      # Layout (Sidebar, Header), Dashboard widgets, Meeting Room (Grid, Speaker, Screen Share, Chat)
│   │   ├── data/            # Mock data có cấu trúc
│   │   ├── types/           # TypeScript interfaces
│   │   └── lib/             # Utility functions
│   ├── package.json
│   └── tsconfig.json
├── BE/                      # Backend Java 21 + Spring Boot 3.4 + MongoDB + LiveKit + Redis + WebSocket
│   ├── src/main/java/com/meetspace/be/
│   │   ├── auth/            # Đăng ký, đăng nhập, JWT rotation, refresh token
│   │   ├── chat/            # Chat trong phòng họp (WebSocket STOMP + lưu trữ MongoDB)
│   │   ├── common/          # Envelope ApiResponse chuẩn, GlobalExceptionHandler, Enums
│   │   ├── config/          # Security, CORS, WebSocket, Redis, OpenAPI configs
│   │   ├── invitation/      # Lời mời họp qua email, token bảo mật
│   │   ├── livekit/         # Tích hợp LiveKit SFU WebRTC & cấp token
│   │   ├── meeting/         # Vòng đời cuộc họp (instant, scheduled, start, end)
│   │   ├── participant/     # Join cuộc họp, waiting room, phân quyền Host/Co-host
│   │   ├── security/        # JWT filter, CustomUserDetailsService, UserPrincipal
│   │   └── user/            # Quản lý người dùng & hồ sơ cá nhân
│   ├── docs/
│   │   └── API_CONTRACT.md  # Tài liệu đặc tả API REST & WebSocket STOMP
│   ├── docker-compose.yml   # MongoDB 7.0, Mongo Express (Web UI), Redis 7 & LiveKit Server
│   ├── Dockerfile           # Multi-stage Docker build
│   └── pom.xml
└── README.md
```

---

## 💻 Hướng dẫn chạy dự án

### 1. Khởi chạy Backend (`BE`)

Yêu cầu: **JDK 21** và **Docker** (cho MongoDB, Mongo Express & Redis).

```bash
# 1. Khởi động MongoDB, Mongo Express và LiveKit
cd BE
docker compose up -d mongodb mongo-express redis

# 2. Chạy Spring Boot Backend
.\mvnw.cmd spring-boot:run   # Trên Windows
./mvnw spring-boot:run       # Trên Linux / macOS
```

- **REST API Base URL**: `http://localhost:8080/api/v1`
- **Swagger UI**: [http://localhost:8080/swagger-ui.html](http://localhost:8080/swagger-ui.html)
- **Mongo Express Web UI**: [http://localhost:8081](http://localhost:8081) (giao diện trực quan xem các collection và document trong MongoDB)
- **OpenAPI JSON**: [http://localhost:8080/v3/api-docs](http://localhost:8080/v3/api-docs)
- **Tài liệu API Contract**: [BE/docs/API_CONTRACT.md](BE/docs/API_CONTRACT.md)

### 2. Khởi chạy Frontend (`FE`)

Yêu cầu: **Node.js 18+**

```bash
cd FE
npm install
npm run dev
```

- **Frontend App**: `http://localhost:3000` (tự động chuyển hướng vào `/dashboard`)
