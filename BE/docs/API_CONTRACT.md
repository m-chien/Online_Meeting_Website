# MeetSpace Backend — API Contract & Integration Guide

Welcome to the **MeetSpace** Backend documentation. This document serves as the single source of truth for frontend engineers connecting to the MeetSpace backend services.

---

## 1. General Principles & Base Conventions

- **Base URL**: `http://localhost:8080` (or configured environment domain).
- **REST Version Prefix**: `/api/v1`
- **Content Type**: `application/json; charset=UTF-8`
- **Authentication**: JWT Bearer token in the `Authorization` header:
  ```http
  Authorization: Bearer <access_token>
  ```
- **Refresh Token**: Handled securely via HttpOnly cookie named `refresh_token` (with `Path=/api/v1/auth`, `SameSite=Strict`, `HttpOnly`, `Secure`).

---

## 2. Standard Response Envelopes

### Success Envelope (`ApiResponse<T>`)
Every successful HTTP response is wrapped in a consistent payload:

```json
{
  "success": true,
  "message": "Operation description",
  "data": { ... },
  "timestamp": "2026-11-05T12:00:00Z"
}
```

### Paginated Envelope (`ApiResponse<PageResponse<T>>`)
```json
{
  "success": true,
  "message": "Retrieved successfully",
  "data": {
    "content": [ ... ],
    "page": 0,
    "size": 20,
    "totalElements": 42,
    "totalPages": 3,
    "last": false
  },
  "timestamp": "2026-11-05T12:00:00Z"
}
```

### Error Envelope (`ApiErrorResponse`)
```json
{
  "success": false,
  "code": "RESOURCE_NOT_FOUND",
  "message": "Meeting not found with id: '123'",
  "timestamp": "2026-11-05T12:00:00Z",
  "errors": {
    "field": "Validation message"
  }
}
```

---

## 3. Authentication & User Endpoints

### `POST /api/v1/auth/register`
Create a new user account. Sets the HttpOnly `refresh_token` cookie and returns an access token.

- **Request**:
```json
{
  "fullName": "Alex Rivera",
  "email": "alex@meetspace.io",
  "password": "StrongPassword123!"
}
```
- **Response (201 Created)**:
```json
{
  "success": true,
  "message": "User registered successfully",
  "data": {
    "accessToken": "eyJhbGciOiJIUzI1NiIsIn...",
    "tokenType": "Bearer",
    "expiresIn": 900,
    "user": {
      "id": 1,
      "email": "alex@meetspace.io",
      "fullName": "Alex Rivera",
      "accountRole": "USER",
      "avatarUrl": null,
      "createdAt": "2026-11-05T12:00:00Z"
    }
  }
}
```

### `POST /api/v1/auth/login`
Authenticate with email and password. Sets the HttpOnly `refresh_token` cookie.

- **Request**:
```json
{
  "email": "alex@meetspace.io",
  "password": "StrongPassword123!"
}
```
- **Response (200 OK)**: Same payload as register.

### `POST /api/v1/auth/refresh`
Rotate refresh token and issue a fresh access token. Uses either the HttpOnly cookie `refresh_token` or an optional request body `{ "refreshToken": "..." }`.

- **Response (200 OK)**:
```json
{
  "success": true,
  "message": "Tokens refreshed successfully",
  "data": {
    "accessToken": "eyJhbGciOi...",
    "tokenType": "Bearer",
    "expiresIn": 900,
    "user": { ... }
  }
}
```

### `POST /api/v1/auth/logout`
Revoke active session. Clears the HttpOnly `refresh_token` cookie.

- **Response (200 OK)**:
```json
{
  "success": true,
  "message": "Logged out successfully"
}
```

### `GET /api/v1/users/me`
Retrieve the currently authenticated user's profile.

### `PUT /api/v1/users/me`
Update profile details (e.g. `fullName`, `avatarUrl`, `preferences`).

---

## 4. Meeting Lifecycle Endpoints

### `POST /api/v1/meetings/instant`
Create and immediately start an instant conference meeting.
- **Request**:
```json
{
  "title": "Quick Design Sync",
  "allowChat": true,
  "allowScreenShare": true,
  "allowGuest": true,
  "waitingRoomEnabled": false
}
```
- **Response (201 Created)**:
```json
{
  "success": true,
  "message": "Instant meeting created successfully",
  "data": {
    "id": 10,
    "meetingCode": "msp-abc-xyz",
    "title": "Quick Design Sync",
    "status": "LIVE",
    "meetingType": "INSTANT",
    "host": {
      "id": 1,
      "email": "alex@meetspace.io",
      "fullName": "Alex Rivera"
    },
    "startedAt": "2026-11-05T12:00:00Z",
    "allowGuest": true,
    "allowChat": true,
    "allowScreenShare": true,
    "waitingRoomEnabled": false
  }
}
```

