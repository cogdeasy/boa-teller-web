(function () {
  'use strict';

  angular.module('boaTeller.customers')
    .controller('CustomerDetailController', CustomerDetailController);

  CustomerDetailController.$inject = ['$scope', '$stateParams', '$q', 'CoreBankingService', 'ApiError'];
  function CustomerDetailController($scope, $stateParams, $q, CoreBankingService, ApiError) {
    $scope.loading = true;
    $scope.error = null;

    $q.all([
      CoreBankingService.getCustomer($stateParams.cif),
      CoreBankingService.getCustomerAccounts($stateParams.cif)
    ]).then(function (results) {
      $scope.customer = results[0];
      $scope.accounts = results[1];
      // Relationship totals cover deposit accounts only; card balances are liabilities.
      var deposits = _.filter($scope.accounts, function (a) { return a.productCode.indexOf('DDA-') === 0; });
      $scope.totals = {
        ledger: _.sumBy(deposits, 'ledgerBalance'),
        available: _.sumBy(deposits, 'availableBalance')
      };
    }, function (response) {
      $scope.error = ApiError.from(response);
    }).finally(function () {
      $scope.loading = false;
    });

    $scope.kycClass = function (status) {
      return { VERIFIED: 'label-success', REVIEW_DUE: 'label-warning' }[status] || 'label-danger';
    };
  }
})();
