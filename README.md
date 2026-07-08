<div align="center">

# 💰 Personal Finance App

**Full-stack personal finance management: 9 modules from daily transactions to investment ROI tracking — with Telegram alerts via n8n.**

[![Node.js](https://img.shields.io/badge/Node.js-Express-339933?logo=nodedotjs&logoColor=white)](https://nodejs.org/)
[![React](https://img.shields.io/badge/React%2018-Vite%20·%20Tailwind-61DAFB?logo=react&logoColor=black)](https://react.dev/)
[![MySQL](https://img.shields.io/badge/MySQL-8-4479A1?logo=mysql&logoColor=white)](https://www.mysql.com/)
[![Tests](https://img.shields.io/badge/tests-included-0A9EDC?logo=jest&logoColor=white)](backend/tests/)
[![License: MIT](https://img.shields.io/badge/license-MIT-green)](LICENSE)

*9 modules · 5 financial calculators · 12-month analytics · Telegram notifications*

</div>

---

## ✨ Modules

| Module | What it does |
|--------|--------------|
| 🏠 Dashboard | Income/expense charts, active goals at a glance |
| 🏦 Accounts | Bank, cash and credit accounts with live balances |
| 💳 Transactions | Income/expense tracking with advanced filters |
| 📋 Loans | Debt management, amortization tables, payment history |
| 📈 Investments | Portfolio with per-asset ROI tracking |
| 📊 Budget | Monthly category budgets with usage % |
| 🏷 Savings | Savings goals with contributions and progress |
| 📉 Reports | 12-month historical analytics |
| 🧮 Calculators | Loan, compound interest, inflation-adjusted projection, ROI/CAGR, savings goal |

## 🔔 Telegram Alerts

Webhook endpoint + n8n integration for Telegram notifications — see [N8N_TELEGRAM_SETUP.md](N8N_TELEGRAM_SETUP.md).

## 🏗️ Architecture

```mermaid
flowchart LR
    A[⚛️ React 18 + Vite<br/>Tailwind · Recharts] -->|REST · Axios| B[🟢 Express API<br/>9 route modules]
    B --> C[(🐬 MySQL 8)]
    B -->|webhook| D[🔁 n8n] --> E[✈️ Telegram]
```

## 🚀 Quick Start

```bash
# Backend
cd backend && cp .env.example .env   # configure MySQL credentials
npm install && npm run dev

# Frontend (new terminal)
cd frontend && npm install && npm run dev
```

Windows shortcut: run [setup.bat](setup.bat).

## 🧪 Tests

```bash
cd backend && npm test    # API + financial calculators test suites
```

## 🛠️ Tech Stack

| Layer | Choice |
|-------|--------|
| Frontend | React 18, Vite, Tailwind CSS, Recharts, React Router v6 |
| API | Node.js + Express (9 route modules) |
| Database | MySQL 8 |
| Notifications | n8n → Telegram |

## 📄 License

Released under the [MIT License](LICENSE).

---

<div align="center">

Built by **Daniel Santiago Amaya** — [GitHub](https://github.com/Dan7ares) · [Portfolio](https://dan7ares.github.io)

</div>
