/* Receipt text -> fields. Pure (no DOM), so it also runs under Node for tests.
   Input: the text OCR read from a receipt photo. Output: the fields it could find,
   with `unsure` listing the ones a person should check before saving.
   Exposes window.FTReceipt in the browser, module.exports under Node. */
(function (root) {
  "use strict";

  // Spending categories match FT.SPEND_CATEGORIES. Words in the merchant name count
  // three times as much as words elsewhere on the receipt.
  const CATEGORY_WORDS = {
    "Dining out": ["restaurant", "restoran", "cafe", "café", "coffee", "kopi", "kopitiam", "mamak", "kitchen", "burger", "pizza", "kfc", "mcdonald", "starbucks", "nasi", "mee", "bakery", "bistro", "grill", "sushi", "boba", "dining", "food", "bubble tea", "chicken", "latte", "teh"],
    Groceries: ["supermarket", "hypermarket", "grocer", "grocery", "mart", "market", "aeon", "tesco", "lotus", "giant", "mydin", "speedmart", "village grocer", "jaya grocer", "econsave", "fresh", "minimarket", "7-eleven", "family mart", "familymart"],
    Transport: ["petrol", "petronas", "shell", "caltex", "bhp", "petron", "fuel", "diesel", "ron95", "ron97", "ron 95", "ron 97", "parking", "toll", "grab", "taxi", "lrt", "mrt", "rapidkl", "ktm", "bus", "train", "e-hailing"],
    Health: ["pharmacy", "farmasi", "clinic", "klinik", "hospital", "guardian", "watsons", "caring", "dental", "medical", "medicine", "ubat", "doctor"],
    Shopping: ["electronics", "electrical", "mall", "fashion", "uniqlo", "h&m", "ikea", "apparel", "shoes", "harvey norman", "senheng", "courts", "machines", "switch", "mr diy", "daiso", "boutique", "store", "shop"],
    Utilities: ["tnb", "tenaga", "electricity", "water bill", "air selangor", "syabas", "unifi", "maxis", "celcom", "digi", "u mobile", "internet", "broadband", "postpaid", "prepaid reload"],
    Housing: ["rent", "rental", "sewa", "property", "management fee", "maintenance fee", "mortgage"],
  };

  const PAYMENT_WORDS = [
    [/\bvisa\b/i, "Visa"],
    [/\bmaster\s*card\b|\bmastercard\b/i, "Mastercard"],
    [/\bamex\b|american express/i, "Amex"],
    [/touch\s*'?\s*n\s*'?\s*go|\btng\b/i, "Touch 'n Go"],
    [/grab\s*pay/i, "GrabPay"],
    [/\bboost\b/i, "Boost"],
    [/duit\s*now/i, "DuitNow"],
    [/apple\s*pay/i, "Apple Pay"],
    [/google\s*pay/i, "Google Pay"],
    [/e-?\s*wallet/i, "E-wallet"],
    [/\bdebit\b/i, "Debit card"],
    [/\bcredit\s*card\b|\bcredit\b/i, "Credit card"],
    [/\bcard\b/i, "Card"],
    [/\bcash\b|\btunai\b/i, "Cash"],
  ];

  const MONTHS = { jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6, jul: 7, aug: 8, sep: 9, sept: 9, oct: 10, nov: 11, dec: 12 };

  // Money on a receipt line: "12.90", "1,234.50", "RM 12.90", "-3.00", "12,90" (comma cents)
  const AMOUNT = /(-)?(?:rm|myr|usd|eur|gbp|idr|rp|\$|€|£)?\s?(\d{1,3}(?:,\d{3})+(?:\.\d{2})|\d+[.,]\d{2})(?!\d)/gi;

  const LINE_WORDS = {
    total: /\b(grand\s*total|total\s*(?:amount|due|payable|sales|rm|incl\.?\s*\w*)?|amount\s*(?:due|payable)|jumlah(?:\s*besar)?|nett?\s*(?:total|amount)|balance\s*due|to\s*pay)\b/i,
    notTotal: /sub\s*-?\s*total|total\s*(?:qty|quantity|items?|savings?|discount|disc|tax|sst|gst|excl)|before\s*tax|rounding/i,
    subtotal: /\bsub\s*-?\s*total\b|\btotal\s*(?:before|excl\.?)\s*(?:tax|sst|gst)\b/i,
    tax: /\b(sst|gst|vat|tax|service\s*tax|service\s*charge|cukai)\b/i,
    discount: /\b(discount|disc\.?|savings?|promo(?:tion)?|voucher|coupon|member\s*price|less)\b/i,
    change: /\b(change|baki|tendered|cash\s*paid|paid|payment|tunai|card\s*no|approval|auth)\b/i,
    rounding: /\bround(?:ing|ed)?\b/i,
    noise: /\b(tel|phone|fax|www\.|http|e-?mail|gst\s*(?:id|reg)|sst\s*(?:id|reg|no)|reg(?:istration)?\.?\s*no|company\s*no|thank|welcome|terima\s*kasih|address|jalan|jln|taman|lot\s|no\.\s*\d|\d{5}\s+[a-z])/i,
  };

  const toNumber = (text) => {
    // "1,234.50" -> 1234.5 ; "12,90" (comma as decimal mark) -> 12.9
    const cleaned = /^\d+,\d{2}$/.test(text) ? text.replace(",", ".") : text.replace(/,/g, "");
    return Number(cleaned);
  };
  const cents = (n) => Math.round(n * 100) / 100;

  function amountsIn(line) {
    const found = [];
    for (const match of line.matchAll(AMOUNT)) {
      const value = toNumber(match[2]);
      if (Number.isFinite(value)) found.push({ value: match[1] ? -value : value, index: match.index, text: match[0] });
    }
    return found;
  }
  const lastAmount = (line) => {
    const list = amountsIn(line);
    return list.length ? list[list.length - 1] : null;
  };

  function validDate(y, m, d) {
    if (y < 100) y += 2000;
    const date = new Date(Date.UTC(y, m - 1, d));
    if (date.getUTCFullYear() !== y || date.getUTCMonth() !== m - 1 || date.getUTCDate() !== d) return "";
    return `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
  }

  // Malaysian and British receipts write day first, so 03/04/2026 is 3 April
  function findDate(text) {
    let match = text.match(/\b(20\d{2})[-/.](\d{1,2})[-/.](\d{1,2})\b/);
    if (match) {
      const iso = validDate(+match[1], +match[2], +match[3]);
      if (iso) return { value: iso, sure: true };
    }
    match = text.match(/\b(\d{1,2})[-/.](\d{1,2})[-/.](\d{2}|\d{4})\b/);
    if (match) {
      let [a, b] = [+match[1], +match[2]];
      const sure = a > 12 || b > 12 || a === b;
      if (b > 12 && a <= 12) [a, b] = [b, a]; // month first, e.g. 12/25/2026
      const iso = validDate(+match[3], b, a);
      if (iso) return { value: iso, sure };
    }
    match = text.match(/\b(\d{1,2})\s*[-/ ]?\s*(jan|feb|mar|apr|may|jun|jul|aug|sept?|oct|nov|dec)[a-z]*\.?\s*[-/ ,]?\s*(\d{2,4})\b/i);
    if (match) {
      const iso = validDate(+match[3], MONTHS[match[2].toLowerCase()], +match[1]);
      if (iso) return { value: iso, sure: true };
    }
    match = text.match(/\b(jan|feb|mar|apr|may|jun|jul|aug|sept?|oct|nov|dec)[a-z]*\.?\s+(\d{1,2}),?\s+(\d{4})\b/i);
    if (match) {
      const iso = validDate(+match[3], MONTHS[match[1].toLowerCase()], +match[2]);
      if (iso) return { value: iso, sure: true };
    }
    return { value: "", sure: false };
  }

  function findTime(text) {
    const match = text.match(/\b([01]?\d|2[0-3])[:.]([0-5]\d)(?:[:.][0-5]\d)?\s*(am|pm)?\b/i);
    if (!match) return "";
    let hour = +match[1];
    const half = (match[3] || "").toLowerCase();
    if (half === "pm" && hour < 12) hour += 12;
    if (half === "am" && hour === 12) hour = 0;
    return `${String(hour).padStart(2, "0")}:${match[2]}`;
  }

  function findNumber(lines) {
    const label = /\b(receipt|rcpt|invoice|inv|bill|trans(?:action)?|txn|order|ref(?:erence)?|doc(?:ument)?|slip|cheque|chk|tax\s*invoice)\b\.?\s*(?:no\.?|num(?:ber)?|#|id)?\s*[:#.]?\s*([A-Z0-9][A-Z0-9\-/]{2,29})/i;
    for (const line of lines) {
      const match = line.match(label);
      // Needs at least one digit, so "Receipt: Thank you" isn't taken as a number
      if (match && /\d/.test(match[2])) return match[2];
    }
    return "";
  }

  function findMerchant(lines) {
    for (const line of lines.slice(0, 6)) {
      const letters = (line.match(/\p{L}/gu) || []).length;
      if (letters < 3 || letters < line.length * 0.5) continue;
      if (LINE_WORDS.noise.test(line) || /\b(receipt|tax\s*invoice|invoice|cash\s*sale|official|copy|order)\b/i.test(line)) continue;
      if (amountsIn(line).length || findDate(line).value) continue;
      return line.replace(/[^\p{L}\p{N} &'.,()-]/gu, "").replace(/\s+/g, " ").trim().slice(0, 60);
    }
    return "";
  }

  function suggestCategory(merchant, text) {
    const scores = {};
    const lowerMerchant = merchant.toLowerCase();
    const lowerText = text.toLowerCase();
    for (const [category, words] of Object.entries(CATEGORY_WORDS)) {
      scores[category] = words.reduce((score, word) => {
        const pattern = new RegExp(`(^|[^a-z])${word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}([^a-z]|$)`);
        return score + (pattern.test(lowerMerchant) ? 3 : 0) + (pattern.test(lowerText) ? 1 : 0);
      }, 0);
    }
    const [best, score] = Object.entries(scores).sort((a, b) => b[1] - a[1])[0];
    return score > 0 ? { value: best, sure: score >= 3 } : { value: "Other", sure: false };
  }

  function findPayment(text) {
    for (const [pattern, label] of PAYMENT_WORDS) if (pattern.test(text)) return label;
    return "";
  }

  // The line whose amount is taken for a summary row (total, tax...), searching from the bottom
  function summaryLine(lines, test, skip) {
    for (let i = lines.length - 1; i >= 0; i--) {
      const line = lines[i];
      if (!test.test(line) || (skip && skip.test(line))) continue;
      const amount = lastAmount(line) || (lines[i + 1] && !/\p{L}{3}/u.test(lines[i + 1]) ? lastAmount(lines[i + 1]) : null);
      if (amount) return { index: i, value: Math.abs(amount.value) };
    }
    return null;
  }

  // Item rows: a description followed by a line amount, above the totals
  function findItems(lines, endIndex) {
    const items = [];
    for (const line of lines.slice(0, endIndex)) {
      const amounts = amountsIn(line);
      if (!amounts.length) continue;
      if ([LINE_WORDS.total, LINE_WORDS.subtotal, LINE_WORDS.tax, LINE_WORDS.discount, LINE_WORDS.change, LINE_WORDS.rounding, LINE_WORDS.noise].some((re) => re.test(line))) continue;
      const lineTotal = amounts[amounts.length - 1].value;
      if (lineTotal <= 0) continue;
      let description = line.slice(0, amounts[0].index);
      let qty = 1;
      // "2 x 3.50", "2 @ 3.50", "2X" or a leading "2 " before the name
      const times = line.match(/\b(\d{1,3})\s*[x@×]\s*(?:rm\s?)?\d/i) || description.match(/^\s*(\d{1,3})\s*[x×]?\s+(?=\p{L})/u);
      if (times) {
        qty = +times[1] || 1;
        description = description.replace(/^\s*\d{1,3}\s*[x×]?\s+/u, "").replace(/\b\d{1,3}\s*[x@×]\s*$/i, "");
      }
      description = description.replace(/[^\p{L}\p{N} &'.,()/%-]/gu, "").replace(/\s+/g, " ").trim();
      if ((description.match(/\p{L}/gu) || []).length < 2) continue;
      items.push({ description: description.slice(0, 120), qty, price: cents(lineTotal / qty) });
      if (items.length >= 200) break;
    }
    return items;
  }

  /**
   * Reads a receipt's OCR text. Returns { looksLikeReceipt, fields, unsure } where
   * unsure is a list of field names that are missing or guessed.
   */
  function parseReceipt(text) {
    const lines = String(text || "")
      .split(/\r?\n/)
      .map((line) => line.replace(/\s+/g, " ").trim())
      .filter((line) => line.length > 1);
    const joined = lines.join("\n");
    const allAmounts = lines.flatMap(amountsIn).filter((a) => a.value > 0);

    const totalLine = summaryLine(lines, LINE_WORDS.total, LINE_WORDS.notTotal);
    const subtotalLine = summaryLine(lines, LINE_WORDS.subtotal);
    const taxLine = summaryLine(lines, LINE_WORDS.tax, /\b(?:id|reg|no\.?)\b|incl/i);
    const discountLine = summaryLine(lines, LINE_WORDS.discount);

    // No labelled total: the largest amount on the receipt is the best guess
    const largest = allAmounts.reduce((max, a) => Math.max(max, a.value), 0);
    const total = totalLine ? totalLine.value : largest;
    const firstSummary = Math.min(...[totalLine, subtotalLine, taxLine, discountLine].filter(Boolean).map((l) => l.index), lines.length);
    const items = findItems(lines, firstSummary);

    const merchant = findMerchant(lines);
    const date = findDate(joined);
    const category = suggestCategory(merchant, joined);
    const fields = {
      merchant,
      date: date.value,
      time: findTime(joined),
      number: findNumber(lines),
      category: category.value,
      payment: findPayment(joined),
      items,
      subtotal: subtotalLine ? subtotalLine.value : cents(items.reduce((s, i) => s + i.qty * i.price, 0)),
      tax: taxLine ? taxLine.value : 0,
      discount: discountLine ? discountLine.value : 0,
      total: cents(total),
    };

    const unsure = [];
    if (!merchant) unsure.push("merchant");
    if (!date.sure) unsure.push("date");
    if (!category.sure) unsure.push("category");
    if (!totalLine) unsure.push("total");
    if (!subtotalLine) unsure.push("subtotal");
    if (!items.length) unsure.push("items");
    const looksLikeReceipt = allAmounts.length > 0 && (Boolean(totalLine) || allAmounts.length >= 2) && joined.length >= 20;
    return { looksLikeReceipt, fields, unsure };
  }

  /** Subtotal - discount + tax should match the total, and the items the subtotal (to 5 sen, for rounding). */
  function checkTotals({ items, subtotal, discount, tax, total }) {
    const itemsSum = cents(items.reduce((s, i) => s + i.qty * i.price, 0));
    const expected = cents(subtotal - discount + tax);
    return {
      itemsSum,
      expected,
      itemsMatch: !items.length || Math.abs(itemsSum - subtotal) <= 0.05,
      totalMatches: Math.abs(expected - total) <= 0.05,
    };
  }

  const api = { parseReceipt, checkTotals, suggestCategory, findDate };
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.FTReceipt = api;
})(typeof window === "undefined" ? globalThis : window);
