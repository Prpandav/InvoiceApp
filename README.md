# InvoiceApp
# InvoiceApp Monorepo

> An offline-first, GST-compliant invoicing and billing system designed for high reliability, fast local operations, and seamless cloud synchronization.
> **An enterprise-grade, offline-first Point-of-Sale (POS), Khata ledger, and GST compliance suite engineered for Indian retail counters, supermarkets, and wholesale businesses.**

---

## Overview
## 🌟 Executive Summary

**InvoiceApp** provides a low-latency invoicing workflow optimized for small-to-medium retail and wholesale businesses.
**InvoiceApp** solves the friction of daily Indian retail billing and credit recovery. It provides a sub-5-second checkout workflow on desktop counters while extending a companion Android mobile app for remote warehouses and field sales with **100% offline capability**.

It features an offline-first mobile client paired with an **Express / Prisma / PostgreSQL** backend that handles:
All systems synchronize bi-directionally with a centralized PostgreSQL cloud backend, preserving financial precision down to the single paisa and eliminating IEEE-754 floating-point rounding errors.

* Delta batch synchronization
* Multi-business tenancy
* GST-compliant tax calculations
* Integer-paise financial precision
* GSTR-1 export reporting
* Offline inventory and party management

---

## Tech Stack
## 🏗️ Monorepo Architecture & Workspaces

| Layer              | Technologies                                         |
| ------------------ | ---------------------------------------------------- |
| **Backend**        | Node.js, Express, TypeScript, Prisma ORM, PostgreSQL |
| **Mobile Client**  | React Native, Expo, TypeScript, SQLite               |
| **Authentication** | JWT                                                  |
| **Security**       | Express Rate Limit, Bearer Authentication            |
| **Financial Math** | Integer-paise precision engine                       |
| **Reporting**      | GSTR-1 CSV Export                                    |
The repository is structured as a high-efficiency npm workspaces monorepo:

---

## Key Features

### Offline-First Synchronization

Create and manage invoices, inventory, and parties even without an internet connection.

When connectivity is restored, changes are automatically synchronized through the delta batch synchronization engine:

```text
POST /api/v1/sync/push
GET  /api/v1/sync/pull
InvoiceApp/
├── apps/
│   ├── web/                     # Next.js 15 (App Router), Tailwind CSS v4, Lucide React
│   │                            # Web POS Terminal, Khata Ledger, Z-Reports, Expenses & Dual Printing
│   │
│   ├── mobile/                  # React Native (0.73), Expo SDK 50, NativeWind, SQLite
│   │                            # 100% Offline-First POS & Delta Sync Companion App
│   │
│   └── server/                  # Node.js, Express, TypeScript, Prisma ORM 5.9, PostgreSQL
│                                # JWT Auth, Delta Batch Sync Engine, GSTR-1 CSV Exports
│
├── packages/
│   └── shared/                  # Core TypeScript domain models, Integer-Paise math engine,
│                                # GST tax calculators (CGST/SGST/IGST), and formatting helpers
│
├── package.json                 # Root monorepo workspace configuration & orchestration scripts
├── context.md                   # Persistent AI context & architectural invariant specifications
└── README.md                    # Project documentation (this file)
```

The synchronization system is designed to minimize network traffic by transferring only changes since the client's last synchronization point.
---

### Paise-Level Financial Math
## 🔄 Bi-Directional Synchronization Architecture

All monetary values are calculated and stored as **integer Paise** rather than floating-point numbers.

For example:

```text
₹1,250.50 → 125050 Paise
       ┌────────────────────────┐              ┌────────────────────────┐
       │   Android Mobile App   │              │   Web POS Dashboard    │
       │  (React Native / Expo) │              │    (Next.js 15 App)    │
       └───────────┬────────────┘              └───────────┬────────────┘
                   │                                       │
     (100% Offline Local Writes)              (Real-Time Browser Client)
                   │                                       │
       ┌───────────▼────────────┐                          │
       │   Local SQLite DB      │                          │
       │  (PRAGMA WAL + FK ON)  │                          │
       └───────────┬────────────┘                          │
                   │                                       │
        HTTP Delta Batch Sync                              │
        POST /sync/push (Changes)                          │
        GET  /sync/pull (Since TS)                         │
                   │                                       │
                   └───────────────────┬───────────────────┘
                                       │
                        ┌──────────────▼──────────────┐
                        │   Node.js Express Cloud     │
                        │    (Prisma ORM 5.9.0)       │
                        └──────────────┬──────────────┘
                                       │
                        ┌──────────────▼──────────────┐
                        │     PostgreSQL Database     │
                        │   (Central Source of Truth) │
                        └─────────────────────────────┘
```

This prevents floating-point rounding discrepancies during invoice and tax calculations.
---

### GST & Tax Compliance
## ⚡ Feature Matrix Across Workspaces

