# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users
One person tracking their own money: day-to-day spending, savings, monthly budgets and personal debts (money lent to friends, loans they repay). They open it on a laptop or phone, usually to log a purchase or check how the month is going. (Inferred from the app and its copy; the owner asked for design decisions to be made without an interview round.)

## Product Purpose
A private, local-first personal finance tracker. It shows where money went, how much was saved, what is left in each budget envelope and who owes what, so the owner can make better decisions each month.

## Positioning
Everything stays in the browser: no account, no server, no tracking. Backups are a JSON file the owner downloads.

## Operating Context
Static HTML/CSS/JS on GitHub Pages (https://adreann.github.io/finance-tracker/). Pages: landing (index.html), Dashboard, Transactions, Budgets, Debts, Monthly review, Settings. GSAP 3 from jsDelivr for motion. Poppins from Google Fonts, shared with the landing page.

## Capabilities and Constraints
- Transactions: spent, saved, income, debt paid, collected; categories fixed in `finance/app.js` (SPEND_CATEGORIES).
- Budgets: monthly envelopes per category, move money between envelopes.
- Debts: owed to me / I owe, due dates, monthly amounts, linked payments, overdue state.
- Monthly review: one month against another, verdict, budget against spending, savings per month.
- Settings: name (avatar initials), currency (MYR stored; USD/EUR/GBP/IDR shown with fixed demo rates), theme (light/dark/device), animations, backup/restore/reset, tour.
- All sizes in `vw` (via `--u`), flex + gap, semantic HTML, no innerHTML with user data.
- No real accounts, sign-in or roles exist; nothing may pretend they do.

## Brand Commitments
Name "Finance Tracker", house logo mark, Poppins. Owner pinned the app's visual direction to a dark premium investment-dashboard look (Dribbble "Investment Dashboard" by Outcrowd) on 2026-12-08.

## Evidence on Hand
Only the owner's own saved data. No testimonials, user counts or benchmarks exist; never invent them. Exchange rates are demo values and must be labelled as such.

## Product Principles
- Real numbers only: every figure on screen comes from saved data.
- The month is the unit: most screens answer "how is this month going?"
- Private by default: nothing leaves the browser.
- Calm, fast logging beats decoration.

## Accessibility & Inclusion
WCAG 2.2 AA contrast, keyboard access to every control, screen-reader tables behind charts, Settings to calm animations, and respect for the device's reduced-motion setting.
