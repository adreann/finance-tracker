// Run: node --test tests/receipt-parse.test.js
const test = require("node:test");
const assert = require("node:assert/strict");
const { parseReceipt, checkTotals, findDate } = require("../finance/receipt-parse.js");

test("supermarket receipt", () => {
  const { looksLikeReceipt, fields, unsure } = parseReceipt(`
    JAYA GROCER
    Lot 12, Jalan Ampang, 50450 Kuala Lumpur
    Tel: 03-2161 0000
    Receipt No: JG-004512
    Date: 14/12/2026  Time: 06:45 PM
    2 x Fresh Milk 1L        13.80
    Bread Gardenia           4.50
    Eggs Grade A 10s         7.20
    SUBTOTAL                 25.50
    Discount                 -1.50
    SST 6%                   1.44
    TOTAL                    25.44
    VISA ****1234            25.44
    Thank you, come again!
  `);
  assert.equal(looksLikeReceipt, true);
  assert.equal(fields.merchant, "JAYA GROCER");
  assert.equal(fields.date, "2026-12-14");
  assert.equal(fields.time, "18:45");
  assert.equal(fields.number, "JG-004512");
  assert.equal(fields.category, "Groceries");
  assert.equal(fields.payment, "Visa");
  assert.equal(fields.total, 25.44);
  assert.equal(fields.subtotal, 25.5);
  assert.equal(fields.discount, 1.5);
  assert.equal(fields.tax, 1.44);
  assert.deepEqual(fields.items, [
    { description: "Fresh Milk 1L", qty: 2, price: 6.9 },
    { description: "Bread Gardenia", qty: 1, price: 4.5 },
    { description: "Eggs Grade A 10s", qty: 1, price: 7.2 },
  ]);
  assert.deepEqual(unsure, []);
  assert.deepEqual(checkTotals(fields), { itemsSum: 25.5, expected: 25.44, itemsMatch: true, totalMatches: true });
});

test("petrol receipt without a subtotal", () => {
  const { fields, unsure } = parseReceipt(`
    PETRONAS SS2
    Invoice #: 88213
    12 Dec 2026 08:12
    RON95 22.10L @ 2.05    45.31
    Total Amount RM 45.31
    Cash 50.00
    Change 4.69
  `);
  assert.equal(fields.merchant, "PETRONAS SS2");
  assert.equal(fields.date, "2026-12-12");
  assert.equal(fields.category, "Transport");
  assert.equal(fields.total, 45.31);
  assert.equal(fields.payment, "Cash");
  assert.ok(unsure.includes("subtotal"));
});

test("restaurant with service charge and no labelled total uses the largest amount", () => {
  const { fields, unsure } = parseReceipt(`
    Restoran Nasi Kandar Line Clear
    Nasi Kandar Ayam   12.00
    Teh Tarik           3.20
    Service Charge 10%  1.52
    16.72
  `);
  assert.equal(fields.category, "Dining out");
  assert.equal(fields.total, 16.72);
  assert.equal(fields.tax, 1.52);
  assert.ok(unsure.includes("total"));
  assert.ok(unsure.includes("date"));
});

test("text that isn't a receipt", () => {
  assert.equal(parseReceipt("Hello world, a photo of a cat").looksLikeReceipt, false);
  assert.equal(parseReceipt("").looksLikeReceipt, false);
});

test("dates", () => {
  assert.deepEqual(findDate("03/04/2026"), { value: "2026-04-03", sure: false }); // day first, but ambiguous
  assert.deepEqual(findDate("25/12/26"), { value: "2026-12-25", sure: true });
  assert.deepEqual(findDate("2026-12-01 10:00"), { value: "2026-12-01", sure: true });
  assert.deepEqual(findDate("Dec 5, 2026"), { value: "2026-12-05", sure: true });
  assert.deepEqual(findDate("31/02/2026"), { value: "", sure: false });
});

test("totals that don't add up are flagged", () => {
  const result = checkTotals({ items: [{ qty: 1, price: 10 }], subtotal: 10, discount: 0, tax: 0.6, total: 12 });
  assert.equal(result.totalMatches, false);
  assert.equal(result.itemsMatch, true);
});
