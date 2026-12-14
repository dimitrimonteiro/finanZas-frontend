# FinanZas Frontend

Web dashboard for **FinanZas**, a personal finance manager. Built with React, it helps users track income, control expenses, and understand their financial history through reports and charts. It consumes the [FinanZas backend API](https://github.com/dimitrimonteiro/finanZas-backend), built with Java and Spring Boot.

## Features

- **Dashboard** — balance, income, and expenses at a glance, with a pie chart for quick analysis
- **Income management** — add, edit, and remove income sources such as salary and freelance work
- **Expense control** — record fixed and variable expenses and categorize them
- **Reports** — bar charts and expense reports comparing fixed vs. variable spending
- **Personalization** — profile settings and dark/light mode

## Tech stack

- **React** — UI library
- **Chakra UI** — component framework
- **React Router** — page navigation
- **Recharts** — charts and data visualization
- **JavaScript (ES6+)**

## Getting started

### Prerequisites

- Node.js and npm
- The [FinanZas backend](https://github.com/dimitrimonteiro/finanZas-backend) running on port `8080`

### Run locally

```bash
git clone https://github.com/dimitrimonteiro/finanZas-frontend.git
cd finanZas-frontend
npm install
npm start
```

The app runs at `http://localhost:3000`.

## Available scripts

| Command | Description |
|---|---|
| `npm start` | Start the development server |
| `npm run build` | Create an optimized production build |
| `npm test` | Run the test suite |

## Project structure

Page components live in `src/pages`; global components and navigation are wired up in `src/App.js`. This repository contains only the frontend — the API lives in [finanZas-backend](https://github.com/dimitrimonteiro/finanZas-backend).

## Roadmap

- Migrate to TypeScript
- Authentication screens wired to the backend
- Component and end-to-end tests
- CI pipeline with GitHub Actions

## Related repositories

- [FinanZas Backend](https://github.com/dimitrimonteiro/finanZas-backend) — Spring Boot REST API
- [FinanZas WhatsApp Bot](https://github.com/dimitrimonteiro/finanZas-bot-whatsapp) — WhatsApp integration

---

Built by [Dimitri Monteiro](https://github.com/dimitrimonteiro).
