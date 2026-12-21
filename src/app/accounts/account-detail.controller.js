(function () {
  'use strict';

  angular.module('boaTeller.accounts')
    .controller('AccountDetailController', AccountDetailController);

  AccountDetailController.$inject = ['$scope', '$stateParams', 'CoreBankingService', 'ApiError', 'APP_CONFIG', 'HOLD_REASONS'];
  function AccountDetailController($scope, $stateParams, CoreBankingService, ApiError, APP_CONFIG, HOLD_REASONS) {
    var accountNumber = $stateParams.accountNumber;

    $scope.tab = 'transactions';
    $scope.error = null;
    $scope.holdReasons = HOLD_REASONS;
    $scope.filter = {
      from: moment().subtract(APP_CONFIG.defaultHistoryDays, 'days').format('YYYY-MM-DD'),
      to: moment().format('YYYY-MM-DD')
    };
    $scope.paging = { page: 0, size: APP_CONFIG.transactionPageSize, total: 0 };
    $scope.hold = newHold();

    loadAccount();
    $scope.loadTransactions = loadTransactions;
    loadTransactions(0);

    // Plain or comma-grouped dollars with up to two decimals; anything else is rejected, never truncated.
    function parseHoldAmount(entered) {
      var text = String(entered === undefined || entered === null ? '' : entered).trim();
      if (!/^(\d+|\d{1,3}(,\d{3})+)(\.\d{1,2})?$/.test(text)) {
        return NaN;
      }
      return parseFloat(text.replace(/,/g, ''));
    }

    function newHold() {
      return { amount: '', reason: 'CHK-DEP-HOLD', releaseOn: moment().add(2, 'days').format('YYYY-MM-DD') };
    }

    function loadAccount() {
      CoreBankingService.getAccount(accountNumber).then(function (account) {
        $scope.account = account;
      }, function (response) {
        $scope.error = ApiError.from(response);
      });
    }

    function loadTransactions(page) {
      $scope.loadingTxns = true;
      CoreBankingService.getTransactions(accountNumber, {
        from: $scope.filter.from,
        to: $scope.filter.to,
        page: page,
        size: $scope.paging.size
      }).then(function (result) {
        $scope.transactions = result.content;
        $scope.paging.page = result.page;
        $scope.paging.total = result.total;
        // Whole pages only, so the pager never offers an empty trailing page.
        $scope.paging.pages = Math.max(Math.floor(result.total / result.size), 1);
      }, function (response) {
        $scope.error = ApiError.from(response);
      }).finally(function () {
        $scope.loadingTxns = false;
      });
    }

    $scope.placeHold = function () {
      $scope.holdError = null;
      $scope.holdResult = null;
      var amount = parseHoldAmount($scope.hold.amount);
      if (!(amount > 0)) {
        $scope.holdError = 'Enter a hold amount greater than zero, e.g. 1000.00 or 1,000.00.';
        return;
      }
      $scope.placingHold = true;
      CoreBankingService.placeHold(accountNumber, {
        amount: amount.toFixed(2),
        reason: $scope.hold.reason,
        releaseOn: $scope.hold.releaseOn
      }).then(function (hold) {
        $scope.holdResult = hold;
        $scope.hold = newHold();
        loadAccount();
      }, function (response) {
        $scope.holdError = ApiError.from(response);
      }).finally(function () {
        $scope.placingHold = false;
      });
    };
  }
})();
