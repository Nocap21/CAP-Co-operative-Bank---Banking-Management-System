# CAP Co-operative Bank - Banking Management System

A staff-facing back-office system built with Angular (standalone components, signals, reactive forms,
lazy-loaded routes). It runs without a backend: data is stored in the browser's `localStorage`.

## Run
```bash
npm install
npm start        # http://localhost:4200
npm test         # unit tests
npm run build    # production build in dist/
```

## Demo logins
| Role | Username | Password |
|------|----------|----------|
| Administrator | admin | admin123 |
| Branch Manager | manager | manager123 |
| Teller | teller | teller123 |

Sample members, accounts, transactions, loans and fixed deposits are created on first run.
(Settings → "Reset demo data" starts over.)

## What it does
- **Roles & permissions** - menu and routes depend on the role. Tellers have a per-transaction
  limit; only Managers/Admins approve and disburse loans, freeze/close accounts, close FDs early.
- **Members** - registration with KYC validation (Aadhaar/PAN formats), nominee, share capital, profile.
- **Accounts** - Savings, Current, Recurring Deposit; minimum balances; freeze / close (balance moves
  to another account); printable passbook.
- **Counter** - deposit, withdraw, transfer with account search and a printable receipt.
- **Loans** - application, approve/reject with remarks, disbursement, reducing-balance EMI schedule,
  EMI collection from the linked account, overdue tracking, EMI calculator.
- **Fixed deposits** - quarterly compounding, maturity value, premature closure at a reduced rate.
- **Back office** - dashboard, day book, reports (CSV export), audit log, staff management,
  rates/limits settings, month-end savings interest posting.

## Structure
```
src/app/
  core/       models, utils, storage Collection, guards, services (auth, ledger, loans, banking rules...)
  shared/     reusable components: data-table, modal, form-field, stat-card, status-badge,
              account-lookup, mini-chart, txn-receipt, emi-calculator, toast, confirm-dialog
  layout/     shell, sidebar, topbar
  features/   one folder per screen: each component has its own .ts, .html and .css
```
All business rules live in `core/services/banking.service.ts`; screens never edit the ledger directly.

## Before going to production
This is a front-end prototype. Passwords are plain text in the browser and anyone with dev tools can
change balances. A real bank needs a secured API (hashed passwords, JWT/session auth, server-side
validation and transactions, database, regulatory audit trail). Replace `Collection` and the services
in `core/services` with `HttpClient` calls; the screens can stay as they are.
