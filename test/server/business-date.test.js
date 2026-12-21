'use strict';

// The stub must stamp postings with the same business date as core-banking (BankDates.businessDate).
var assert = require('assert');
var store = require('../../mock-server/store');

var cases = [
  ['2026-12-21T21:22:00Z', '2026-12-21'], // 16:22 ET
  ['2026-12-22T00:59:59Z', '2026-12-21'], // 19:59 ET
  ['2026-12-22T01:00:00Z', '2026-12-22'], // 20:00 ET cut-off
  ['2026-12-22T04:59:59Z', '2026-12-22'], // 23:59 ET
  ['2026-12-22T05:00:00Z', '2026-12-22'], // 00:00 ET
  ['2026-07-02T00:00:00Z', '2026-07-02'] // 20:00 EDT
];

cases.forEach(function (c) {
  assert.strictEqual(store.businessDate(new Date(c[0])), c[1], 'business date at ' + c[0]);
});

// eslint-disable-next-line no-console
console.log('server: ' + cases.length + ' business-date checks passed');
