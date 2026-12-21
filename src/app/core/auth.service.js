(function () {
  'use strict';

  angular.module('boaTeller.core')
    .factory('AuthService', AuthService);

  AuthService.$inject = ['$http', '$q', '$window', 'APP_CONFIG'];
  function AuthService($http, $q, $window, APP_CONFIG) {
    var STORAGE_KEY = 'boa.teller.session';
    // The Basic credential is the teller's password, so it is held in memory only: never in
    // localStorage or sessionStorage, where any script in the page could read it. A reload or a
    // new tab asks the teller to sign in again.
    var session = null;
    purgeStoredSession();

    return {
      login: login,
      logout: logout,
      isAuthenticated: isAuthenticated,
      getSession: getSession,
      getAuthorizationHeader: getAuthorizationHeader
    };

    // Removes sessions written by earlier releases, which kept the credential in web storage.
    function purgeStoredSession() {
      angular.forEach(['localStorage', 'sessionStorage'], function (name) {
        try {
          $window[name].removeItem(STORAGE_KEY);
        } catch (e) {
          // storage unavailable: nothing to purge
        }
      });
    }

    // Returns the session while it is younger than the maximum session age; drops it otherwise.
    function read() {
      if (!session || !session.token) {
        return null;
      }
      var ageMs = Date.now() - new Date(session.signedInAt).getTime();
      if (!(ageMs >= 0 && ageMs <= APP_CONFIG.idleTimeoutMinutes * 60 * 1000)) {
        logout();
        return null;
      }
      return session;
    }

    function login(username, password) {
      var token = $window.btoa(username + ':' + password);
      // core-banking has no session endpoint; verify the credentials (and TELLER role) by reading
      // the branch suspense account, which only staff can see.
      return $http.get(APP_CONFIG.apiBase + '/accounts/' + APP_CONFIG.suspenseAccount, {
        headers: { Authorization: 'Basic ' + token },
        skipAuthInterceptor: true
      }).then(function () {
        session = { username: username, role: 'TELLER', token: token, signedInAt: new Date().toISOString() };
        return session;
      }, function (response) {
        if (response.status === 401) {
          return $q.reject('Incorrect user ID or password.');
        }
        if (response.status === 403) {
          return $q.reject('This console is restricted to branch staff with the TELLER role.');
        }
        return $q.reject('core-banking is unavailable (HTTP ' + response.status + '). Try again shortly.');
      });
    }

    function logout() {
      session = null;
      purgeStoredSession();
    }

    function isAuthenticated() {
      return read() !== null;
    }

    function getSession() {
      return read();
    }

    function getAuthorizationHeader() {
      var current = read();
      return current ? 'Basic ' + current.token : null;
    }
  }
})();
