# Common Auth Server

Production-ready reusable authentication backend for multiple apps.

## Features

- Phone number login with WhatsApp OTP
- `libphonenumber-js` validation
- MongoDB user storage
- App/client registry using `appId`
- Access token + refresh token rotation
- Refresh token reuse detection
- Active session/device management
- OTP audit logs
- OTP cooldown and hourly limits
- Account blocking after repeated OTP failures
- Admin APIs for apps/users/audit logs
- Meta WhatsApp Cloud API adapter
- OpenWA adapter for POC/internal use
- Docker + docker-compose
- Swagger UI at `/api/docs`
- Health check at `/health`
- Pino request logging with request ID

## Setup

```bash
cp .env.example .env
npm install
npm run seed:app
npm run seed:admin
npm run dev
```

## Docker

```bash
docker compose up --build
```

## Auth APIs

```txt
POST   /api/auth/request-otp
POST   /api/auth/verify-otp
POST   /api/auth/refresh-token
POST   /api/auth/logout
GET    /api/auth/me
PATCH  /api/auth/me
GET    /api/auth/sessions
DELETE /api/auth/sessions/:deviceId
DELETE /api/auth/sessions
```

## Admin APIs

```txt
POST   /api/admin/login
POST   /api/admin/apps
GET    /api/admin/apps
PATCH  /api/admin/apps/:appId
GET    /api/admin/users
PATCH  /api/admin/users/:userId
GET    /api/admin/audit-logs
```

## Request OTP

```json
{
  "phone": "9876543210",
  "country": "IN",
  "appId": "modmyspace"
}
```

## Verify OTP

```json
{
  "phone": "9876543210",
  "country": "IN",
  "appId": "modmyspace",
  "otp": "123456",
  "deviceName": "Chrome Android",
  "profile": {
    "name": "Charan"
  }
}
```

## Production notes

- Use strong secrets with at least 32 characters.
- Use MongoDB Atlas or a managed MongoDB service.
- Use Meta WhatsApp Cloud API for production OTP.
- OpenWA is useful for POC/internal automation but is not the safest production OTP channel.
- Run behind HTTPS.
- Restrict `CORS_ORIGINS` in production.
