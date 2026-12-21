(function () {
  'use strict';

  angular.module('boaTeller.login')
    .controller('LoginController', LoginController);

  LoginController.$inject = ['$scope', '$state', 'AuthService'];
  function LoginController($scope, $state, AuthService) {
    $scope.credentials = { username: '', password: '' };
    $scope.error = null;
    $scope.busy = false;

    if (AuthService.isAuthenticated()) {
      $state.go('console.lookup');
    }

    $scope.submit = function () {
      $scope.error = null;
      $scope.busy = true;
      AuthService.login($scope.credentials.username, $scope.credentials.password)
        .then(function () {
          $state.go('console.lookup');
        }, function (message) {
          $scope.error = message;
        })
        .finally(function () {
          $scope.busy = false;
        });
    };
  }
})();
