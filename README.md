<div align="center">

# Finance Tracker

**Track your spending, savings, budgets and debts, all in your own browser.**
No account, no server, no tracking.

[![Live site](https://img.shields.io/badge/Live_site-adreann.github.io-1f4d3a?style=for-the-badge)](https://adreann.github.io/finance-tracker/)
[![Open the dashboard](https://img.shields.io/badge/Open_the_dashboard-c5ea7c?style=for-the-badge)](https://adreann.github.io/finance-tracker/dashboard.html)

![HTML](https://img.shields.io/badge/HTML-e34f26?logo=html5&logoColor=white)
![CSS](https://img.shields.io/badge/CSS-1572b6?logo=css3&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-f7df1e?logo=javascript&logoColor=black)
![GSAP](https://img.shields.io/badge/GSAP_+_ScrollTrigger-0ae448?logo=greensock&logoColor=black)
![No build step](https://img.shields.io/badge/build_step-none-555)

<img src="docs/screenshots/dashboard.png" alt="The dashboard: spent, saved, owed to me and I owe totals, a six-month spent and saved chart, where the money went, latest transactions and debts" width="100%">

</div>

## What it does

| | |
|---|---|
| **Dashboard** | Spent and saved over time, where your money went, your latest transactions and debts. |
| **Transactions** | Add money in, money out and savings. Search and filter by type. |
| **Budgets** | A monthly envelope for each category, showing what's left. Move money between envelopes. |
| **Debts** | Who owes you and what you owe, grouped by due date. Overdue debts are marked in red. |
| **Monthly review** | Compare a month with the one before. |
| **Scan a receipt** | Take a photo (phone camera) or drop one in (desktop). The text is read on your device, you check every field, then it's added as spending. Duplicate receipts are flagged. |
| **Invoices** | Create invoices with a live preview and three templates, then download a PDF, print or share. Record payments, optionally as income. Overdue invoices are spotted automatically. |
| **Settings** | Name, currency, theme, animations, backup and restore, delete all data, and the quick tour. |

## Screenshots

<sub>Shown with example data.</sub>

<table>
  <tr>
    <td width="50%"><img src="docs/screenshots/home.png" alt="Home page with the headline and the product preview tabs"><br><sub><b>Home</b>: scroll through the product preview tabs</sub></td>
    <td width="50%"><img src="docs/screenshots/dashboard-light.png" alt="The dashboard in light mode"><br><sub><b>Light mode</b>: switch in the top bar or Settings</sub></td>
  </tr>
  <tr>
    <td><img src="docs/screenshots/debts.png" alt="Debts page with totals in the mint band and an overdue debt highlighted in red"><br><sub><b>Debts</b>: overdue in red</sub></td>
    <td><img src="docs/screenshots/budgets.png" alt="Budgets page with one envelope card per category"><br><sub><b>Budgets</b>: one envelope per category</sub></td>
  </tr>
  <tr>
    <td><img src="docs/screenshots/transactions.png" alt="Transactions page with search, filters and the transaction list"><br><sub><b>Transactions</b></sub></td>
    <td><img src="docs/screenshots/monthly-review.png" alt="Monthly review comparing this month with last month"><br><sub><b>Monthly review</b></sub></td>
  </tr>
</table>

<p align="center">
  <img src="docs/screenshots/mobile.png" alt="The dashboard on a phone" width="30%">
  &nbsp;&nbsp;
  <img src="docs/screenshots/mobile-debts.png" alt="The debts page on a phone" width="30%">
</p>

## Highlights

- **Private by design.** Everything is saved in your browser's `localStorage`. Nothing is sent anywhere.
- **Starts empty.** Every page shows a clear empty state until you add your first transaction, budget or debt.
- **A quick tour** the first time you open the app. You can show it again from Settings.
- **Scroll and text animations** with GSAP and ScrollTrigger: headings rise word by word, cards fade in as you scroll, and the home page's product tabs move with the scroll and fill a progress bar.
- **Dark by default, with a light theme.** A pill top bar on desktop and a bottom bar on phones.
- **Animations you control:** On (default), Match device (follows your system's reduce-motion setting) or Off.
- **Backups:** download your data as a file and restore it later.
- **Currencies:** MYR, USD, EUR, GBP and IDR (Indonesian rupiah). The exchange rates are fixed demo values.
- **Works on phones, tablets and desktops.**

## Run it locally

It's plain HTML, CSS and JavaScript with no build step. Serve the folder with any static server:

```bash
git clone https://github.com/adreann/finance-tracker.git
cd finance-tracker
python -m http.server 5520
```

Then open http://localhost:5520.

When you change anything in `finance/`, bump the `?v=` number on its `<script>` and `<link>` tags in every page, so browsers load the new file instead of a cached copy.

## Project structure

```
finance-tracker/
├── index.html            Home page
├── dashboard.html        App pages
├── transactions.html
├── budgets.html
├── debts.html
├── monthly-review.html
├── settings.html
├── finance/
│   ├── app.css           Shared styles (sized in vw)
│   ├── app.js            Data, storage, top bar, dialogs and the tour
│   ├── motion.js         GSAP page, scroll and text animations
│   └── theme.js          Applies theme and animation settings before the page paints
└── docs/screenshots/     Images for this README
```

## Tech

- HTML, CSS and vanilla JavaScript, with no framework and no build.
- GSAP 3 and ScrollTrigger from jsDelivr, pinned with Subresource Integrity hashes.
- All user text is added with DOM methods (`textContent`), never `innerHTML`.
- Hosted on GitHub Pages from the `main` branch.