### `POST /api/v1/meetings/scheduled`
Schedule a future meeting.
- **Request**:
```json
{
  "title": "Sprint Planning",
  "description": "Bi-weekly sprint planning",
  "scheduledStartAt": "2026-11-06T14:00:00Z",
  "scheduledEndAt": "2026-11-06T15:00:00Z",
  "visibility": "PUBLIC",
  "meetingPassword": "optionalPassword",
  "waitingRoomEnabled": true,
  "allowGuest": false,
  "allowChat": true,
  "allowScreenShare": true,
  "allowRecording": false
}
```

### `GET /api/v1/meetings/code/{code}`
Retrieve meeting metadata by meeting code (`msp-xxx-xxx`).

### `POST /api/v1/meetings/{id}/start`
Host starts a scheduled meeting, setting status to `LIVE`.

### `POST /api/v1/meetings/{id}/end`
Host ends the meeting, setting status to `ENDED` and concluding participant sessions.

### `POST /api/v1/meetings/{id}/cancel`
Host cancels a scheduled meeting.

### `GET /api/v1/meetings/history`
List previous meetings attended by the authenticated user.

---

## 5. Participant & Joining (WebRTC Provisioning)

### `POST /api/v1/meetings/{id}/join`
Join a meeting (supports authenticated users and guest participants). Returns participant state and LiveKit WebRTC credentials.

- **Request**:
```json
{
  "displayName": "Alex Rivera",
  "meetingPassword": "optionalPassword"
}
```
- **Response (200 OK)**:
```json
{
  "success": true,
  "message": "Joined meeting successfully",
  "data": {
    "participant": {
      "id": 55,
      "meetingId": 10,
      "displayName": "Alex Rivera",
      "role": "HOST",
      "status": "JOINED",
      "joinedAt": "2026-11-05T12:00:00Z"
    },
    "connection": {
      "provider": "LIVEKIT",
      "serverUrl": "https://livekit.meetspace.io",
      "roomName": "meeting-10",
      "token": "eyJhbGciOi...",
      "expiresAt": "2026-11-05T18:00:00Z"
    }
  }
}
```
*Note: If waiting room is enabled and user is not Host/Co-host, `participant.status` will be `WAITING` and `connection` will be `null` until the host admits them.*

### `POST /api/v1/meetings/{id}/participants/{participantId}/leave`
Leave the meeting room.

### `GET /api/v1/meetings/{id}/participants`
Get all active and past participants for a meeting.

### `POST /api/v1/meetings/{id}/participants/{participantId}/admit`
Host/Co-host admits a participant from the waiting room.

### `POST /api/v1/meetings/{id}/participants/{participantId}/remove`
Host/Co-host kicks a participant from the meeting.

### `PUT /api/v1/meetings/{id}/participants/{participantId}/role`
Host promotes/demotes a participant (e.g. `CO_HOST` or `PARTICIPANT`).

---

## 6. Meeting Invitations

### `POST /api/v1/meetings/{id}/invitations`
Send an invite to an email address.
- **Request**:
```json
{
  "inviteeEmail": "colleague@company.com"
}
```

### `POST /api/v1/invitations/accept`
Accept invitation via token.
```json
{
  "token": "raw-token-from-email-link"
}
```

### `POST /api/v1/invitations/decline`
Decline invitation via token.

---

## 7. Real-Time Chat (WebSocket + STOMP)

### Connection
- **Endpoint**: `ws://localhost:8080/ws` (SockJS fallback: `http://localhost:8080/ws`)
- **STOMP Connect Headers**:
```stomp
CONNECT
Authorization: Bearer <access_token>
accept-version: 1.2
```

### Subscribe to Meeting Messages
Subscribe to topic:
```stomp
SUBSCRIBE
id: sub-0
destination: /topic/meetings/{meetingId}/messages
```

### Send Message
Send message frame:
```stomp
SEND
destination: /app/meetings/{meetingId}/chat.send
content-type: application/json

{
  "participantId": 55,
  "content": "Hello everyone!",
  "messageType": "TEXT"
}
```

### Broadcasted Payload
When a message is sent, the server persists it to MongoDB and broadcasts to `/topic/meetings/{meetingId}/messages`:
```json
{
  "id": 101,
  "meetingId": 10,
  "sender": {
    "participantId": 55,
    "displayName": "Alex Rivera",
    "avatarUrl": null
  },
  "content": "Hello everyone!",
  "messageType": "TEXT",
  "sentAt": "2026-11-05T12:01:00Z"
}
```

### Historical Messages REST Endpoint
`GET /api/v1/meetings/{meetingId}/messages?page=0&size=50`
Retrieve chronological chat history for late joiners or reconnects.

---

## 8. LiveKit WebRTC Video Integration

When `POST /api/v1/meetings/{id}/join` returns the `connection` object:
1. Connect using official LiveKit Client SDK (`livekit-client`):
```typescript
import { Room } from 'livekit-client';

const room = new Room();
await room.connect(connection.serverUrl, connection.token);
```
2. If LiveKit server credentials are not configured on backend, the API returns a graceful status with `serverUrl: "NOT_CONFIGURED"` and `token: null`.