The application supports automated GST calculations based on applicable state codes:
| Capability | Web POS (`apps/web`) | Mobile App (`apps/mobile`) | Cloud Server (`apps/server`) |
|---|:---:|:---:|:---:|
| **Sub-5s Counter POS Billing** | ✅ | ✅ | — |
| **100% Offline Operation (SQLite)** | Browser Cache | ✅ Full Native | — |
| **Customer Attribution (Mandatory)** | ✅ | ✅ | ✅ |
| **In-Place Udhar Installment Settlement** | ✅ | ✅ | ✅ |
| **WhatsApp Debt Reminders (1-Click)** | ✅ | ✅ | — |
| **58mm / 80mm ESC/POS Thermal Print** | ✅ Native Web Print | ✅ Plaintext Monospace | — |
| **Rule-46 Compliant A4 Tax Invoices** | ✅ Full Tax Layout | ✅ Expo PDF Render | — |
| **Serial No / IMEI & Warranty Tracking** | ✅ | ✅ | ✅ |
| **Bill Voiding & Automatic Restock** | ✅ | ✅ | ✅ |
| **Shop Petty Cash Expense Tracker** | ✅ Dedicated `/expenses` | ✅ Expense Modal | ✅ |
| **Day-End Cash Reconciliation (Z-Report)** | ✅ Live Drawer Modal | ✅ Summary Modal | — |
| **Monthly GSTR-1 CSV Export** | ✅ Reports Screen | — | ✅ B2B / B2CS Engine |
| **Integer-Paise Financial Math** | ✅ (`@invoice/shared`) | ✅ (`@invoice/shared`) | ✅ (`@invoice/shared`) |

* CGST
* SGST
* IGST
* GST rate calculations
* HSN/SAC classification
* GSTR-1 reporting

Monthly GSTR-1 data can be exported in CSV format for downstream filing workflows.

### Master Data Management

InvoiceApp provides lifecycle management for:

* Products
* HSN/SAC codes
* Customers
* Vendors
* Price lists
* Inventory
* Warranty claims

### API Security & Resilience

The backend includes:

* JWT-based authentication
* Bearer token authorization
* Route-level rate limiting
* 50 MB payload threshold for large offline synchronization batches
* Centralized error handling
* Environment-based configuration

---

## Project Structure
## 💎 Core Engineering Principles

```text
InvoiceApp/
│
├── server/                              # Express backend & Prisma
│   ├── prisma/
│   │   └── schema.prisma                # Database schema
│   │
│   ├── src/
│   │   ├── config/                      # Database & environment config
│   │   ├── controllers/                 # API controllers
│   │   │   ├── auth.controller.ts
│   │   │   ├── business.controller.ts
│   │   │   ├── sync.controller.ts
│   │   │   └── reports.controller.ts
│   │   │
│   │   ├── middleware/                  # Express middleware
│   │   │   ├── auth.middleware.ts
│   │   │   ├── error.middleware.ts
│   │   │   └── rate-limit.middleware.ts
│   │   │
│   │   ├── routes/                      # Versioned API routes
│   │   │   ├── auth.routes.ts
│   │   │   ├── business.routes.ts
│   │   │   ├── sync.routes.ts
│   │   │   └── reports.routes.ts
│   │   │
│   │   ├── services/                    # Core business logic
│   │   │   ├── sync.service.ts
│   │   │   └── gstr1.service.ts
│   │   │
│   │   ├── types/                       # Shared TypeScript types
│   │   └── utils/                       # Utilities & helpers
│   │       ├── logger.ts
│   │       └── paise.ts
│   │
│   ├── server.ts                        # Server entry point
│   ├── package.json
│   └── .env                             # Local environment variables
│
├── mobile/                              # React Native / Expo app
│   ├── src/
│   │   ├── api/                         # API client
│   │   ├── components/                  # Reusable UI components
│   │   ├── screens/                     # Application screens
│   │   │   ├── Billing/
│   │   │   ├── Inventory/
│   │   │   └── Ledger/
│   │   │
│   │   └── storage/                     # SQLite & sync manager
│   │
│   ├── App.tsx
│   └── package.json
│
└── README.md
```
### 1. Integer-Paise Precision Everywhere
Monetary amounts are **never stored as floating-point decimals** in SQLite or PostgreSQL.
- 1 Rupee = 100 Paise (e.g. ₹1,250.50 is stored strictly as `125050` paise).
- Prevents floating-point compounding errors (`0.1 + 0.2 !== 0.3`) across tax calculations, item discounts, and multi-part installment reconciliations.

---
### 2. In-Place Udhar Settlement (Zero Ghost Bills)
When a customer pays off credit or an Udhar balance on a bill:
- The payment installment is appended to the original bill's `settlements` array.
- The invoice `paidAmount` increments in place, and `status` transitions (`PARTIAL` $\rightarrow$ `PAID`).
- **No duplicate `PAY-XXXXXX` transactions are injected into the sales ledger.**

