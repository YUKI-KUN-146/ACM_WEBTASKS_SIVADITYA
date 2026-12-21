# Ledgerly - Personal Expense / Budget Tracker

A full-stack expense tracker built for the ACM Student Chapter WebSIG recruitment tasks (Tasks 2 and 3).
Log income and expenses, see a running balance, filter by category and month, and switch between light and dark mode.

- **Live site:** _add your Vercel/Netlify URL here_
- **API:** _add your Render/Railway URL here_

## Features

- Register / log in (JWT authentication, bcrypt-hashed passwords)
- **Create, read, update and delete** transactions (amount, category, date, note)
- Transaction history with a **running balance** after every entry
- Category filter, income/expense filter, month filter and text search
- **Monthly summary card**: income, expenses, savings, plus an expense breakdown by category
- Manage your own categories (full CRUD); each new account starts with sensible defaults
- **Light / dark toggle** (remembers your choice)
- Responsive layout for desktop, tablet and mobile
- Form validation on both client and server, toast feedback, and clear error messages

## Tech stack

| Layer    | Technology                                          |
| -------- | --------------------------------------------------- |
| Frontend | React 18 (JSX only, no TypeScript), Vite, plain CSS |
| Backend  | Node.js, Express                                    |
| Database | PostgreSQL (`pg`)                                   |
| Auth     | JSON Web Tokens, bcryptjs                           |

## Project structure

```
expense-tracker/
├── backend/
│   ├── schema.sql              # PostgreSQL schema (users, categories, transactions)
│   ├── .env.example
│   └── src/
│       ├── server.js           # app setup, CORS, routes
│       ├── db.js               # connection pool
│       ├── initDb.js           # runs schema.sql
│       ├── middleware/         # auth (JWT) and error handling
│       └── routes/             # auth, categories, transactions
└── frontend/
    ├── .env.example
    └── src/
        ├── App.jsx, api.js, utils.js, index.css
        └── components/         # Dashboard, SummaryCards, Filters, TransactionForm, ...
```

## Database design

Three tables, linked with foreign keys:

- `users` (id, name, email *unique*, password_hash, created_at)
- `categories` (id, **user_id -> users**, name, type `income|expense`, color), unique per user + name + type
- `transactions` (id, **user_id -> users**, **category_id -> categories**, amount `NUMERIC(12,2) > 0`, txn_date, note)

Deleting a user deletes their data (`ON DELETE CASCADE`). A category that still has transactions cannot be deleted (`ON DELETE RESTRICT`).
Whether a transaction is income or expense comes from its category.

## Local setup

Prerequisites: Node.js 18+, PostgreSQL 14+.

### 1. Database

```bash
createdb expense_tracker          # or create it in pgAdmin
```

### 2. Backend

```bash
cd backend
npm install
cp .env.example .env              # then edit DATABASE_URL and JWT_SECRET
npm run db:init                   # creates the tables from schema.sql
npm run dev                       # API on http://localhost:5000
```

### 3. Frontend

```bash
cd frontend
npm install
cp .env.example .env.local        # VITE_API_URL=http://localhost:5000/api
npm run dev                       # app on http://localhost:5173
```

## API reference

Base URL: `/api`. All routes except `/auth/register`, `/auth/login` and `/health` need the header `Authorization: Bearer <token>`.
Errors return `{ "error": "message", "details": { "field": "message" } }`.

| Method | Endpoint                | Description                                                                   |
| ------ | ----------------------- | ----------------------------------------------------------------------------- |
| GET    | `/health`               | Server and database health check                                              |
| POST   | `/auth/register`        | Create an account (`name`, `email`, `password`) -> `201` + token              |
| POST   | `/auth/login`           | Log in (`email`, `password`) -> token                                         |
| GET    | `/auth/me`              | Current user                                                                  |
| GET    | `/categories`           | List your categories                                                          |
| POST   | `/categories`           | Create (`name`, `type`, `color`) -> `201`                                     |
| PUT    | `/categories/:id`       | Update a category                                                             |
| DELETE | `/categories/:id`       | Delete (`409` if it still has transactions) -> `204`                          |
| GET    | `/transactions`         | List with running balance. Query: `month=YYYY-MM`, `type`, `category_id`, `q` |
| GET    | `/transactions/summary` | Income, expenses, net, balance, expense-by-category. Query: `month`           |
| GET    | `/transactions/:id`     | One transaction                                                               |
| POST   | `/transactions`         | Create (`amount`, `category_id`, `date`, `note`) -> `201`                     |
| PUT    | `/transactions/:id`     | Update a transaction                                                          |
| DELETE | `/transactions/:id`     | Delete -> `204`                                                               |

Status codes used: `200`, `201`, `204`, `400` (validation), `401` (not logged in / bad credentials), `404` (not found), `409` (duplicate or still in use), `500` (unexpected error).

## Deployment

**Database + backend (Render, free tier)**

1. Create a **PostgreSQL** instance on Render and copy its *External Database URL*.
2. Create a **Web Service** from your GitHub repo: root directory `backend`, build command `npm install`, start command `npm start`.
3. Add environment variables: `DATABASE_URL`, `DB_SSL=true`, `JWT_SECRET` (long random string), `CLIENT_URL` (your frontend URL, no trailing slash).
4. Create the tables once from your computer: set `DATABASE_URL` to the Render URL and run `npm run db:init` (or paste `schema.sql` into the Render SQL shell).

**Frontend (Vercel or Netlify)**

1. Import the repo and set the root directory to `frontend`. Framework preset: Vite.
2. Add the environment variable `VITE_API_URL=https://<your-backend>.onrender.com/api`.
3. Deploy, then put the final URL into the backend's `CLIENT_URL` and redeploy the backend.

> Never commit `.env` files. Only the `.env.example` templates belong in the repository.

## Git workflow

Commit in small steps with meaningful messages, for example:
`feat: add transactions REST API`, `feat: build transaction form with validation`, `style: add dark mode`.
