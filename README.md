# Smart Finance Manager

A full-stack personal finance tracker built with **Flask** and **React** to log income and expenses, visualize spending trends, and export financial reports.

**Live Frontend:** https://smart-financemanager.netlify.app

---

## Key Features

- **Authentication & Account Security**
  - Stateless **JWT authentication** stored in HTTP-only cookies with short-lived access tokens (15 min) and refresh token rotation (7 days) via an Axios 401 auto-refresh interceptor.
  - Password hashing (`pbkdf2:sha256` via Werkzeug) and **email verification** + **forgot/reset password** flows powered by the **Brevo HTTP API**.
  - Password-confirmed **permanent account deletion** that removes user data, transactions, and uploaded profile images.
- **Interactive Dashboard & Analytics**
  - Real-time KPI summary cards (**Net Balance**, **Total Income**, **Total Expense**, **Savings Rate %**) with Indian Rupee (`₹`) formatting.
  - **Chart.js** visualizations: Expense Breakdown (Doughnut), Income vs. Expense (Bar), and Daily Spending Trend (Area/Line).
  - Paginated transaction table with category search, date-range filters, and quick date presets (**This Month**, **Last 30 Days**, **This Year**).
  - Inline Add/Edit transaction modal, delete confirmation modal, loading skeletons, and toast notifications.
- **Reports & Profile**
  - One-click **PDF** (`xhtml2pdf`) and **CSV** transaction exports.
  - Profile management with client-side circular image cropping (`react-easy-crop`) and server-side thumbnail resizing (`Pillow`).
  - Persistent **Light / Dark mode** toggle.

---

## Project Structure

```text
SmartFinanceManager/
├── backend/
│   ├── app.py                  # Flask app factory, CORS, DB & error handlers
│   ├── extensions.py           # SQLAlchemy & Marshmallow instances
│   ├── models.py               # User & Transaction models
│   ├── schemas.py              # Marshmallow validation schemas
│   ├── routes/
│   │   ├── auth.py             # Register, login, refresh, logout, verify, reset
│   │   ├── main.py             # Health check & profile (GET, POST, DELETE)
│   │   └── transactions.py     # Dashboard, CRUD, PDF & CSV exports
│   ├── utils/email.py          # Brevo transactional email helper
│   ├── migrations/             # Flask-Migrate / Alembic migrations
│   ├── templates/              # PDF report HTML template
│   ├── tests/                  # Backend integration tests (unittest)
│   └── requirements.txt
└── frontend/
    ├── src/
    │   ├── App.jsx             # Code-split routes (React.lazy + Suspense)
    │   ├── main.jsx            # QueryClient, ToastProvider & Axios interceptor
    │   ├── config.js           # Environment API URL configuration
    │   ├── utils/              # Currency formatter & Toast context
    │   └── components/         # Dashboard, Charts, Modals, Auth & Profile UI
    ├── netlify.toml            # Netlify SPA redirect & build config
    └── package.json
```

---

## Tech Stack

- **Backend:** Python, Flask (Blueprints), SQLAlchemy, Flask-Migrate (Alembic), Marshmallow, PyJWT, Werkzeug, `xhtml2pdf`, Pillow, `psycopg` v3 (PostgreSQL) / SQLite
- **Frontend:** React 19, Vite, React Router v7, TanStack React Query, Axios, Chart.js (`react-chartjs-2`), Bootstrap 5 (`react-bootstrap`), `lucide-react`, `react-easy-crop`
- **Hosting:** Render (Backend), Aiven (PostgreSQL), Netlify (Frontend)

---

## Getting Started Locally

### Prerequisites
- Python 3.11+
- Node.js 18+ & npm

### 1. Backend Setup

```bash
cd SmartFinanceManager/backend
python -m venv venv

# Windows (PowerShell)
.\venv\Scripts\Activate.ps1
# Windows (Git Bash)
source venv/Scripts/activate
# macOS / Linux
source venv/bin/activate

pip install -r requirements.txt
```

Create `backend/.env`:
```env
SECRET_KEY=your_secure_random_hex_key
FRONTEND_URL=http://localhost:5173
# Optional for local dev (if omitted, verification/reset links print in the terminal):
BREVO_API_KEY=your_brevo_api_key
FROM_EMAIL=your_verified_sender_email
```

Apply database migrations and start the server:
```bash
flask db upgrade
python app.py
```
Backend runs at `http://localhost:5000`.

### 2. Frontend Setup

```bash
cd ../frontend
npm install
npm run dev
```
Frontend runs at `http://localhost:5173`.

---

## Running Tests & Checks

```bash
# Backend integration tests
cd backend
python -m unittest discover -s tests -v

# Frontend production build & ESLint
cd ../frontend
npm run build
npm run lint
```

---

## Deployment Notes

- **Backend (Render):**
  - Root Directory: `backend`
  - Build Command: `pip install -r requirements.txt && flask db upgrade`
  - Start Command: `gunicorn app:app`
  - Required Env Vars: `SECRET_KEY`, `DATABASE_URL`, `FRONTEND_URL`, `BREVO_API_KEY`, `FROM_EMAIL`
- **Frontend (Netlify):**
  - Base Directory: `frontend`
  - Build Command: `npm run build`
  - Publish Directory: `dist`
  - Env Var: `VITE_API_URL` (your Render backend URL)
