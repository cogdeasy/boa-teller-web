describe('AccountDetailController', function () {
  'use strict';

  var $scope, $httpBackend;
  var ACCOUNT = '104000123455';
  var TXNS_URL = new RegExp('^/api/v1/accounts/' + ACCOUNT + '/transactions');

  beforeEach(module('boaTeller.accounts'));
  beforeEach(inject(function ($controller, $rootScope, _$httpBackend_) {
    $httpBackend = _$httpBackend_;
    $scope = $rootScope.$new();
    $httpBackend.whenGET('/api/v1/accounts/' + ACCOUNT).respond(200, { accountNumber: ACCOUNT });
    $controller('AccountDetailController', { $scope: $scope, $stateParams: { accountNumber: ACCOUNT } });
  }));

  function loadWithTotal(total, size) {
    $httpBackend.expectGET(TXNS_URL).respond(200, { content: [], page: 0, size: size, total: total });
    $httpBackend.flush();
  }

  it('counts a partial last page so the oldest transactions stay reachable', function () {
    loadWithTotal(137, 25);
    expect($scope.paging.total).toBe(137);
    expect($scope.paging.pages).toBe(6);
  });

  it('does not add a page when the total is an exact multiple of the page size', function () {
    loadWithTotal(125, 25);
    expect($scope.paging.pages).toBe(5);
  });

  it('shows a single page when there are fewer transactions than one page, or none', function () {
    loadWithTotal(12, 25);
    expect($scope.paging.pages).toBe(1);
    $scope.loadTransactions(0);
    loadWithTotal(0, 25);
    expect($scope.paging.pages).toBe(1);
  });
});
