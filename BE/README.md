# MeetSpace — Backend REST API & Real-Time Conference Services

MeetSpace is an enterprise-grade online meeting platform backend built with **Java 21**, **Spring Boot 3.4**, **MongoDB**, **Spring Security (JWT)**, **WebSocket + STOMP**, and **LiveKit WebRTC**.

---

## 🚀 Tech Stack

| Component | Technology | Description |
|---|---|---|
| **Language** | Java 21 LTS | High-performance modern Java |
| **Framework** | Spring Boot 3.4.2 | Production-ready microframework |
| **Database** | MongoDB 7.0 | Document database, flexible schema & TTL indexes |
| **ORM / ODM** | Spring Data MongoDB | Document mapping, auditing & repository queries |
| **Security** | Spring Security 6 + JWT | Stateless Bearer token + HttpOnly refresh cookie |
| **Real-Time Chat** | WebSocket + STOMP | Sub-millisecond in-meeting chat messaging |
| **Video Conference** | LiveKit Java Server SDK | WebRTC SFU room token & permission provisioning |
| **Cache & Presence** | Redis 7 | User presence and distributed cache |
| **Documentation** | Springdoc OpenAPI / Swagger UI | Interactive REST exploration |
| **Containerization** | Docker & Docker Compose | Pre-configured MongoDB, Mongo Express, Redis & LiveKit stack |
| **Testing** | JUnit 5 Jupiter + Mockito | Unit and service lifecycle integration tests |

---

## 📂 Project Architecture

```
BE/
├── src/main/java/com/meetspace/be/
│   ├── auth/              # Registration, login, JWT rotation, refresh token
│   ├── chat/              # In-meeting chat entities, STOMP broker, persistence
│   ├── common/            # Unified ApiResponse, error handlers, enums, utils
│   ├── config/            # Security, CORS, WebSocket, Redis, OpenAPI configs
│   ├── invitation/        # Email invitations, secure tokens, accept/decline
│   ├── livekit/           # WebRTC SFU integration & token generation
│   ├── meeting/           # Meeting lifecycle (instant, scheduled, start, end)
│   ├── participant/       # Join flow, waiting room, role management
│   ├── security/          # JWT filter, UserDetailsService, UserPrincipal
│   └── user/              # User management, search, and profile updates
├── src/main/resources/
│   └── application.yml    # Primary configuration with SQL Server & Redis
├── src/test/              # JUnit 5 & Mockito test suite
├── docs/
│   └── API_CONTRACT.md    # Detailed REST & WebSocket API specification
├── docker-compose.yml     # Local orchestration for SQL Server, Redis & LiveKit
├── Dockerfile             # Multi-stage production container build
└── pom.xml
```

---

## 🛠️ Quick Start

### 1. Prerequisites
- **JDK 21** or later installed (`java -version`)
- **Docker & Docker Compose** (for running SQL Server and Redis locally)

### 2. Start Supporting Infrastructure
Launch Microsoft SQL Server 2022, Redis, and LiveKit Server in the background:

```bash
docker compose up -d sqlserver redis livekit
```

### 3. Configure Environment
Copy `.env.example` to `.env` or set environment variables:

```bash
cp .env.example .env
```

Key environment variables:
- `DB_HOST`: SQL Server host (default `localhost`)
- `DB_PORT`: SQL Server port (default `1433`)
- `DB_NAME`: Database name (default `meetspace`)
- `DB_USERNAME`: Database username (default `sa`)
- `DB_PASSWORD`: Database password (default `StrongPassword123!`)
- `JWT_SECRET`: Minimum 256-bit secret key for signing tokens
- `LIVEKIT_URL`: LiveKit WebRTC endpoint (e.g. `http://localhost:7880`)
- `LIVEKIT_API_KEY`: LiveKit API key (e.g. `devkey`)
- `LIVEKIT_API_SECRET`: LiveKit API secret (e.g. `secret`)

### 4. Run the Application

Using the Maven wrapper:

**On Windows (PowerShell / CMD):**
```powershell
.\mvnw.cmd spring-boot:run
```

**On Linux / macOS:**
```bash
./mvnw spring-boot:run
```

The application will start on **http://localhost:8080**.

---

## 📖 Interactive API Documentation

Once started, explore and test the complete API via Swagger UI:
- **Swagger UI**: [http://localhost:8080/swagger-ui.html](http://localhost:8080/swagger-ui.html)
- **OpenAPI JSON**: [http://localhost:8080/v3/api-docs](http://localhost:8080/v3/api-docs)

For frontend developers, consult the comprehensive specification at [docs/API_CONTRACT.md](docs/API_CONTRACT.md).

---

## 🧪 Running Tests

Execute the full automated test suite (covering Auth, Meeting lifecycle, Participant management, Chat broadcasting, and LiveKit provisioning):

**Windows:**
```powershell
.\mvnw.cmd test
```

**Linux / macOS:**
```bash
./mvnw test
```

---

## 📦 Production Build

To produce the standalone executable JAR:

```bash
.\mvnw.cmd clean package
```

Run the built JAR:
```bash
java -jar target/BE-0.0.1-SNAPSHOT.jar
```

Or build and run with Docker:
```bash
docker compose up -d --build
```

---

## 🔒 Security Best Practices Implemented
- Passwords hashed with BCrypt.
- Refresh tokens hashed with SHA-256 before storage in database.
- Refresh token rotation on every `/refresh` call to prevent token reuse attacks.
- Strict host verification on meeting modification, start, end, and kick actions.
- WebSocket STOMP endpoint protected with JWT authentication handshake.
- Secrets never exposed in REST responses or committed in git.
