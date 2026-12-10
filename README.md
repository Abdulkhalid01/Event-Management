# EventHub — Event Management & Registration Platform

A full-stack, multi-tenant **Event Management & Registration Platform** built with the MERN stack (**MongoDB, Express.js, React.js, Node.js**). Organizations can register, create events, build custom event landing pages without coding, design dynamic registration forms, configure free ticket categories with atomic capacity limits, publish public event pages, and manage/export participant registrations.

---

## 1. Project Overview

EventHub solves the end-to-end event lifecycle for organizations:
- **Multi-tenant Organization Studio:** Secure signup/login, real-time database-driven dashboard, and strict organization-level ownership isolation.
- **No-Code Landing Page Builder:** Customize headings, highlights, banner & section images, colors, fonts, and add/remove/reorder sections (`About`, `Schedule`, `Speakers`, `Sponsors`, `Venue`, `FAQs`, `Contact`) with instant live preview.
- **Dynamic Registration Form Builder:** Configure custom fields (`Short Text`, `Long Text`, `Email`, `Phone`, `Number`, `Dropdown`, `Radio`, `Checkbox`, `Date`), labels, required rules, and option lists.
- **Free Ticket Categories & Atomic Capacity Protection:** Multiple ticket tiers with registration windows and maximum seat caps enforced via atomic MongoDB conditional updates to prevent overbooking under concurrent requests.
- **Public Event Pages & QR Tickets:** Visitors register without an account, receive a unique `REG-YYYYMMDD-XXXXXX` ID, confirmation email via Nodemailer, and a downloadable QR code ticket.
- **Event Management & CSV Export:** Per-event analytics, Recharts breakdown, participant search, ticket/date filtering, pagination, and one-click CSV export.
- **Platform Admin Portal (Bonus):** Role-isolated admin login to inspect platform metrics, activate/deactivate organizations, and take down or restore events.

---

## 2. Technology Stack

### Frontend (`client/`)
- **React 18** + **Vite**
- **React Router DOM** (`react-router-dom`)
- **Tailwind CSS**
- **Axios**
- **React Hook Form** + **Zod** (`@hookform/resolvers`)
- **Lucide React** (icons)
- **React Hot Toast** (notifications)
- **Day.js** (date formatting)
- **Recharts** (ticket capacity vs registration charts)
- **QRCode** (`qrcode`) (downloadable QR ticket generation)

### Backend (`server/`)
- **Node.js** + **Express.js**
- **MongoDB** + **Mongoose**
- **JWT (`jsonwebtoken`)** + **bcryptjs**
- **Multer** (image uploads with MIME/extension & 5MB size limits)
- **Nodemailer** (confirmation emails)
- **Zod** (server-side schema validation)
- **Helmet**, **CORS**, **express-rate-limit**, **cookie-parser**

---

## 3. Reasons for Technology Choices

- **React + Vite + Tailwind CSS:** Fast local HMR, clean component composition, responsive utility-first SaaS styling, and optimized production bundles.
- **React Hook Form + Zod:** Declarative client-side validation shared cleanly in spirit with server-side Zod validators, keeping bundle size small and form UX responsive.
- **MongoDB + Mongoose:** Document flexibility fits dynamic landing page sections (`landingPageConfig.sections`) and custom registration schemas (`registrationFormSchema`) naturally while maintaining strict references (`organizationId`, `eventId`) and compound indexes.
- **Atomic Conditional `findOneAndUpdate`:** Prevents race-condition overbooking when multiple visitors register simultaneously for the final seat, without requiring a multi-node replica set for transactions.
- **JWT + HttpOnly Cookies + Bearer Support:** Works securely across same-origin local dev and cross-origin production deployments (Vercel + Render).

---

## 4. Project Folder Structure

```text
event-management-platform/
├── client/
│   ├── src/
│   │   ├── components/         # ConfirmDialog, DynamicFieldInput, EmptyState, LandingPageRenderer, LoadingState, StatusBadge
│   │   ├── context/            # AuthContext
│   │   ├── layouts/            # DashboardLayout (sidebar + responsive drawer)
│   │   ├── pages/
│   │   │   ├── admin/          # AdminLoginPage, AdminDashboardPage
│   │   │   ├── auth/           # LoginPage, SignupPage
│   │   │   ├── dashboard/      # DashboardPage, ProfilePage
│   │   │   ├── events/         # EventListPage, EventFormPage, EventManagePage, LandingPageBuilderPage, FormBuilderPage, TicketManagerPage
│   │   │   ├── public/         # PublicEventPage, RegistrationConfirmationPage
│   │   │   └── LandingHomePage.jsx
│   │   ├── routes/             # ProtectedRoute
│   │   ├── services/           # api.js, authService.js, eventService.js, publicService.js, adminService.js
│   │   ├── utils/              # formatters.js, media.js
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── vercel.json
│   └── package.json
├── server/
│   ├── src/
│   │   ├── config/             # env.js, db.js
│   │   ├── controllers/        # authController, eventController, publicController, registrationController, adminController
│   │   ├── middleware/         # auth.js, errorHandler.js, rateLimiter.js, upload.js, validate.js
│   │   ├── models/             # Organization.js, Event.js, Registration.js, Admin.js
│   │   ├── routes/             # authRoutes, organizationRoutes, dashboardRoutes, eventRoutes, publicRoutes, adminRoutes
│   │   ├── services/           # authService, eventService, registrationService, emailService, adminService
│   │   ├── utils/              # ApiError.js, apiResponse.js, asyncHandler.js, defaultTemplates.js, identifiers.js, seedAdmin.js
│   │   ├── validators/         # authValidators.js, eventValidators.js
│   │   ├── app.js
│   │   └── server.js
│   ├── tests/
│   │   └── api.test.js
│   ├── uploads/
│   └── package.json
├── .env.example
├── .gitignore
├── render.yaml
└── README.md
```

