describe('AuthService', function () {
  'use strict';

  var AuthService, $httpBackend, $window;

  beforeEach(module('boaTeller.core'));
  beforeEach(inject(function (_AuthService_, _$httpBackend_, _$window_) {
    AuthService = _AuthService_;
    $httpBackend = _$httpBackend_;
    $window = _$window_;
    AuthService.logout();
  }));

  afterEach(function () {
    $httpBackend.verifyNoOutstandingExpectation();
    $httpBackend.verifyNoOutstandingRequest();
  });

  it('signs a teller in when core-banking accepts the credentials', function () {
    $httpBackend.expectGET('/api/v1/accounts/307000555010', function (headers) {
      return headers.Authorization === 'Basic ' + $window.btoa('teller01:Teller#2019');
    }).respond(200, { accountNumber: '307000555010' });

    var session;
    AuthService.login('teller01', 'Teller#2019').then(function (s) { session = s; });
    $httpBackend.flush();

    expect(session.username).toBe('teller01');
    expect(AuthService.isAuthenticated()).toBe(true);
  });

  it('refuses users without the TELLER role', function () {
    $httpBackend.expectGET('/api/v1/accounts/307000555010').respond(403, { code: 'FORBIDDEN' });

    var error;
    AuthService.login('dana.whitfield', 'Welcome1!').catch(function (e) { error = e; });
    $httpBackend.flush();

    expect(error).toMatch(/TELLER/);
    expect(AuthService.isAuthenticated()).toBe(false);
  });

  describe('credential storage', function () {
    var STORAGE_KEY = 'boa.teller.session';

    function signIn() {
      $httpBackend.expectGET('/api/v1/accounts/307000555010').respond(200, { accountNumber: '307000555010' });
      AuthService.login('teller01', 'Teller#2019');
      $httpBackend.flush();
    }

    function storedEverywhere() {
      var all = '';
      angular.forEach([$window.localStorage, $window.sessionStorage], function (storage) {
        for (var i = 0; i < storage.length; i++) {
          all += storage.key(i) + '=' + storage.getItem(storage.key(i)) + '\n';
        }
      });
      return all;
    }

    afterEach(function () {
      jasmine.clock().uninstall();
    });

    it('does not write the credential to localStorage or sessionStorage', function () {
      signIn();

      expect(AuthService.getAuthorizationHeader()).toBe('Basic ' + $window.btoa('teller01:Teller#2019'));
      expect($window.localStorage.getItem(STORAGE_KEY)).toBeNull();
      expect($window.sessionStorage.getItem(STORAGE_KEY)).toBeNull();
      expect(storedEverywhere()).not.toContain($window.btoa('teller01:Teller#2019'));
    });

    it('stops sending the credential once the maximum session age has passed', inject(function (APP_CONFIG) {
      jasmine.clock().install();
      jasmine.clock().mockDate(new Date(2019, 5, 3, 9, 0, 0));
      signIn();

      jasmine.clock().mockDate(new Date(2019, 5, 3, 9, APP_CONFIG.idleTimeoutMinutes - 1, 0));
      expect(AuthService.getAuthorizationHeader()).not.toBeNull();

      jasmine.clock().mockDate(new Date(2019, 5, 3, 9, APP_CONFIG.idleTimeoutMinutes + 1, 0));
      expect(AuthService.getAuthorizationHeader()).toBeNull();
      expect(AuthService.getSession()).toBeNull();
      expect(AuthService.isAuthenticated()).toBe(false);
    }));
  });
});

describe('AuthService with a session left in web storage by an earlier release', function () {
  'use strict';

  var STORAGE_KEY = 'boa.teller.session';

  beforeEach(function () {
    var legacy = angular.toJson({
      username: 'teller01',
      role: 'TELLER',
      token: window.btoa('teller01:Teller#2019'),
      signedInAt: new Date().toISOString()
    });
    window.localStorage.setItem(STORAGE_KEY, legacy);
    window.sessionStorage.setItem(STORAGE_KEY, legacy);
  });
  beforeEach(module('boaTeller.core'));

  afterEach(function () {
    window.localStorage.removeItem(STORAGE_KEY);
    window.sessionStorage.removeItem(STORAGE_KEY);
  });

  it('does not restore it and removes it', inject(function (AuthService) {
    expect(AuthService.isAuthenticated()).toBe(false);
    expect(AuthService.getAuthorizationHeader()).toBeNull();
    expect(window.localStorage.getItem(STORAGE_KEY)).toBeNull();
    expect(window.sessionStorage.getItem(STORAGE_KEY)).toBeNull();
  }));
});