# Getting Started
### 3. Rule-46 GST Compliance & State Code Splitting
- **Intra-State Sales** (`Party State == Business State`): Automatically splits GST into CGST (50%) and SGST (50%). Single-paisa rounding discrepancies are prevented by computing `sgstPaise = totalTaxPaise - cgstPaise`.
- **Inter-State Sales** (`Party State != Business State`): Allocates 100% of the tax to IGST.
- Default Indian State Code: `24` (Gujarat).

## Prerequisites
### 4. Dual Printing Engine
- **58mm / 80mm Thermal Receipt**: Compact monospace layout optimized for thermal roll printers, displaying item lines, tax rates, total, advance paid, balance due, and store notes.
- **Rule-46 A4 Tax Invoice**: Full-page layout featuring supplier & buyer GSTIN, state codes, itemized HSN/SAC summary table, bank payment details, and authorized signature section.

Make sure the following are installed before running the application:

* [Node.js](https://nodejs.org/) **v18+**
* PostgreSQL
* Expo Go, Android Emulator, or iOS Simulator
* npm

---

# Backend Setup
## 🚀 Quickstart & Monorepo Commands

## 1. Navigate to the Server
### Prerequisites
- **Node.js**: `v18+` or `v20+`
- **PostgreSQL**: Local or cloud connection string
- **Expo Go / Android Studio**: For mobile development

### 1. Root Installation
From the root directory:
```bash
cd server
```

## 2. Install Dependencies

```bash
npm install
```

## 3. Configure Environment Variables

Create a `.env` file in the `server` directory:

### 2. Environment Configuration
Configure `apps/server/.env`:
```env
PORT=5000
NODE_ENV=development

DATABASE_URL="postgresql://username:password@localhost:5432/invoiceapp?schema=public"

JWT_SECRET="your_secure_jwt_secret_key"

DATABASE_URL="postgresql://user:password@localhost:5432/invoice_db?schema=public"
JWT_SECRET="your_secure_secret_key"
CORS_ORIGIN="*"
```

> **Security:** Never commit your `.env` file or production JWT secret to source control.
Configure `apps/web/.env`:
```env
NEXT_PUBLIC_API_URL="http://localhost:5000/api/v1"
```

## 4. Configure the Database

Apply the Prisma database schema:

### 3. Database Initialization
```bash
cd apps/server
npx prisma db push
npx prisma generate
```

For environments where migration history is required, use Prisma migrations instead:
### 4. Running Workspaces
Run services individually from the monorepo root:

```bash
npx prisma migrate dev
```
| Command | Workspace | Description |
|---|---|---|
| `npm run dev:web` | `apps/web` | Starts Next.js 15 dev server on `http://localhost:3000` |
| `npm run dev:server` | `apps/server` | Starts Express API on `http://localhost:5000` |
| `npm run dev:mobile` | `apps/mobile` | Starts Expo Metro bundler for Android |
| `npm run build:web` | `apps/web` | Runs Next.js production build with static route prerendering |
| `npm run build:server` | `apps/server` | Compiles Express TypeScript to `dist/` |
| `npm run typecheck:mobile` | `apps/mobile` | Verifies TypeScript types in mobile app |
| `npm run typecheck:shared` | `packages/shared` | Verifies TypeScript types in shared core |

## 5. Start the Backend

```bash
npm run dev
```

The development server will be available at:

```text
http://localhost:5000
```

Health check:

```http
GET /health
```

---

# Mobile Setup
## 🚢 Deployment Guide

## 1. Navigate to the Mobile Application
- **Web Dashboard (`apps/web`)**: Ready for deployment on **Vercel** with Root Directory set to `apps/web` and Framework set to Next.js.
- **Backend API (`apps/server`)**: Containerizable Express server ready for **Render**, **Railway**, or **Docker** (`node dist/server.js`).
- **Mobile App (`apps/mobile`)**: Standalone Android APK builds via Expo Application Services:
  ```bash
  cd apps/mobile
  npx eas-cli build --platform android --profile preview
  ```

```bash
cd mobile
```

## 2. Install Dependencies

```bash
npm install
```

## 3. Configure the API Base URL

Update:

```text
mobile/src/api/client.ts
```

Set the backend URL to your development machine's local network IP:

```typescript
export const BASE_URL =
  'http://<YOUR_LOCAL_IP>:5000/api/v1';
```

### Example

```typescript
export const BASE_URL =
  'http://192.168.1.100:5000/api/v1';
```

> **Note:** When running the application on a physical mobile device, `localhost` refers to the phone itself. Use the local IP address of the computer running the backend.

## 4. Start Expo

```bash
npx expo start -c
```

Then open the application using:

* Expo Go
* Android Emulator
* iOS Simulator

---

# API Documentation

All application APIs are mounted under:

```text
/api/v1
```

## Authentication

| Method | Endpoint                | Description                         |
| ------ | ----------------------- | ----------------------------------- |
| `POST` | `/api/v1/auth/register` | Register a new user account         |
| `POST` | `/api/v1/auth/login`    | Authenticate user and receive JWT   |
| `GET`  | `/api/v1/auth/me`       | Retrieve authenticated user profile |

### Register

```http
POST /api/v1/auth/register
```

Creates a new user account.

### Login

```http
POST /api/v1/auth/login
```

Authenticates the user and returns a JWT access token.

### Current User

```http
GET /api/v1/auth/me
Authorization: Bearer <JWT_TOKEN>
```

Returns the authenticated user's profile.

---

# Business Management

| Method | Endpoint                 | Description                       |
| ------ | ------------------------ | --------------------------------- |
| `POST` | `/api/v1/business/setup` | Create or update business profile |

The business profile contains information required for invoicing and GST calculations.

---

# Synchronization

| Method | Endpoint            | Description                              |
| ------ | ------------------- | ---------------------------------------- |
| `POST` | `/api/v1/sync/push` | Push offline changes to the server       |
| `GET`  | `/api/v1/sync/pull` | Pull changes since a specified timestamp |

### Push Changes

```http
POST /api/v1/sync/push
```

Used by the mobile application to upload locally-created or modified records, including:

* Parties
* Products
* Transactions
* Inventory changes

### Pull Changes

```http
GET /api/v1/sync/pull
```

Retrieves server-side changes that occurred after the client's last synchronization timestamp.

---

# Reports

| Method | Endpoint                            | Description                  |
| ------ | ----------------------------------- | ---------------------------- |
| `GET`  | `/api/v1/reports/gstr1/:businessId` | Export monthly GSTR-1 report |

### GSTR-1 Export

```http
GET /api/v1/reports/gstr1/:businessId
```

Returns the business's GSTR-1 reporting data in CSV format.

---

# Financial Precision

InvoiceApp uses integer Paise throughout its financial calculation layer.

Instead of:

```text
₹100.25
```

the application internally represents the amount as:

```text
10025 Paise
```

This approach avoids JavaScript floating-point issues such as:

```text
0.1 + 0.2 !== 0.3
```

and provides deterministic calculations for:

* Invoice totals
* Discounts
* GST
* CGST
* SGST
* IGST
* Line-item calculations
* Tax summaries

---

# GST Calculation

GST is determined based on the applicable tax rate and the location of the supplier and customer.

The system supports:

```text
CGST + SGST
```

for applicable intra-state transactions, and:

```text
IGST
```

for applicable inter-state transactions.

All calculations are performed using integer Paise precision.

---

# Offline-First Architecture

The mobile application follows an offline-first architecture:

```text
┌──────────────────────┐
│   React Native App   │
│                      │
│  Billing / Inventory │
│  Parties / Ledger    │
└──────────┬───────────┘
           │
           ▼
┌──────────────────────┐
│     Local SQLite     │
│                      │
│ Offline Transactions │
│ Local Master Data    │
│ Sync Metadata        │
└──────────┬───────────┘
           │
           │ Connectivity Restored
           ▼
┌──────────────────────┐
│    Sync Manager      │
│                      │
│ Push Local Changes   │
│ Pull Server Changes  │
└──────────┬───────────┘
           │
           ▼
┌──────────────────────┐
│   Express API        │
│     /api/v1/sync     │
└──────────┬───────────┘
           │
           ▼
┌──────────────────────┐
│ Prisma + PostgreSQL  │
│                      │
│ Centralized Data     │
└──────────────────────┘
```

This architecture allows core billing operations to continue even when network connectivity is unavailable.

---

# Security

InvoiceApp uses several layers of API protection:

### Authentication

JWT Bearer tokens are used for authenticated API requests.

```http
Authorization: Bearer <JWT_TOKEN>
```

### Rate Limiting

API routes are protected using Express rate limiting to reduce abuse and excessive request traffic.

### Payload Limits

Large synchronization payloads are supported up to the configured **50 MB** request threshold.

### Environment Configuration

Sensitive configuration values such as:

* Database credentials
* JWT secrets
* CORS configuration

are supplied through environment variables rather than hard-coded in application source code.

---

# Development Commands

## Backend

```bash
cd server

# Install dependencies
npm install

# Update Prisma schema
npx prisma db push

# Run development server
npm run dev
```

## Mobile

```bash
cd mobile

# Install dependencies
npm install

# Start Expo
npx expo start -c
```

---

# License

## 📄 License
This project is licensed under the **MIT License**.
