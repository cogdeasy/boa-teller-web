'use strict';

/*
 * Fails when the built console bundle carries sign-in pre-fill settings or any password of
 * the local stub's seed users. Run after `npm run build`.
 */

var fs = require('fs');
var path = require('path');
var seed = require('../mock-server/seed');

var bundlePath = path.join(__dirname, '..', 'dist', 'js', 'app.js');
var FORBIDDEN_KEYS = ['prefillLogin', 'defaultUsername', 'defaultPassword'];

if (!fs.existsSync(bundlePath)) {
  process.stderr.write('check-bundle-secrets: ' + bundlePath + ' not found; run `npm run build` first.\n');
  process.exit(2);
}

var bundle = fs.readFileSync(bundlePath, 'utf8');
var problems = [];

FORBIDDEN_KEYS.forEach(function (key) {
  if (bundle.indexOf(key) !== -1) {
    problems.push('config key "' + key + '"');
  }
});

seed.USERS.forEach(function (user) {
  if (user.password && bundle.indexOf(user.password) !== -1) {
    problems.push('password of seed user "' + user.username + '"');
  }
});

if (problems.length) {
  process.stderr.write('check-bundle-secrets: dist/js/app.js contains:\n  - ' + problems.join('\n  - ') + '\n');
  process.exit(1);
}

process.stdout.write('check-bundle-secrets: dist/js/app.js is clean.\n');
