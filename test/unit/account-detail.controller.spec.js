describe('AccountDetailController placeHold', function () {
  'use strict';

  var $scope, $httpBackend;
  var HOLDS_URL = '/api/v1/accounts/104000123455/holds';

  beforeEach(module('boaTeller.accounts'));
  beforeEach(inject(function ($controller, $rootScope, _$httpBackend_) {
    $httpBackend = _$httpBackend_;
    $httpBackend.whenGET('/api/v1/accounts/104000123455').respond(200, { accountNumber: '104000123455', holdAmount: '0.00' });
    $httpBackend.whenGET(/\/api\/v1\/accounts\/104000123455\/transactions/).respond(200, { content: [], page: 0, size: 50, total: 0 });
    $scope = $rootScope.$new();
    $controller('AccountDetailController', { $scope: $scope, $stateParams: { accountNumber: '104000123455' } });
    $httpBackend.flush();
  }));

  afterEach(function () {
    $httpBackend.verifyNoOutstandingExpectation();
    $httpBackend.verifyNoOutstandingRequest();
  });

  function expectHoldFor(entered, sent) {
    $scope.hold.amount = entered;
    $httpBackend.expectPOST(HOLDS_URL, function (body) {
      return angular.fromJson(body).amount === sent;
    }).respond(201, { holdId: 51, amount: sent, reason: 'CHK-DEP-HOLD', status: 'ACTIVE' });
    $scope.placeHold();
    $httpBackend.flush();
    expect($scope.holdError).toBeNull();
    expect($scope.holdResult.amount).toBe(sent);
  }

  function expectRejected(entered) {
    $scope.hold.amount = entered;
    $scope.placeHold();
    expect($scope.holdError).toMatch(/hold amount/);
    expect($scope.holdResult).toBeNull();
  }

  it('sends the full amount when the teller types a thousands separator', function () {
    expectHoldFor('1,000.00', '1000.00');
  });

  it('sends the full amount for several thousands groups', function () {
    expectHoldFor('1,234,567.5', '1234567.50');
  });

  it('still accepts plain amounts', function () {
    expectHoldFor('250', '250.00');
    expectHoldFor(' 1000.00 ', '1000.00');
  });

  it('rejects amounts it cannot read exactly instead of truncating them', function () {
    expectRejected('1,00');
    expectRejected('1.000,00');
    expectRejected('100abc');
    expectRejected('$100');
    expectRejected('10.005');
    expectRejected('0.00');
    expectRejected('');
  });
});
