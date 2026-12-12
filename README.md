# EventSpot Server

REST API for **EventSpot**, an event venue booking platform. Built with Node.js, Express and MongoDB (Mongoose). Roles: **customer**, **owner**, **admin**.

## Getting Started

```bash
npm install
cp .env.example .env     # then fill in the values
npm run dev              # or: npm start
```

Required variables: `MONGODB_URI`, `JWT_SECRET`. The server stops at startup with a clear message if either is missing. See `.env.example` for the rest (CORS, rate limits, Cloudinary, SMTP).

Scripts: `npm start`, `npm run dev`, `npm run seed`, `npm run seed:menu`, `npm run seed:venues`.

> Seeding (`npm run seed`) **deletes existing users, venues and reviews**. Its sample accounts (e.g. `admin@swatvenue.com`) keep their original addresses.

## Project Structure

```text
server/
├── app.js                  # Builds the Express app (no listen, no DB) — reusable/testable
├── server.js               # Entry point: validate env, connect DB, listen, graceful shutdown
├── config/
│   ├── env.js              # All environment variables, defaults and validation
│   ├── constants.js        # Roles, statuses, OTP settings (single source of truth)
│   ├── db.js  cloudinary.js
├── routes/                 # Route definitions; index.js mounts everything under /api
├── controllers/            # Thin request handlers
├── services/
│   ├── emailService.js     # SMTP sending + one function per email
│   ├── emailTemplates.js   # Shared, HTML-escaped email layout blocks
│   ├── mediaService.js     # Cloudinary upload/delete helpers
│   └── venueMediaService.js# Venue image/video update logic
├── middleware/
│   ├── auth.js             # protect, optionalAuth, authorize(...roles)
│   ├── errorHandler.js     # Central error handling + 404
│   ├── rateLimiters.js     # createRateLimiter factory, api/auth limiters
│   └── upload.js           # createCloudinaryUpload factory
├── models/                 # Mongoose schemas
└── utils/                  # ApiError, asyncHandler, access, otp, pick, parseJson, phone, jwt, ...
```

### Reusable building blocks

| Helper | Purpose |
| --- | --- |
| `asyncHandler(fn)` | Forwards async errors to the error handler — no try/catch in controllers |
| `ApiError` | `throw ApiError.notFound("...")` / `.badRequest` / `.unauthorized` / `.forbidden` |
| `assertOwnerOrAdmin`, `findByIdOr404` | Ownership and "load or 404" checks |
| `pick(obj, keys)` | Whitelists request fields (prevents mass assignment) |
| `issueOtp` / `consumeOtp` | Secure OTP generation and attempt-limited verification |
| `createRateLimiter`, `createCloudinaryUpload` | Factories for limiters and upload middleware |

## API Overview

All routes are under `/api`. Errors are returned as `{ success: false, message }`.

| Area | Endpoints |
| --- | --- |
| Health | `GET /api/health` |
| Auth | `POST /auth/register`, `/auth/verify-email`, `/auth/login`, `/auth/forgot-password`, `/auth/verify-otp`, `/auth/reset-password`; `GET /auth/me` |
| Venues | `GET /venues`, `GET /venues/:id`, `GET /venues/owner/my-venues`, `POST /venues`, `PUT /venues/:id`, `DELETE /venues/:id`, `PATCH /venues/:id/approve`, `PATCH /venues/:id/reject` |
| Menus | `GET /menus/venue/:venueId`, `POST /menus`, `PUT /menus/:id`, `DELETE /menus/:id` |
| Bookings | `POST /bookings`, `GET /bookings/my-bookings`, `/bookings/owner/my-bookings`, `/bookings/all`, `/bookings/venue/:venueId`, `/bookings/venue/:venueId/reserved-dates`; `PATCH /bookings/:id/status`; `DELETE /bookings/:id` |
| Reviews | `GET /reviews/venue/:venueId`, `POST /reviews/venue/:venueId`, `POST /reviews/:id/reply`, `PUT /reviews/:id`, `DELETE /reviews/:id` |
| Contacts | `POST /contacts`, `GET /contacts`, `PATCH /contacts/:id`, `DELETE /contacts/:id` |
| Users | `GET /users`, `/users/stats`, `/users/:id`; `PUT /users/:id`; `POST/DELETE /users/profile-picture`; `PATCH /users/:id/role`, `/users/:id/status`; `DELETE /users/:id` |

## Security Notes

- Only `customer` and `owner` accounts can be self-registered; admins are created via seed or by an existing admin.
- Venue, menu and review writes use field whitelists; `status`, `rating` and `owner` cannot be set from a request body.
- OTP codes are generated with `crypto.randomInt`, expire after 10 minutes and are revoked after 5 wrong attempts.
- Deactivated users are blocked immediately, even with a still-valid token.
- Set `EMAIL_TLS_REJECT_UNAUTHORIZED=false` only if your SMTP server uses a self-signed certificate.

## Deployment

`vercel.json` routes all requests to `server.js`, which also exports the Express app for serverless use.
