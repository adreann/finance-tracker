/* Finance Tracker app pages: shared data,
   storage, formatting and page chrome. Exposes one global: window.FT.
   All amounts are stored in MYR and converted only for display. */
window.FT = (() => {
  "use strict";

  /* ---------- Dates ---------- */
  // Today on this device, as "YYYY-MM-DD" (local time, not UTC)
  const TODAY = (() => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
  })();
  // Earliest date a transaction or payment can have
  const TRACK_START = "2000-01-01";

  /* ---------- Storage keys ---------- */
  const STORAGE_KEY = "ft-transactions-v1";
  const DEBTS_KEY = "ft-debts-v1";
  const BUDGETS_KEY = "ft-budgets-v1";
  const LEGACY_KEY = "ft-dashboard-transactions-v1"; // dashboard-only adds, before this page existed
  const CURRENCY_KEY = "ft-currency"; // shared with index.html

  // Demo conversion rates from MYR (not live exchange rates)
  const CURRENCIES = {
    MYR: { rate: 1, locale: "en-MY" },
    USD: { rate: 0.24, locale: "en-US" },
    EUR: { rate: 0.2, locale: "en-IE" },
    GBP: { rate: 0.18, locale: "en-GB" },
    // Rupiah has no everyday cents; "Rp" symbol with comma grouping like the others
    // presets: quick-fill amounts in the add form, sized for the currency
    IDR: { rate: 3800, locale: "en-US", decimals: 0, display: "narrowSymbol", presets: [10000, 20000, 50000, 100000] },
  };

  const SPEND_CATEGORIES = ["Housing", "Groceries", "Utilities", "Dining out", "Transport", "Shopping", "Health", "Other"];

  // flow: how the money moves, used for totals ("in", "out" or "saved")
  const TX_TYPES = {
    spent: { label: "Spent", chip: "chip-warn", sign: -1, flow: "out", icon: "i-out" },
    saved: { label: "Saved", chip: "chip-neutral", sign: 0, flow: "saved", icon: "i-save", category: "Savings" },
    income: { label: "Income", chip: "", sign: 1, flow: "in", icon: "i-in", category: "Income" },
    debtPaid: { label: "Debt paid", chip: "chip-warn", sign: -1, flow: "out", icon: "i-card", category: "I owe" },
    collected: { label: "Collected", chip: "", sign: 1, flow: "in", icon: "i-handshake", category: "Owed to me" },
  };

  /* Debts. paidBefore = paid before tracking started; later payments are
     transactions ("collected" / "debtPaid") linked by debtId.
     direction: "owedToMe" (they pay me) or "iOwe" (I pay). */
  const DEBT_DIRECTIONS = {
    owedToMe: { label: "Owed to me", chip: "They pay me", tone: "", txType: "collected", action: "Mark repaid" },
    iOwe: { label: "I owe", chip: "I pay", tone: "chip-warn", txType: "debtPaid", action: "Record payment" },
  };

  const NAV = [
    { id: "dashboard", label: "Dashboard", icon: "i-dashboard", href: "dashboard.html" },
    { id: "transactions", label: "Transactions", icon: "i-swap", href: "transactions.html" },
    { id: "budgets", label: "Budgets", icon: "i-pie", href: "budgets.html" },
    { id: "debts", label: "Debts", icon: "i-handshake", href: "debts.html" },
    { id: "review", label: "Monthly review", icon: "i-calendar", href: "monthly-review.html" },
    { id: "settings", label: "Settings", icon: "i-settings", href: "settings.html" },
  ];

  /* ---------- Icons: one static, authored sprite (no user data) ---------- */
  const SPRITE = `<svg xmlns="http://www.w3.org/2000/svg" width="0" height="0" class="sr-only" aria-hidden="true" focusable="false">
    <symbol id="i-logo" viewBox="0 0 24 24"><path d="M3 11.5 12 4l9 7.5"/><path d="M5.5 10v9.5h13V10"/><path d="M10 19.5v-5h4v5"/></symbol>
    <symbol id="i-dashboard" viewBox="0 0 24 24"><rect x="3.5" y="3.5" width="7" height="7" rx="1.5"/><rect x="13.5" y="3.5" width="7" height="7" rx="1.5"/><rect x="3.5" y="13.5" width="7" height="7" rx="1.5"/><rect x="13.5" y="13.5" width="7" height="7" rx="1.5"/></symbol>
    <symbol id="i-swap" viewBox="0 0 24 24"><path d="M4 8h14"/><path d="m14 4 4 4-4 4"/><path d="M20 16H6"/><path d="m10 12-4 4 4 4"/></symbol>
    <symbol id="i-pie" viewBox="0 0 24 24"><path d="M12 3a9 9 0 1 0 9 9h-9Z"/><path d="M15 3.5A8.5 8.5 0 0 1 20.5 9H15Z"/></symbol>
    <symbol id="i-handshake" viewBox="0 0 24 24"><circle cx="8" cy="8" r="3"/><circle cx="16.5" cy="9.5" r="2.5"/><path d="M2.5 19.5a5.5 5.5 0 0 1 11 0"/><path d="M14 15.2a4.5 4.5 0 0 1 7.5 3.3"/></symbol>
    <symbol id="i-calendar" viewBox="0 0 24 24"><rect x="3.5" y="5" width="17" height="15.5" rx="2"/><path d="M3.5 10h17"/><path d="M8 3v4M16 3v4"/></symbol>
    <symbol id="i-settings" viewBox="0 0 24 24"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1Z"/></symbol>
    <symbol id="i-plus" viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></symbol>
    <symbol id="i-close" viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18"/></symbol>
    <symbol id="i-check" viewBox="0 0 24 24"><path d="m5 12.5 4.5 4.5L19 7.5"/></symbol>
    <symbol id="i-alert" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 7.5v5.5M12 16.5v.01"/></symbol>
    <symbol id="i-out" viewBox="0 0 24 24"><path d="M7 17 17 7"/><path d="M9 7h8v8"/></symbol>
    <symbol id="i-in" viewBox="0 0 24 24"><path d="M17 7 7 17"/><path d="M15 17H7V9"/></symbol>
    <symbol id="i-save" viewBox="0 0 24 24"><path d="M5 11a7 6 0 0 1 13.4-1.6L21 9v4l-2 .6a7 6 0 0 1-2.5 3V19h-3v-1.5h-3V19h-3v-2.6A6 6 0 0 1 5 11Z"/><path d="M10 7.5h3.5"/></symbol>
    <symbol id="i-card" viewBox="0 0 24 24"><rect x="3" y="5.5" width="18" height="13" rx="2"/><path d="M3 10h18M7 14.5h3"/></symbol>
    <symbol id="i-panel" viewBox="0 0 24 24"><rect x="3.5" y="4.5" width="17" height="15" rx="2.5"/><path d="M9.5 4.5v15"/><path d="m15.5 10-2 2 2 2"/></symbol>
    <symbol id="i-search" viewBox="0 0 24 24"><circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.5 4.5"/></symbol>
    <symbol id="i-moon" viewBox="0 0 24 24"><path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5Z"/></symbol>
    <symbol id="i-sun" viewBox="0 0 24 24"><circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M4.5 12h-2M21.5 12h-2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4"/></symbol>
    <symbol id="i-arrow" viewBox="0 0 24 24"><path d="M7 17 17 7"/><path d="M8 7h9v9"/></symbol>
  </svg>`;

  function injectSprite() {
    const doc = new DOMParser().parseFromString(SPRITE, "image/svg+xml");
    document.body.prepend(document.importNode(doc.documentElement, true));
  }

  /* ---------- Small helpers ---------- */
  const SVG_NS = "http://www.w3.org/2000/svg";
  const $ = (id) => document.getElementById(id);

  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    // textContent (never innerHTML) keeps user text safe from XSS
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function svgEl(tag, attrs) {
    const node = document.createElementNS(SVG_NS, tag);
    Object.entries(attrs || {}).forEach(([k, v]) => node.setAttribute(k, v));
    return node;
  }

  function icon(id) {
    const svg = svgEl("svg", { class: "icon", "aria-hidden": "true" });
    svg.append(svgEl("use", { href: `#${id}` }));
    return svg;
  }

  // Money is kept in MYR to 6 decimal places, so an amount typed in another currency
  // (Rp 50,000 at 3,800 = RM 13.157895) shows back exactly as typed
  const roundMoney = (n) => Math.round(n * 1e6) / 1e6;
  const sum = (list, pick) => list.reduce((total, item) => total + pick(item), 0);

  /* ---------- Dates ---------- */
  const toDate = (iso) => new Date(`${iso}T00:00:00Z`);
  const fmtDate = (options) => new Intl.DateTimeFormat("en-GB", { ...options, timeZone: "UTC" });
  const dayMonth = (iso) => fmtDate({ day: "numeric", month: "short" }).format(toDate(iso));
  const weekdayDate = (iso) => fmtDate({ weekday: "long", day: "numeric", month: "short" }).format(toDate(iso));
  const monthShort = (ym) => fmtDate({ month: "short" }).format(toDate(`${ym}-01`));
  const monthLong = (ym) => fmtDate({ month: "long", year: "numeric" }).format(toDate(`${ym}-01`));
  const daysBetween = (fromIso, toIso) => Math.round((toDate(toIso) - toDate(fromIso)) / 86400000);
  const addDays = (iso, days) => new Date(toDate(iso).getTime() + days * 86400000).toISOString().slice(0, 10);
  // Same day next month, clamped to the month's last day (31 Jan -> 28 Feb)
  function addMonth(iso) {
    const [y, m, d] = iso.split("-").map(Number);
    const lastDay = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
    return new Date(Date.UTC(y, m, Math.min(d, lastDay))).toISOString().slice(0, 10);
  }

  /** Every month from the first one with data to this month, as "YYYY-MM".
      Always includes last month too, so there are two months to compare. */
  function trackedMonths(transactions = [], budgets = {}) {
    const months = [];
    const end = TODAY.slice(0, 7);
    const [endY, endM] = end.split("-").map(Number);
    const lastMonth = endM === 1 ? `${endY - 1}-12` : `${endY}-${String(endM - 1).padStart(2, "0")}`;
    const first = [lastMonth, ...transactions.map((t) => t.date.slice(0, 7)), ...Object.keys(budgets)]
      .filter((ym) => ym >= TRACK_START.slice(0, 7))
      .sort()[0];
    let [y, m] = first.split("-").map(Number);
    for (;;) {
      const ym = `${y}-${String(m).padStart(2, "0")}`;
      months.push(ym);
      if (ym >= end) return months;
      m += 1;
      if (m > 12) { m = 1; y += 1; }
    }
  }

  /* ---------- Currency ---------- */
  const settings = { currency: loadCurrency() };

  function loadCurrency() {
    try {
      const saved = localStorage.getItem(CURRENCY_KEY);
      return Object.hasOwn(CURRENCIES, saved || "") ? saved : "MYR";
    } catch {
      return "MYR"; // storage blocked (private mode, file://, etc.)
    }
  }

  function setCurrency(code) {
    if (!Object.hasOwn(CURRENCIES, code)) return false;
    settings.currency = code;
    try {
      localStorage.setItem(CURRENCY_KEY, code);
    } catch {
      /* not saved; the page still works */
    }
    return true;
  }

  const rate = () => CURRENCIES[settings.currency].rate;
  // Decimal places for the shown currency (0 for IDR, 2 for the rest)
  const decimals = () => CURRENCIES[settings.currency].decimals ?? 2;
  // Form limits are written for MYR-sized numbers; scale them up for currencies like IDR
  const amountLimit = (limit) => limit * Math.max(1, rate());
  // MYR -> the shown currency, as text for an input ("120.50", or "50000" for IDR)
  const toShownText = (amountInMyr) => (amountInMyr * rate()).toFixed(decimals());
  // A typed amount in the shown currency -> MYR
  const toMyr = (shown) => roundMoney(shown / rate());

  function money(amountInMyr, wholeNumber) {
    const { locale, display } = CURRENCIES[settings.currency];
    const digits = wholeNumber ? 0 : decimals();
    return new Intl.NumberFormat(locale, {
      style: "currency",
      currency: settings.currency,
      currencyDisplay: display || "symbol",
      minimumFractionDigits: digits,
      maximumFractionDigits: digits,
    }).format(amountInMyr * rate());
  }

  // For small spaces like the dashboard totals: 10 million or more in the shown currency
  // becomes "Rp 59.4M" so it fits; smaller amounts stay whole ("RM 15,636")
  function moneyShort(amountInMyr) {
    const shown = amountInMyr * rate();
    if (Math.abs(shown) < 1e7) return money(amountInMyr, true);
    const { locale, display } = CURRENCIES[settings.currency];
    return new Intl.NumberFormat(locale, {
      style: "currency",
      currency: settings.currency,
      currencyDisplay: display || "symbol",
      notation: "compact",
      maximumFractionDigits: 1,
    }).format(shown);
  }

  // A transaction amount with its sign: −RM 18.50, +RM 150.00, RM 600.00
  function signedMoney(transaction) {
    const { sign } = TX_TYPES[transaction.type];
    return `${sign < 0 ? "−" : sign > 0 ? "+" : ""}${money(transaction.amount)}`;
  }

  function compact(value) {
    return new Intl.NumberFormat(CURRENCIES[settings.currency].locale, {
      notation: "compact",
      maximumFractionDigits: 1,
    }).format(value);
  }

  // Quick-fill amounts for the add form, in the shown currency.
  // value = the number text added to the field; short = button text ("10.00", "10k");
  // label = with the symbol, for screen readers ("RM 10.00", "Rp 10k").
  function presetAmounts() {
    const symbol = currencySymbol();
    const values = CURRENCIES[settings.currency].presets || [10, 20, 50, 100];
    return values.map((amount) => {
      const short = amount >= 1000 && amount % 1000 === 0 ? `${amount / 1000}k` : amount.toFixed(decimals());
      return { value: amount.toFixed(decimals()), short, label: `${symbol} ${short}` };
    });
  }

  // Quick-fill buttons under an amount field; each tap adds its value (10 twice = 20).
  // Fires "input" so the page's own listeners (like clearing the error) run.
  // Labels follow the currency and re-render when the currency select changes.
  const presetRenders = [];
  function amountPresets(input) {
    const group = el("div", "amount-presets");
    group.setAttribute("role", "group");
    group.setAttribute("aria-label", "Quick amounts");
    input.after(group);

    function render() {
      group.replaceChildren(
        ...presetAmounts().map(({ value, short, label }) => {
          const button = el("button", "", short);
          button.type = "button";
          button.dataset.value = value;
          button.setAttribute("aria-label", `Add ${label}`);
          return button;
        }),
      );
    }

    group.addEventListener("click", (event) => {
      const button = event.target.closest("button[data-value]");
      if (!button) return;
      // Start from what's in the field; empty or unreadable text counts as 0
      const current = Number(input.value.trim().replace(/,/g, ""));
      const places = decimals();
      const factor = 10 ** places;
      const start = Number.isFinite(current) && current > 0 ? current : 0;
      input.value = (Math.round((start + Number(button.dataset.value)) * factor) / factor).toFixed(places);
      input.dispatchEvent(new Event("input", { bubbles: true }));
    });

    render();
    presetRenders.push(render);
  }

  function currencySymbol() {
    const { locale, display } = CURRENCIES[settings.currency];
    const part = new Intl.NumberFormat(locale, { style: "currency", currency: settings.currency, currencyDisplay: display || "symbol" })
      .formatToParts(0)
      .find((p) => p.type === "currency");
    return part ? part.value : settings.currency;
  }

  /* ---------- Transactions storage ---------- */
  const ID_PATTERN = /^[a-z0-9]{1,40}$/i;

  function isValidTransaction(t) {
    if (t === null || typeof t !== "object" || !Object.hasOwn(TX_TYPES, t.type)) return false;
    const fixed = TX_TYPES[t.type].category;
    return (
      typeof t.id === "string" && ID_PATTERN.test(t.id) &&
      typeof t.date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(t.date) &&
      t.date >= TRACK_START && t.date <= TODAY &&
      typeof t.description === "string" && t.description.trim().length > 0 && t.description.length <= 60 &&
      (fixed ? t.category === fixed : SPEND_CATEGORIES.includes(t.category)) &&
      typeof t.amount === "number" && Number.isFinite(t.amount) && t.amount > 0 && t.amount <= 1e7 &&
      (t.debtId === undefined || ((t.type === "debtPaid" || t.type === "collected") && typeof t.debtId === "string" && ID_PATTERN.test(t.debtId)))
    );
  }

  // Copy only known fields so nothing unexpected from storage is kept
  const clean = (t) => {
    const record = { id: t.id, date: t.date, description: t.description, type: t.type, amount: t.amount, category: t.category };
    if (t.debtId) record.debtId = t.debtId;
    return record;
  };

  function readList(key) {
    const raw = localStorage.getItem(key);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) throw new Error("not a list");
    return parsed;
  }

  /** Returns { list, warning }. Starts empty when nothing is saved. */
  function loadTransactions() {
    try {
      let stored = readList(STORAGE_KEY);
      if (!stored) {
        // One-time move of transactions added on the old dashboard
        const legacy = readList(LEGACY_KEY);
        if (!legacy) return { list: [], warning: "" };
        stored = legacy;
        localStorage.setItem(STORAGE_KEY, JSON.stringify(stored.filter(isValidTransaction).map(clean)));
        localStorage.removeItem(LEGACY_KEY);
      }
      const valid = stored.filter(isValidTransaction).map(clean);
      const warning = valid.length === stored.length ? "" : "Some saved transactions couldn't be read and were skipped.";
      return { list: valid, warning };
    } catch (error) {
      if (error && error.name === "SecurityError") {
        return { list: [], warning: "" }; // storage blocked: start empty
      }
      return { list: [], warning: "Your saved transactions couldn't be read." };
    }
  }

  function saveTransactions(list) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(list.map(clean)));
      return true;
    } catch {
      return false;
    }
  }

  const newId = () => `u${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

  /* ---------- Debts storage ---------- */
  const isMoney = (n, max) => typeof n === "number" && Number.isFinite(n) && n >= 0 && n <= max;

  function isValidDebt(d) {
    return (
      d !== null && typeof d === "object" &&
      typeof d.id === "string" && ID_PATTERN.test(d.id) &&
      Object.hasOwn(DEBT_DIRECTIONS, d.direction) &&
      typeof d.name === "string" && d.name.trim().length > 0 && d.name.length <= 40 &&
      isMoney(d.total, 1e8) && d.total > 0 &&
      isMoney(d.paidBefore, d.total) &&
      isMoney(d.monthly, d.total) &&
      typeof d.due === "string" && /^\d{4}-\d{2}-\d{2}$/.test(d.due) && d.due >= "2000-01-01" && d.due <= "2099-12-31"
    );
  }

  const cleanDebt = (d) => ({
    id: d.id, direction: d.direction, name: d.name, total: d.total, paidBefore: d.paidBefore, due: d.due, monthly: d.monthly,
  });

  /** Returns { list, warning }. Starts empty when nothing is saved. */
  function loadDebts() {
    try {
      const stored = readList(DEBTS_KEY);
      if (!stored) return { list: [], warning: "" };
      const valid = stored.filter(isValidDebt).map(cleanDebt);
      return { list: valid, warning: valid.length === stored.length ? "" : "Some saved debts couldn't be read and were skipped." };
    } catch (error) {
      if (error && error.name === "SecurityError") return { list: [], warning: "" };
      return { list: [], warning: "Your saved debts couldn't be read." };
    }
  }

  function saveDebts(list) {
    try {
      localStorage.setItem(DEBTS_KEY, JSON.stringify(list.map(cleanDebt)));
      return true;
    } catch {
      return false;
    }
  }

  /* ---------- Budgets storage ---------- */
  function cleanBudgets(raw) {
    if (raw === null || typeof raw !== "object" || Array.isArray(raw)) throw new Error("not an object");
    const result = {};
    let skipped = false;
    Object.entries(raw).forEach(([month, envelopes]) => {
      if (!/^\d{4}-\d{2}$/.test(month) || envelopes === null || typeof envelopes !== "object" || Array.isArray(envelopes)) {
        skipped = true;
        return;
      }
      result[month] = {};
      Object.entries(envelopes).forEach(([category, amount]) => {
        if (SPEND_CATEGORIES.includes(category) && isMoney(amount, 1e7)) result[month][category] = amount; // 0 = emptied by moving money
        else skipped = true;
      });
    });
    return { result, skipped };
  }

  /** Returns { budgets, warning }. Starts empty when nothing is saved. */
  function loadBudgets() {
    try {
      const raw = localStorage.getItem(BUDGETS_KEY);
      if (!raw) return { budgets: {}, warning: "" };
      const { result, skipped } = cleanBudgets(JSON.parse(raw));
      return { budgets: result, warning: skipped ? "Some saved budgets couldn't be read and were skipped." : "" };
    } catch (error) {
      if (error && error.name === "SecurityError") return { budgets: {}, warning: "" };
      return { budgets: {}, warning: "Your saved budgets couldn't be read." };
    }
  }

  function saveBudgets(budgets) {
    try {
      localStorage.setItem(BUDGETS_KEY, JSON.stringify(cleanBudgets(budgets).result));
      return true;
    } catch {
      return false;
    }
  }

  /** Paid, left and what's due next for one debt, from its linked transactions. */
  function debtStatus(debt, transactions) {
    const payments = transactions.filter((t) => t.debtId === debt.id);
    const paid = Math.min(roundMoney(debt.paidBefore + sum(payments, (t) => t.amount)), debt.total);
    const left = roundMoney(debt.total - paid);
    const late = left > 0 ? Math.max(daysBetween(debt.due, TODAY), 0) : 0;
    return { paid, left, payments, late, dueAmount: debt.monthly ? Math.min(debt.monthly, left) : left };
  }

  /** The two progress groups (Owed to me / I owe) shown on the dashboard and Debts page. */
  function renderDebtSummary(container, debts, transactions) {
    const groups = Object.entries(DEBT_DIRECTIONS).map(([direction, info]) => {
      const list = debts.filter((d) => d.direction === direction);
      const statuses = list.map((d) => ({ debt: d, ...debtStatus(d, transactions) }));
      const total = sum(list, (d) => d.total);
      const paid = sum(statuses, (s) => s.paid);
      const section = el("div", "debt-group");

      const heading = el("h3", "", info.label);
      const summary = direction === "owedToMe"
        ? `${money(paid, true)} of ${money(total, true)} back`
        : `${money(total - paid, true)} left`;
      heading.append(el("span", "num", list.length ? summary : "None"));

      const pct = total ? Math.round((paid / total) * 100) : 0;
      const bar = el("div", direction === "iOwe" ? "bar bar-owe" : "bar");
      bar.setAttribute("role", "img");
      bar.setAttribute("aria-label", `${pct}% paid back`);
      const done = el("span", "done");
      done.style.width = `${pct}%`;
      if (pct > 0) bar.append(done);
      if (pct < 100) bar.append(el("span", "left"));

      const people = el("ul", "people");
      statuses.forEach((s) => {
        const li = el("li");
        li.append(el("span", "who", s.debt.name));
        if (s.late > 0) li.append(el("small", "chip chip-danger", `${s.late} day${s.late === 1 ? "" : "s"} late`));
        li.append(el("small", "num", s.left > 0 ? `${money(s.left, true)} to go` : "Paid off"));
        people.append(li);
      });

      section.append(heading, bar, people);
      return section;
    });
    container.replaceChildren(...groups);
  }

  /* ---------- Totals ---------- */
  function flowTotals(list) {
    const totals = { in: 0, out: 0, saved: 0, spent: 0 };
    list.forEach((t) => {
      totals[TX_TYPES[t.type].flow] += t.amount;
      if (t.type === "spent") totals.spent += t.amount;
    });
    Object.keys(totals).forEach((k) => { totals[k] = roundMoney(totals[k]); });
    return totals;
  }

  /* ---------- Preferences (Settings page) ---------- */
  const PREF_KEYS = { theme: "ft-theme", motion: "ft-motion", name: "ft-name", lastBackup: "ft-last-backup", sidebar: "ft-sidebar", tour: "ft-tour" };
  const NAME_PATTERN = /^[\p{L}\p{M} .'-]{1,30}$/u;

  function getPref(name) {
    try {
      return localStorage.getItem(PREF_KEYS[name]) || "";
    } catch {
      return "";
    }
  }
  function setPref(name, value) {
    try {
      if (value) localStorage.setItem(PREF_KEYS[name], value);
      else localStorage.removeItem(PREF_KEYS[name]);
      return true;
    } catch {
      return false;
    }
  }
  const isValidName = (name) => NAME_PATTERN.test(name) && name.trim().length > 0;

  // "Sam Tan" -> "ST"; no saved name -> "You"
  function initials() {
    const name = getPref("name").trim();
    if (!isValidName(name)) return "You";
    const parts = name.split(/\s+/).filter(Boolean);
    return parts.slice(0, 2).map((p) => p[0].toUpperCase()).join("");
  }

  /* ---------- Backup ---------- */
  const BACKUP_APP = "finance-tracker";
  const BACKUP_VERSION = 1;
  const BACKUP_MAX_BYTES = 2 * 1024 * 1024;

  function buildBackup(transactions, debts, budgets) {
    return {
      app: BACKUP_APP,
      version: BACKUP_VERSION,
      exportedAt: new Date().toISOString(),
      transactions: transactions.map(clean),
      debts: debts.map(cleanDebt),
      budgets: cleanBudgets(budgets).result,
      currency: settings.currency,
    };
  }

  /** Checks a backup file's text. Returns { transactions, debts, budgets, currency, skipped } or throws with a message for the user. */
  function parseBackup(text) {
    let data;
    try {
      data = JSON.parse(text);
    } catch {
      throw new Error("This file isn't a Finance Tracker backup (it isn't valid JSON).");
    }
    if (!data || typeof data !== "object" || data.app !== BACKUP_APP) throw new Error("This file isn't a Finance Tracker backup.");
    if (data.version !== BACKUP_VERSION) throw new Error("This backup was made by a different version of Finance Tracker.");
    if (!Array.isArray(data.transactions) || !Array.isArray(data.debts)) throw new Error("This backup is missing its transactions or debts.");
    if (data.transactions.length > 50000 || data.debts.length > 1000) throw new Error("This backup is too large to restore.");

    const transactions = data.transactions.filter(isValidTransaction).map(clean);
    const debts = data.debts.filter(isValidDebt).map(cleanDebt);
    let budgets = {};
    let budgetSkipped = false;
    try {
      ({ result: budgets, skipped: budgetSkipped } = cleanBudgets(data.budgets));
    } catch {
      budgetSkipped = data.budgets !== undefined;
    }
    const skipped = data.transactions.length - transactions.length + data.debts.length - debts.length + (budgetSkipped ? 1 : 0);
    const currency = Object.hasOwn(CURRENCIES, data.currency || "") ? data.currency : "";
    return { transactions, debts, budgets, currency, skipped };
  }

  /** Saves all three lists at once. Returns false if the browser blocked saving. */
  function saveAll({ transactions, debts, budgets }) {
    return saveTransactions(transactions) && saveDebts(debts) && saveBudgets(budgets);
  }

  /** Forgets saved data so every page starts empty again. */
  function resetData() {
    try {
      [STORAGE_KEY, DEBTS_KEY, BUDGETS_KEY, LEGACY_KEY].forEach((key) => localStorage.removeItem(key));
      return true;
    } catch {
      return false;
    }
  }

  /* ---------- Page chrome ---------- */
  function renderSidebar(currentId) {
    const items = NAV.map((item) => {
      const li = el("li");
      const disabled = !item.href;
      const link = el(disabled ? "span" : "a", "nav-item");
      if (disabled) {
        link.setAttribute("aria-disabled", "true");
        link.title = `${item.label} is coming soon`;
      } else {
        link.href = item.href;
        if (item.id === currentId) link.setAttribute("aria-current", "page");
      }
      link.append(icon(item.icon), el("span", "", item.label));
      if (disabled) link.append(el("small", "soon", "Soon"));
      li.append(link);
      return li;
    });
    $("nav-list").replaceChildren(...items);
    renderBarTools();
    initTour();
  }

  /* Right end of the top bar: light / dark switch and the avatar, which opens Settings.
     (The bar replaced the old collapsible sidebar, so there is nothing left to collapse.) */
  function renderBarTools() {
    const bar = document.querySelector(".sidebar");
    if (!bar || bar.querySelector(".bar-tools")) return;
    const tools = el("div", "bar-tools");

    const theme = el("button", "icon-btn theme-toggle");
    theme.type = "button";
    const moon = icon("i-moon");
    moon.classList.add("i-moon");
    const sun = icon("i-sun");
    sun.classList.add("i-sun");
    theme.append(moon, sun);
    const syncTheme = () => {
      const dark = document.documentElement.dataset.theme !== "light";
      theme.setAttribute("aria-label", dark ? "Switch to light theme" : "Switch to dark theme");
      theme.title = theme.getAttribute("aria-label");
    };
    theme.addEventListener("click", () => {
      const next = document.documentElement.dataset.theme === "light" ? "dark" : "light";
      if (setPref("theme", next) && window.FTTheme) window.FTTheme.apply();
      else document.documentElement.dataset.theme = next; // saving blocked: this visit only
      syncTheme();
      document.dispatchEvent(new CustomEvent("ft-theme-change"));
    });
    window.addEventListener("storage", (event) => {
      if (event.key === PREF_KEYS.theme || event.key === null) syncTheme();
    });
    syncTheme();

    // Pages ship a placeholder avatar in their header; it moves up here as a link
    document.querySelectorAll(".top .avatar").forEach((old) => old.remove());
    const avatar = el("a", "avatar", initials());
    avatar.href = "settings.html";
    avatar.setAttribute("aria-label", "Settings and your name");
    avatar.title = "Settings";

    tools.append(theme, avatar);
    bar.append(tools);
  }

  /* ---------- First-visit tutorial ----------
     A short step-by-step pop-up the first time someone opens any app page. Finishing,
     skipping or pressing Esc all mark it seen ("ft-tour"); Settings > General can show it again. */
  const TOUR_STEPS = [
    { icon: "i-logo", title: "Welcome to Finance Tracker", text: "Here's a quick look at where everything is. It takes less than a minute, and you can skip it any time." },
    { nav: "dashboard", title: "See your month at a glance", text: "The Dashboard shows what you spent and saved, where your money went, and who owes what." },
    { nav: "transactions", title: "Record money in and out", text: "Add spending, income and savings in Transactions. Search or filter any entry later." },
    { nav: "budgets", title: "Plan what you'll spend", text: "Set a monthly envelope for each category in Budgets and watch how much is left." },
    { nav: "debts", title: "Keep track of debts", text: "Note who owes you and what you owe. Anything past its due date turns red in Debts." },
    { nav: "review", title: "Look back each month", text: "Monthly review compares a month with the one before, so you can see what changed." },
    { nav: "settings", title: "Your data stays with you", text: "Everything is saved in this browser only. Download a backup, change the theme or turn animations on in Settings." },
  ];
  let tourDialog = null;

  function tourSeen() {
    if (getPref("tour") === "done") return true;
    try {
      return sessionStorage.getItem(PREF_KEYS.tour) === "done"; // fallback when saving was blocked
    } catch {
      return false;
    }
  }

  function markTourSeen() {
    if (setPref("tour", "done")) return;
    try {
      sessionStorage.setItem(PREF_KEYS.tour, "done");
    } catch {
      /* storage blocked: the tour may show again next visit */
    }
  }

  function initTour() {
    if (tourSeen()) return;
    // Let the page's entrance play first, and never stack on top of another open dialog
    setTimeout(() => {
      if (!tourSeen() && !document.querySelector("dialog[open]")) startTour();
    }, 900);
  }

  function buildTour() {
    const dialog = el("dialog", "tour");
    dialog.setAttribute("aria-labelledby", "tour-title");
    dialog.setAttribute("aria-describedby", "tour-text");

    const badge = el("span", "tour-icon");
    const count = el("small", "tour-count");
    const top = el("div", "tour-top");
    top.append(badge, count);

    const title = el("h2", "");
    title.id = "tour-title";
    const text = el("p", "");
    text.id = "tour-text";
    const where = el("small", "tour-where");
    const body = el("div", "tour-body");
    body.append(top, title, text, where);

    const dots = el("ol", "tour-dots");
    dots.setAttribute("aria-hidden", "true");
    dots.append(...TOUR_STEPS.map(() => el("li")));

    const skip = el("button", "btn btn-ghost tour-skip", "Skip tour");
    const back = el("button", "btn btn-ghost", "Back");
    const next = el("button", "btn btn-primary", "Next");
    [skip, back, next].forEach((button) => { button.type = "button"; });
    const actions = el("div", "tour-actions");
    actions.append(skip, back, next);

    dialog.append(body, dots, actions);
    document.body.append(dialog);

    let step = 0;
    const show = (index) => {
      step = Math.max(0, Math.min(TOUR_STEPS.length - 1, index));
      const item = TOUR_STEPS[step];
      const page = item.nav ? NAV.find((entry) => entry.id === item.nav) : null;
      badge.replaceChildren(icon(page ? page.icon : item.icon));
      count.textContent = `Step ${step + 1} of ${TOUR_STEPS.length}`;
      title.textContent = item.title;
      text.textContent = item.text;
      where.hidden = !page;
      if (page) where.replaceChildren(icon(page.icon), document.createTextNode(`In the menu: ${page.label}`));
      [...dots.children].forEach((dot, i) => dot.classList.toggle("is-current", i === step));
      back.hidden = step === 0;
      const last = step === TOUR_STEPS.length - 1;
      next.textContent = last ? "Start tracking" : "Next";
      skip.hidden = last;
      // Restart the small slide-in for each new step
      body.classList.remove("is-changing");
      void body.offsetWidth;
      body.classList.add("is-changing");
    };

    const finish = () => {
      markTourSeen();
      if (dialog.open) dialog.close();
    };
    next.addEventListener("click", () => {
      if (step === TOUR_STEPS.length - 1) finish();
      else show(step + 1);
    });
    back.addEventListener("click", () => show(step - 1));
    skip.addEventListener("click", finish);
    dialog.addEventListener("close", markTourSeen); // Esc closes it too
    dialog.addEventListener("keydown", (event) => {
      if (event.target.closest("button") && (event.key === "Enter" || event.key === " ")) return;
      if (event.key === "ArrowRight" && step < TOUR_STEPS.length - 1) show(step + 1);
      if (event.key === "ArrowLeft" && step > 0) show(step - 1);
    });

    return {
      open() {
        show(0);
        dialog.showModal();
        next.focus();
      },
    };
  }

  /** Opens the tutorial from the first step (first visit, or Settings > Show tour). */
  function startTour() {
    if (!tourDialog) tourDialog = buildTour();
    tourDialog.open();
  }

  function initCurrencySelect(select, onChange) {
    select.replaceChildren(
      ...Object.keys(CURRENCIES).map((code) => {
        const option = el("option", "", code);
        option.value = code;
        return option;
      }),
    );
    select.value = settings.currency;
    select.addEventListener("change", () => {
      if (!setCurrency(select.value)) return;
      presetRenders.forEach((render) => render());
      onChange();
    });
  }

  function showNotice(message) {
    $("notice-text").textContent = message;
    $("notice").hidden = false;
  }

  let toastTimer;
  let toastAction = null;
  /** Shows a short message; pass { label, onClick } for an action such as Undo. */
  function showToast(message, action) {
    const toast = $("toast");
    const button = $("toast-action");
    $("toast-text").textContent = message;
    toastAction = action ? action.onClick : null;
    button.hidden = !action;
    if (action) button.textContent = action.label;
    toast.classList.add("is-visible");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(hideToast, action ? 6000 : 3200);
  }

  function hideToast() {
    $("toast").classList.remove("is-visible");
    toastAction = null;
  }

  function initToast() {
    $("toast-action").addEventListener("click", () => {
      const run = toastAction;
      hideToast();
      if (run) run();
    });
  }

  return {
    TODAY, TRACK_START, CURRENCIES, SPEND_CATEGORIES, TX_TYPES, DEBT_DIRECTIONS,
    $, el, svgEl, icon, roundMoney, sum,
    dayMonth, weekdayDate, monthShort, monthLong, daysBetween, addDays, addMonth, trackedMonths,
    settings, rate, decimals, amountLimit, toShownText, toMyr, money, moneyShort, signedMoney, compact, currencySymbol, presetAmounts, amountPresets,
    isValidTransaction, loadTransactions, saveTransactions, newId, flowTotals,
    isValidDebt, loadDebts, saveDebts, debtStatus, renderDebtSummary, loadBudgets, saveBudgets,
    injectSprite, renderSidebar, startTour, initCurrencySelect, showNotice, showToast, initToast,
    BACKUP_MAX_BYTES, getPref, setPref, isValidName, initials, buildBackup, parseBackup, saveAll, resetData,
  };
})();
