# FinanZas Frontend

Web dashboard for **FinanZas**, a personal finance manager for Brazilian users
(UI in PT-BR, amounts in BRL). It consumes the
[FinanZas backend API](https://github.com/dimitrimonteiro/finanZas-backend)
(Java/Spring Boot) and authenticates with **Firebase Auth**. The WhatsApp
companion lives in
[finanZas-bot-whatsapp](https://github.com/dimitrimonteiro/finanZas-bot-whatsapp);
start from the [hub repository](https://github.com/dimitrimonteiro/finanZas)
for the whole ecosystem.

## Features

- **Dashboard** — month totals vs. previous month, balance, income/expense
  charts, 6-month trend, budget alerts (≥80% of a category limit) and in-app
  notifications.
- **Quick add (lançamento rápido)** — type a sentence such as
  `gastei 50 no mercado`; the backend parses it into a draft
  (`POST /api/lancamentos/rapido`), you review the preview and confirm before
  anything is saved.
- **Monthly insights** — `GET /api/insights/resumo?mes=YYYY-MM` rendered as
  totals, month-over-month change, spending by category, budget usage with
  ok/warning/exceeded states and a safe-to-spend figure. If the endpoint is
  not deployed yet, the section shows a friendly notice instead of breaking
  the dashboard.
- **Income & expenses** — full CRUD with month navigation, categories,
  fixed/variable expenses and BRL input masking.
- **Savings goals (metas)** — goals with progress and deposits (aportes)
  history.
- **Recurring transactions** — monthly recurrences generated automatically
  when the dashboard loads.
- **Budgets (orçamentos)** — monthly limit per category with progress bars and
  80%/100% alerts.
- **Reports** — comparisons, fixed vs. variable breakdown, savings rate and
  PDF export.
- **Data portability** — JSON export plus CSV export/import of all
  transactions from Settings (`GET /api/export/transacoes.csv`,
  `POST /api/import/transacoes`; invalid import rows are skipped and
  reported line by line).
- **Couple sharing (finanças do casal)** — in Settings, create a shared
  space (`POST /api/espacos { nome }`, creator is `DONO`), invite your
  partner by e-mail or with a shareable invite code, accept a code or a
  pending e-mail invite, see members with owner/member roles, remove a
  member (owner) or leave. Only records explicitly marked "Compartilhar
  com o casal" (income, expense, goal and quick-add forms) are visible to
  the other person; everything else stays private. Dashboard, Entradas,
  Saídas, Metas and Reports share a persisted **Pessoal / Compartilhado /
  Tudo** scope toggle. API contract (documented in
  `src/utils/compartilhado.js`): `GET /api/espacos` → `[EspacoResponse]`,
  `GET /api/espacos/{id}/membros`,
  `DELETE /api/espacos/{id}/membros/{userId}`,
  `POST /api/espacos/{id}/sair`, `POST|GET /api/espacos/{id}/convites`
  (`{ email? }`; the invite `codigo` is only returned on creation),
  `DELETE /api/espacos/{id}/convites/{conviteId}`,
  `GET /api/espacos/convites/pendentes` and
  `POST /api/espacos/convites/aceitar` (`{ codigo }` or `{ conviteId }`).
  Records carry `espacoId: Long | null` (null = personal; there is no
  `compartilhado` boolean) on create/update — updates resend it — and
  list endpoints (`entradas`, `saidas`, `metas`, `insights/resumo`,
  `insights/projecao`) accept `?escopo=pessoal|compartilhado|tudo`. The
  scope is also filtered client-side as a safety net.
- **WhatsApp linking** — generate a single-use 6-digit code in Settings and
  send `CONECTAR <code>` to the bot to link your number.
- **Account** — e-mail/password and Google sign-in, password reset, profile
  name, e-mail change with verification and password change with
  re-authentication (all via Firebase Auth). The Firebase ID token is attached
  by an axios interceptor only to requests to the API base URL.

## Tech stack

- React 18 + Create React App (`react-scripts` 5)
- Chakra UI 2, Framer Motion, Recharts, React Router 6
- Axios, Firebase Auth (web SDK), date-fns, jsPDF/html2canvas for PDF export

## Getting started

### Prerequisites

- Node.js 18+ and npm
- The [FinanZas backend](https://github.com/dimitrimonteiro/finanZas-backend)
  running (default `http://localhost:8080/api`)
- A Firebase project with Email/Password (and optionally Google) sign-in
  enabled — the web config lives in `src/auth/AuthContext.js`; point it at
  your own project to run your own instance.

### Run locally

```bash
git clone https://github.com/dimitrimonteiro/finanZas-frontend.git
cd finanZas-frontend
npm ci
cp .env.example .env.local   # adjust if needed
npm start
```

The app runs at `http://localhost:3000`.

## Environment variables

| Variable | Description |
|---|---|
| `REACT_APP_API_URL` | Backend API base URL, including the `/api` suffix. Defaults to `http://localhost:8080/api` in development and the production Fly.io URL in production builds. Committed `.env.development` / `.env.production` files set it explicitly. |
| `REACT_APP_WHATSAPP_NUMBER` | WhatsApp number of the FinanZas bot, digits only with country + area code (e.g. `5511999999999`). When unset, every WhatsApp shortcut/button is hidden instead of pointing at a hardcoded number. |

See `.env.example`.

## Scripts

| Command | Description |
|---|---|
| `npm start` | Development server |
| `npm run build` | Production build (ESLint warnings fail CI builds) |
| `npm test` | Jest unit tests (date/monthly utils, insights/quick-add normalization, auth error messages, CSV import helpers, post-login redirect) |

## Project structure

```text
src/
  pages/       Dashboard, Entradas, Saidas, Metas, Recorrentes,
               Orcamentos, Relatorios, Configuracoes, auth screens
  components/  Quick add, insights, WhatsApp linking, notifications, skeletons
  auth/        Firebase Auth context + axios token interceptor
  hooks/       Client-side notification derivation
  utils/       Date helpers, expense categories, API payload normalization
  config.js    API base URL and WhatsApp number from env vars
```

## Roadmap

- Migrate Create React App → Vite (CRA is unmaintained)
- TypeScript
- Server-side month filtering/pagination instead of loading full history

## Related repositories

- [FinanZas hub](https://github.com/dimitrimonteiro/finanZas) — ecosystem overview
- [FinanZas Backend](https://github.com/dimitrimonteiro/finanZas-backend) — Spring Boot REST API
- [FinanZas WhatsApp Bot](https://github.com/dimitrimonteiro/finanZas-bot-whatsapp) — WhatsApp integration

---

Built by [Dimitri Monteiro](https://github.com/dimitrimonteiro).
