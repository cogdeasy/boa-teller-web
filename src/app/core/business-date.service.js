(function () {
  'use strict';

  /**
   * The bank's business date, as core-banking computes it (BankDates.businessDate): the calendar date in
   * America/New_York, rolling to the next day at the 20:00 ET end-of-day cut-off. Never the workstation's
   * local date: branches west of Eastern time are still on the previous calendar day late in the evening.
   */
  angular.module('boaTeller.core')
    .factory('BusinessDate', BusinessDate);

  var BANK_TZ = 'America/New_York';
  var EOD_CUTOFF_HOUR = 20;
  var DAY_MS = 86400000;

  function BusinessDate() {
    var fmt = new Intl.DateTimeFormat('en-US', {
      timeZone: BANK_TZ, hour12: false, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit'
    });

    // Midnight UTC of the business date; only ever used for day arithmetic and formatting in UTC.
    function businessDay(now) {
      var parts = {};
      fmt.formatToParts(now || new Date()).forEach(function (p) { parts[p.type] = p.value; });
      var day = Date.UTC(Number(parts.year), Number(parts.month) - 1, Number(parts.day));
      return Number(parts.hour) % 24 >= EOD_CUTOFF_HOUR ? day + DAY_MS : day;
    }

    function plusDays(days, now) {
      return new Date(businessDay(now) + days * DAY_MS).toISOString().slice(0, 10);
    }

    return {
      /** Current business date as "yyyy-MM-dd". */
      today: function (now) { return plusDays(0, now); },
      /** Business date offset by a number of calendar days (negative for the past) as "yyyy-MM-dd". */
      plusDays: plusDays
    };
  }
})();
