(function () {
  'use strict';

  angular.module('boaTeller.core')
    .filter('maskAccount', maskAccount)
    .filter('money', money)
    .filter('highlight', highlight)
    .filter('nyTime', nyTime);

  maskAccount.$inject = ['AccountNumbers'];
  function maskAccount(AccountNumbers) {
    return function (value) {
      return AccountNumbers.mask(value);
    };
  }

  // "1234.5" -> "$1,234.50", "-42.18" -> "-$42.18"
  function money() {
    return function (value) {
      if (value === null || value === undefined || value === '') {
        return '';
      }
      var n = parseFloat(value);
      if (isNaN(n)) {
        return '';
      }
      var parts = Math.abs(n).toFixed(2).split('.');
      parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ',');
      return (n < 0 ? '-' : '') + '$' + parts.join('.');
    };
  }

  var HTML_ENTITIES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', '\'': '&#39;' };
  function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, function (ch) {
      return HTML_ENTITIES[ch];
    });
  }

  // Wraps search-term matches in <mark> for the transaction search results grid.
  // Descriptions carry customer-written memos: every piece of text is HTML-encoded before it is
  // trusted, so <mark> is the only markup this filter can emit.
  highlight.$inject = ['$sce'];
  function highlight($sce) {
    return function (text, term) {
      if (text === null || text === undefined || text === '') {
        return '';
      }
      text = String(text);
      if (!term) {
        return $sce.trustAsHtml(escapeHtml(text));
      }
      var pattern = new RegExp(String(term).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi');
      var html = '';
      var last = 0;
      text.replace(pattern, function (match, offset) {
        html += escapeHtml(text.slice(last, offset)) + '<mark>' + escapeHtml(match) + '</mark>';
        last = offset + match.length;
        return match;
      });
      return $sce.trustAsHtml(html + escapeHtml(text.slice(last)));
    };
  }

  function nyTime() {
    return function (value, format) {
      return value ? moment(value, moment.ISO_8601).format(format || 'MM/DD/YYYY h:mm A') : '';
    };
  }
})();