---

## 5. Installation Instructions

1. **Clone the repository** and navigate into the project root:
   ```bash
   git clone <repository-url>
   cd event-management-platform
   ```

2. **Install backend dependencies:**
   ```bash
   cd server
   npm install
   ```

3. **Install frontend dependencies:**
   ```bash
   cd ../client
   npm install
   ```

---

## 6. Local Development Instructions

1. Ensure **MongoDB** is running locally (`mongodb://127.0.0.1:27017`) or provide a **MongoDB Atlas** connection string.
2. Copy `.env.example` values into `server/.env` and `client/.env`:
   - `server/.env`: set `MONGODB_URI`, `JWT_SECRET`, `ADMIN_JWT_SECRET`, `CLIENT_URL=http://localhost:5173`.
   - `client/.env`: set `VITE_API_BASE_URL=http://localhost:5000/api` (or leave unset in dev to use Vite's `/api` proxy).
3. Start the backend server:
   ```bash
   cd server
   npm run dev
   ```
   *(On startup, the backend connects to MongoDB and ensures the default Admin account exists if not already seeded.)*
4. Start the frontend dev server (in a separate terminal):
   ```bash
   cd client
   npm run dev
   ```
5. Open `http://localhost:5173` in your browser.
6. Run backend automated tests:
   ```bash
   cd server
   npm test
   ```

---

## 7. Environment Variables

See [`.env.example`](.env.example) for the full template.

### Server (`server/.env`)
| Variable | Description |
| --- | --- |
| `PORT` | Backend HTTP port (default `5000`) |
| `NODE_ENV` | `development` or `production` |
| `MONGODB_URI` | MongoDB connection string |
| `JWT_SECRET` | Secret key for signing Organization JWTs |
| `JWT_EXPIRES_IN` | Organization token TTL (e.g., `7d`) |
| `ADMIN_JWT_SECRET` | Separate secret key for Admin JWTs |
| `CLIENT_URL` | Allowed CORS frontend origin(s), comma-separated |
| `SERVER_URL` | Backend base URL |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM` | Optional SMTP credentials for Nodemailer (falls back to JSON preview transport in local dev when omitted) |
| `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | Cloudinary credentials for uploading and managing event banners, event photos, and organization logos |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `ADMIN_NAME` | Seed credentials for the platform admin |

### Client (`client/.env`)
| Variable | Description |
| --- | --- |
| `VITE_API_BASE_URL` | Deployed backend API URL ending in `/api` (e.g., `https://your-api.onrender.com/api`) |

---

## 8. Database Schema & Relationships

### Collections
1. **Organizations (`organizations`)**
   - Stores `name`, `email` (unique), `phone`, `passwordHash` (`select: false`), `logoUrl`, `description`, `isActive`, timestamps.
2. **Events (`events`)**
   - References `organizationId` -> `Organization._id` (indexed).
   - Stores basic info, media (`bannerUrl`, `logoUrl`), `status` (`Draft`, `Published`, `Unpublished`, `Cancelled`), `registrationsOpen`, unique `slug` (indexed), `maxRegistrations`, `totalRegistrations`.
   - Embeds `landingPageConfig` (heading, description, highlights, theme colors/font, ordered `sections` array), `registrationFormSchema` (ordered custom field definitions), and `ticketCategories` (`name`, `description`, `quantity`, `soldCount`, `startDate`, `endDate`).
3. **Registrations (`registrations`)**
   - References `eventId` -> `Event._id` and `organizationId` -> `Organization._id`.
   - Stores unique `registrationId` (`REG-YYYYMMDD-XXXXXX`), searchable `participantName`, `participantEmail`, `participantPhone`, `ticketCategoryId`, `ticketCategoryName`, dynamic `answers` array (`{ fieldId, label, type, value }`), `status`, and `registeredAt`.
   - Indexed on `{ eventId: 1, registeredAt: -1 }`, `{ organizationId: 1, registeredAt: -1 }`, and `{ eventId: 1, ticketCategoryId: 1 }`.
4. **Admins (`admins`)**
   - Completely separate collection for platform administrators (`role: 'admin'`), signed with a distinct `ADMIN_JWT_SECRET`.

### Security & Architectural Decisions
- **Ownership Enforcement:** Every protected event & participant query scopes by `{ _id: eventId, organizationId: req.organizationId }`, where `req.organizationId` is derived strictly from the verified JWT—never from request bodies.
- **Overbooking Prevention:** Public registration executes an atomic `Event.findOneAndUpdate` using `$expr` to verify `totalRegistrations < maxRegistrations` and the selected ticket's `soldCount < quantity` and date window inside MongoDB's single-document write lock before incrementing counters. If `Registration.create` subsequently fails, a compensating decrement rolls the seat back.

---

## 9. API Documentation

### Authentication & Organization
- `POST /api/auth/register` — Register organization (multipart with optional `logo`)
- `POST /api/auth/login` — Organization login
- `POST /api/auth/logout` — Clear auth cookie
- `GET /api/auth/me` — Get current authenticated organization
- `GET /api/organization/profile` — Get profile
- `PUT /api/organization/profile` — Update profile & logo
- `GET /api/dashboard/stats` — Organization dashboard metrics & recent registrations

### Events, Builders & Tickets (Authenticated & Owner-Scoped)
- `POST /api/events` — Create event (multipart `banner`, `logo`)
- `GET /api/events` — List organization's events (`?status=&search=`)
- `GET /api/events/:id` — Get single owned event
- `PUT /api/events/:id` — Update event details/media
- `DELETE /api/events/:id` — Delete event and its registrations
- `POST /api/events/upload` — Upload custom landing page image asset
- `PUT /api/events/:id/landing-page` — Save landing page configuration
- `PUT /api/events/:id/registration-form` — Save dynamic registration form schema
- `PUT /api/events/:id/tickets` — Save max limit & free ticket categories
- `POST /api/events/:id/publish` | `/unpublish` | `/cancel` | `/close-registrations` | `/reopen-registrations`
- `GET /api/events/:id/stats` — Event capacity & ticket category breakdown

### Participants (Authenticated & Owner-Scoped)
- `GET /api/events/:id/registrations` — Paginated, searchable, filterable participant list
- `GET /api/events/:id/registrations/:registrationId` — Full participant details & custom answers
- `GET /api/events/:id/registrations/export` — Export filtered registrations as CSV

### Public (No Authentication Required)
- `GET /api/public/events/:slug` — Fetch published event details, landing page, tickets, and form
- `POST /api/public/events/:slug/register` — Validate dynamic answers & atomically register participant

### Admin (Bonus, Separate Admin JWT)
- `POST /api/admin/login` | `POST /api/admin/logout` | `GET /api/admin/me`
- `GET /api/admin/overview` | `GET /api/admin/organizations` | `PATCH /api/admin/organizations/:id/status`
- `GET /api/admin/events` | `POST /api/admin/events/:id/takedown` | `POST /api/admin/events/:id/restore`

---

## 10. Test Credentials

- **Organization Signup:** Register directly via `/signup` (or create any organization account).
- **Admin Login (`/admin/login`):** Seeded from `ADMIN_EMAIL` / `ADMIN_PASSWORD` in `server/.env` (default dev fallback configured in `server/src/config/env.js`: `admin@eventhub.local` / `Admin@123456` — **change in production**).

---

## 11. Completed & Remaining Items

### Completed Features
- Organization authentication, JWT + bcrypt, ownership isolation, and profile management
- Real database-driven Organization Dashboard
- Event Creation & Editing with image uploads and previews
- Full No-Code Landing Page Builder (7 section types, add/remove/reorder Up & Down, custom images, colors, fonts, live preview)
- Dynamic Registration Form Builder (all 9 field types, Up & Down reorder, options, required flags, client + server validation)
- Free Ticket Categories with date windows, max limits, and atomic overbooking prevention
- Event Publishing lifecycle (`Draft`, `Published`, `Unpublished`, `Cancelled`) & public `/event/:slug` URLs
- Public Participant Registration, unique `REG-...` ID, Confirmation Page, QR Code Ticket download, and Nodemailer confirmation email
- Per-event Management Dashboard with Recharts breakdown, search, filters, pagination, participant details modal, and CSV export
- Bonus Admin Panel with separate admin auth, organization activation/deactivation, and event takedown/restore

### Known Limitations & Assumptions
- **File Storage (Cloudinary):** Event banners, event photos, landing page assets, and organization logos are streamed directly from memory to **Cloudinary** (storing `imageUrl` and `publicId` in MongoDB) without relying on ephemeral container disk storage. See [CLOUDINARY_SETUP.md](CLOUDINARY_SETUP.md) for setup and deployment instructions.
- **Email Delivery:** Without real SMTP credentials in `server/.env`, Nodemailer uses `jsonTransport` in development so registrations succeed without external SMTP errors.
- **Deployment Status:** Vercel (`client/vercel.json`) and Render (`render.yaml`) configurations are included and ready; live cloud deployment to Vercel/Render/MongoDB Atlas is not claimed until you connect your accounts and deploy.
