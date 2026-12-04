# Finance Tracker

A private, local-first personal finance tracker. Track spending, savings, monthly budgets and debts, with everything saved in your own browser. No account, no server, no tracking.

## Pages

- **Home** (`index.html`): what the app does, with a live preview of each part.
- **Dashboard**: spent and saved over time, where your money went, latest transactions and debts.
- **Transactions**: add money in, money out and savings; search and filter by type.
- **Budgets**: a monthly envelope for each category, with what's left.
- **Debts**: who owes you and what you owe; overdue debts are marked in red.
- **Monthly review**: compare a month with the one before.
- **Settings**: name, currency, theme, animations, backup and restore, and the quick tour.

## Features

- Light and dark themes, plus a collapsible sidebar.
- A quick tour the first time you open the app.
- Smooth page, scroll and text animations (GSAP), which follow the device's reduce-motion setting unless you turn them on in Settings.
- Backups you can download and restore as a file.
- Currencies: MYR, USD, EUR and GBP. The exchange rates are fixed demo values.

## Run it

It's plain HTML, CSS and JavaScript with no build step. Serve the folder with any static server, for example:

```bash
python -m http.server 5520
```

Then open http://localhost:5520.

## Tech

HTML, CSS (sized in `vw`) and vanilla JavaScript. GSAP and ScrollTrigger load from jsDelivr with integrity hashes. Data is kept in `localStorage`.
