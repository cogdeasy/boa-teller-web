describe('BusinessDate', function () {
  'use strict';

  var BusinessDate;

  beforeEach(module('boaTeller.core'));
  beforeEach(inject(function (_BusinessDate_) {
    BusinessDate = _BusinessDate_;
  }));

  it('is the Eastern calendar date before the 20:00 ET cut-off', function () {
    // 2026-12-21 16:22 ET
    expect(BusinessDate.today(new Date('2026-12-21T21:22:00Z'))).toBe('2026-12-21');
    // 2026-12-21 19:59 ET
    expect(BusinessDate.today(new Date('2026-12-22T00:59:59Z'))).toBe('2026-12-21');
  });

  it('rolls to the next day at the 20:00 ET cut-off', function () {
    // 2026-12-21 20:00 ET
    expect(BusinessDate.today(new Date('2026-12-22T01:00:00Z'))).toBe('2026-12-22');
    // 2026-12-31 23:30 ET rolls over the year end
    expect(BusinessDate.today(new Date('2027-01-01T04:30:00Z'))).toBe('2027-01-01');
  });

  it('uses Eastern time in daylight saving time too', function () {
    // 2026-07-01 19:30 EDT / 20:00 EDT
    expect(BusinessDate.today(new Date('2026-07-01T23:30:00Z'))).toBe('2026-07-01');
    expect(BusinessDate.today(new Date('2026-07-02T00:00:00Z'))).toBe('2026-07-02');
  });

  it('offsets by calendar days', function () {
    expect(BusinessDate.plusDays(-30, new Date('2026-12-22T01:00:00Z'))).toBe('2026-11-22');
  });
});

describe('AccountDetailController default date range', function () {
  'use strict';

  var $controller, $rootScope, $q, requested;

  beforeEach(module('boaTeller.accounts'));
  beforeEach(inject(function (_$controller_, _$rootScope_, _$q_) {
    $controller = _$controller_;
    $rootScope = _$rootScope_;
    $q = _$q_;
    requested = null;
  }));

  afterEach(function () {
    jasmine.clock().uninstall();
  });

  function open(now) {
    jasmine.clock().install();
    jasmine.clock().mockDate(now);
    var $scope = $rootScope.$new();
    $controller('AccountDetailController', {
      $scope: $scope,
      $stateParams: { accountNumber: '104000123455' },
      CoreBankingService: {
        getAccount: function () { return $q.resolve({}); },
        getTransactions: function (n, params) {
          requested = params;
          return $q.resolve({ content: [], page: 0, size: 25, total: 0 });
        }
      }
    });
    return $scope;
  }

  it('ends on the next business date after the 20:00 ET cut-off', function () {
    // 2026-12-21 20:30 ET: a transfer posted now carries business date 2026-12-22.
    var $scope = open(new Date('2026-12-22T01:30:00Z'));
    expect($scope.filter).toEqual({ from: '2026-11-22', to: '2026-12-22' });
    expect(requested.to).toBe('2026-12-22');
  });

  it('does not depend on the workstation time zone', function () {
    // 2026-12-22 02:00 ET is still 2026-12-21 in Honolulu (21:00) and Anchorage (22:00).
    var $scope = open(new Date('2026-12-22T07:00:00Z'));
    expect($scope.filter).toEqual({ from: '2026-11-22', to: '2026-12-22' });
  });
});
