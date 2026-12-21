describe('CustomerLookupController', function () {
  'use strict';

  var RECENT_KEY = 'boa.teller.recentCustomers';
  var $controller, $rootScope, $window, $q, CoreBankingService, $state;

  beforeEach(module('boaTeller.customers'));
  beforeEach(inject(function (_$controller_, _$rootScope_, _$window_, _$q_, _CoreBankingService_) {
    $controller = _$controller_;
    $rootScope = _$rootScope_;
    $window = _$window_;
    $q = _$q_;
    CoreBankingService = _CoreBankingService_;
    $state = { go: jasmine.createSpy('go') };
    $window.localStorage.removeItem(RECENT_KEY);
  }));

  afterEach(function () {
    $window.localStorage.removeItem(RECENT_KEY);
  });

  function create() {
    var $scope = $rootScope.$new();
    $controller('CustomerLookupController', { $scope: $scope, $state: $state });
    return $scope;
  }

  it('starts with an empty list on a workstation with nothing stored', function () {
    expect(create().recent).toEqual([]);
  });

  it('shows the customers stored by an earlier visit', function () {
    $window.localStorage.setItem(RECENT_KEY, '[{"cif":"100000001","name":"Dana Whitfield"}]');
    expect(create().recent).toEqual([{ cif: '100000001', name: 'Dana Whitfield' }]);
  });

  it('renders with an empty list when the stored value is not JSON', function () {
    $window.localStorage.setItem(RECENT_KEY, 'undefined');
    var $scope;
    expect(function () { $scope = create(); }).not.toThrow();
    expect($scope.recent).toEqual([]);
    expect($window.localStorage.getItem(RECENT_KEY)).toBeNull();
  });

  it('renders with an empty list when the stored value is JSON but not a list', function () {
    $window.localStorage.setItem(RECENT_KEY, '{"cif":"100000001"}');
    var $scope = create();
    expect($scope.recent).toEqual([]);
    expect($window.localStorage.getItem(RECENT_KEY)).toBeNull();
  });

  it('drops stored entries that are not customers', function () {
    $window.localStorage.setItem(RECENT_KEY, '[null,"x",{"cif":"12"},{"cif":"100000002","name":"Marcus Ortega"}]');
    expect(create().recent).toEqual([{ cif: '100000002', name: 'Marcus Ortega' }]);
  });

  it('can still look up and remember a customer after discarding an unreadable value', function () {
    $window.localStorage.setItem(RECENT_KEY, '<html>');
    spyOn(CoreBankingService, 'getCustomer').and.returnValue(
      $q.resolve({ cif: '100000001', firstName: 'Dana', lastName: 'Whitfield' }));
    var $scope = create();

    $scope.lookup('100000001');
    $rootScope.$digest();

    expect($state.go).toHaveBeenCalledWith('console.customer', { cif: '100000001' });
    expect(angular.fromJson($window.localStorage.getItem(RECENT_KEY)))
      .toEqual([{ cif: '100000001', name: 'Dana Whitfield' }]);
  });
});
