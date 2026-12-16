# Notion Operations Management Dashboard

A standalone internal business operations platform built with **React, TypeScript, Vite, Tailwind CSS, TanStack Query, Node.js, Express, and `@notionhq/client`**, using your existing Notion workspace as the primary source of truth.

## Architecture

- **Frontend (`src/`)**: React 19 + TypeScript + Vite + Tailwind CSS + React Hook Form + Zod + Recharts + TanStack Query + Axios.
- **Backend (`server/`)**: Node.js + Express 5 + TypeScript + `@notionhq/client` (Notion API `2025-09-03`) + Zod validation + role-based authorization middleware.
- **Notion Databases Connected**:
  - **Clients** (`09f62b7c-fd4b-832c-90c2-01d887f2f420`)
  - **Projects** (`c0062b7c-fd4b-8270-8418-81728c8f52d0`)
  - **Tasks Manager** (`1f662b7c-fd4b-8213-b833-01130de59fe8`)
  - **Operations Updates** (`43862b7c-fd4b-81e5-bca7-ecedd129ce8e`)
  - **Incomes / Billing** (`a5362b7c-fd4b-826f-82fa-81ea132411b0`)

## Installation

1. Install frontend dependencies:
   ```bash
   npm install
   ```
2. Install backend dependencies:
   ```bash
   npm --prefix server install
   ```

## Environment Configuration

1. Copy `.env.example` to `.env` in the root directory:
   ```env
   VITE_API_BASE_URL=http://localhost:5000/api
   ```
2. Copy `server/.env.example` to `server/.env` and set your Notion integration secret:
   ```env
   NOTION_API_KEY=ntn_...
   NOTION_CLIENTS_DATABASE_ID=09f62b7c-fd4b-832c-90c2-01d887f2f420
   NOTION_PROJECTS_DATABASE_ID=c0062b7c-fd4b-8270-8418-81728c8f52d0
   NOTION_OPERATIONS_DATABASE_ID=43862b7c-fd4b-81e5-bca7-ecedd129ce8e
   NOTION_BILLING_DATABASE_ID=a5362b7c-fd4b-826f-82fa-81ea132411b0
   PORT=5000
   ```
   > Make sure all Notion databases (including `Clients` and `Tasks Manager`) are shared with your Notion integration via `••• -> Connections`.

## Development Startup

Run the Express backend and Vite frontend in separate terminals:

```bash
# Terminal 1: Start Express API
npm --prefix server run dev

# Terminal 2: Start Vite React app
npm run dev
```

To inspect live Notion schemas from the CLI:
```bash
npm --prefix server run inspect
```

## Production Build

```bash
# Build backend
npm --prefix server run build
npm --prefix server run start

# Build frontend
npm run build
npm run preview
```
