# CAP Co-operative Bank — Banking Management System

A staff-facing back-office application for a co-operative bank built with **Angular 22** (standalone components, signals, reactive forms, and lazy-loaded routes). 

All data is stored in the browser's `localStorage`, so no backend setup is required to run or demo the app.

---

## Getting Started

**Requirements:** Node.js 20.19+ (22 recommended) and npm.

```bash
npm install        # install dependencies
npm start          # start dev server at http://localhost:4200
npm test           # run unit tests
npm run build      # production build in dist/
```

Sample members, accounts, transactions, loans, and fixed deposits load automatically on first run. To reset everything, log in as **Admin** and go to **Settings -> Reset demo data**.

---

## Demo Logins

| Staff Member | Role           | Username  | Password     |
| :----------- | :------------- | :-------- | :----------- |
| Rahul Magdum | Administrator  | `admin`   | `admin123`   |
| Harsh Jain   | Branch Manager | `manager` | `manager123` |
| Vedant Jain  | Teller         | `teller`  | `teller123`  |

---
## Roles & Permissions

The sidebar and route guards automatically restrict access based on the logged-in role:

| Feature                                           | Teller | Manager | Admin |
| :------------------------------------------------ | :----: | :-----: | :---: |
| Register/edit members & open accounts             |  Yes   |   Yes   |  Yes  |
| Deposit, withdraw & transfer (up to teller limit) |  Yes   |   Yes   |  Yes  |
| Withdraw/transfer above teller limit              |   No   |   Yes   |  Yes  |
| Apply for loans & collect EMI                     |  Yes   |   Yes   |  Yes  |
| Approve, reject & disburse loans                  |   No   |   Yes   |  Yes  |
| Freeze, unfreeze & close accounts                 |   No   |   Yes   |  Yes  |
| Activate/deactivate members                       |   No   |   Yes   |  Yes  |
| Premature Fixed Deposit closure                   |   No   |   Yes   |  Yes  |
| Reports & Audit Log                               |   No   |   Yes   |  Yes  |
| Staff management, Settings & Month-end interest   |   No   |   No    |  Yes  |

---

## Key Features

- **Members:** Registration with Aadhaar (12 digits) and PAN (`ABCDE1234F`) validation, 18+ age check, duplicate ID prevention, nominee details, and share capital (min ₹100). Full profile showing all linked accounts, loans, and FDs.
- **Accounts:** Savings, Current, and Recurring Deposit (RD) accounts with 12-digit account numbers, minimum balance enforcement, freeze/unfreeze controls, account closure with balance transfer, and printable passbooks.
- **Counter:** Cash deposits, withdrawals, and transfers with search by account number, member name, or ID, plus printable transaction receipts.
- **Loans:** Personal, Gold, Home, Vehicle, and Agriculture loans (`Pending -> Approved/Rejected -> Active -> Closed`). Includes reducing-balance EMI schedule, EMI collection, overdue tracking, and an EMI calculator.
- **Fixed Deposits:** Quarterly compounding, maturity calculation, and premature closure with rate penalty.
- **Back Office:** Dashboard with 7-day activity charts, filterable Day Book, CSV report exports, audit log, and configurable settings with one-click month-end savings interest posting.

---

## Default Business Rules

*(Editable in **Admin -> Settings**)*

- **Minimum Balance:** Savings ₹500 | Current ₹2,000 | RD ₹0
- **Teller Limit:** ₹50,000 per withdrawal/transfer
- **Savings Interest:** 3.5% p.a. (posted monthly)
- **Loan Rates (p.a.):** Personal 12.5% | Gold 9.5% | Home 8.75% | Vehicle 10% | Agriculture 7%
- **Loan Limits:** ₹5,000 to ₹50,00,000 | 6 to 360 months | Max 3 open loans per member
- **FD Rates (p.a.):** ≤12 months: 6.5% | 13–36 months: 7% | >36 months: 7.5%
- **FD Limits:** Min ₹5,000 | 6 to 120 months | Premature closure reduces rate by 1% (not below savings rate)
- **Account Restrictions:** RD accounts block withdrawals/transfers; frozen accounts block debits only.

---

## Project Structure

```text
src/app/
├── core/
│   ├── guards/auth.guards.ts        # Auth, guest, and role guards
│   ├── services/
│   │   ├── banking.service.ts       # Business rules & permission checks
│   │   ├── ledger.service.ts        # Balance mutations
│   │   └── ...                      # Domain services (account, member, loan, deposit, staff, etc.)
│   └── models.ts, utils.ts, collection.ts, form-utils.ts
├── shared/components/               # Reusable UI (tables, modals, receipts, EMI calculator, etc.)
├── layout/                          # Shell, sidebar, topbar
└── features/                        # Lazy-loaded pages (auth, dashboard, members, accounts, counter, loans, deposits, reports, admin)
```

---

## Note for Production Use

This is a front-end prototype. Passwords are stored in plain text in `localStorage` and
the IFSC code (`CAPC0000001`) is a placeholder. Before production deployment, replace `Collection`
and the `localStorage` logic in `core/services/` with secured backend API calls, proper authentication, and database transactions.
