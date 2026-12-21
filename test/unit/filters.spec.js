describe('filters', function () {
  'use strict';

  var $filter;

  beforeEach(module('boaTeller.core'));
  beforeEach(inject(function (_$filter_) {
    $filter = _$filter_;
  }));

  it('formats contract amounts as US dollars', function () {
    var money = $filter('money');
    expect(money('4812.33')).toBe('$4,812.33');
    expect(money('-42.18')).toBe('-$42.18');
    expect(money('0.00')).toBe('$0.00');
    expect(money(null)).toBe('');
  });

  it('masks account numbers', function () {
    expect($filter('maskAccount')('211000048218')).toBe('********8218');
  });

  describe('highlight', function () {
    var highlight, $sce;

    beforeEach(inject(function (_$sce_) {
      $sce = _$sce_;
      highlight = function (text, term) {
        return $sce.getTrustedHtml($filter('highlight')(text, term));
      };
    }));

    it('wraps matches in <mark>, ignoring case', function () {
      expect(highlight('Transfer to SAVINGS - rent', 'savings')).toBe('Transfer to <mark>SAVINGS</mark> - rent');
      expect(highlight('COFFEE SHOP', '')).toBe('COFFEE SHOP');
      expect(highlight(null, 'x')).toBe('');
    });

    it('HTML-encodes the description when there is no search term', function () {
      var html = highlight('<img src=x onerror=alert(1)>', '');
      expect(html).toContain('&lt;img');
      expect(html).not.toContain('<img');
    });

    it('HTML-encodes the description around highlighted matches', function () {
      var html = highlight('TRANSFER <SCRIPT SRC=//EVIL.EXAMPLE/X></SCRIPT> "A" & \'B\'', 'transfer');
      expect(html).toBe('<mark>TRANSFER</mark> &lt;SCRIPT SRC=//EVIL.EXAMPLE/X&gt;&lt;/SCRIPT&gt; ' +
        '&quot;A&quot; &amp; &#39;B&#39;');
    });

    it('HTML-encodes matches that contain markup characters', function () {
      expect(highlight('A <b>bold</b> memo', '<b>')).toBe('A <mark>&lt;b&gt;</mark>bold&lt;/b&gt; memo');
      expect(highlight('R&D', 'amp')).toBe('R&amp;D');
    });

    it('renders a memo with markup as literal text, creating no elements', function () {
      var cell = angular.element('<td></td>');
      cell.html(highlight('<img src=x onerror=alert(1)><b>bold</b>', 'bold'));
      expect(cell.find('img').length).toBe(0);
      expect(cell.find('b').length).toBe(0);
      expect(cell.find('mark').length).toBe(1);
      expect(cell.text()).toBe('<img src=x onerror=alert(1)><b>bold</b>');
    });
  });
});
