describe('LoginController', function () {
  'use strict';

  var $scope, APP_CONFIG;

  beforeEach(module('boaTeller.login'));
  beforeEach(inject(function ($rootScope, $controller, _APP_CONFIG_) {
    APP_CONFIG = _APP_CONFIG_;
    $scope = $rootScope.$new();
    $controller('LoginController', {
      $scope: $scope,
      $state: { go: jasmine.createSpy('go') },
      AuthService: { isAuthenticated: function () { return false; }, login: jasmine.createSpy('login') }
    });
  }));

  it('opens the sign-in form empty', function () {
    expect($scope.credentials).toEqual({ username: '', password: '' });
  });

  it('ships no sign-in credentials in APP_CONFIG', function () {
    expect(APP_CONFIG.prefillLogin).toBeUndefined();
    expect(APP_CONFIG.defaultUsername).toBeUndefined();
    expect(APP_CONFIG.defaultPassword).toBeUndefined();
  });
});
