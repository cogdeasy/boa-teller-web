'use strict';

/*
 * Regression test for the /api/v1 dev proxy (CVE-2024-21536, CVE-2026-55602, CVE-2026-140102).
 * Plain Node script: starts a fake core-banking, starts mock-server/server.js in proxy mode and
 * checks that malformed request paths are answered without taking the server down.
 */

var assert = require('assert');
var http = require('http');
var path = require('path');
var spawn = require('child_process').spawn;

var MIN_VERSION = [2, 0, 12];
var PATHS = ['/api/v1/health', '/api/v1//x@x', '/api/v1/%', '/api/v1/{a,b}', '/api/v1/%ff'];

function checkVersion() {
  var installed = require('http-proxy-middleware/package.json').version;
  var parts = installed.split('.').map(function (n) { return parseInt(n, 10); });
  var i;
  for (i = 0; i < MIN_VERSION.length; i++) {
    if (parts[i] > MIN_VERSION[i]) { return; }
    assert.ok(parts[i] === MIN_VERSION[i],
      'http-proxy-middleware ' + installed + ' is older than ' + MIN_VERSION.join('.'));
  }
}

function get(port, requestPath, done) {
  http.get({ host: '127.0.0.1', port: port, path: requestPath }, function (res) {
    var body = '';
    res.on('data', function (chunk) { body += chunk; });
    res.on('end', function () { done(null, res.statusCode, body); });
  }).on('error', done);
}

function waitUntilUp(port, attempts, done) {
  get(port, '/api/v1/health', function (err) {
    if (!err) { return done(); }
    if (attempts === 0) { return done(new Error('teller server did not start')); }
    setTimeout(function () { waitUntilUp(port, attempts - 1, done); }, 200);
  });
}

checkVersion();

var upstream = http.createServer(function (req, res) {
  res.end('core-banking ' + req.url);
});

upstream.listen(0, '127.0.0.1', function () {
  var upstreamPort = upstream.address().port;
  var port = 3900 + Math.floor(Math.random() * 90);
  var exited = false;
  var env = {};
  Object.keys(process.env).forEach(function (k) { env[k] = process.env[k]; });
  env.PORT = String(port);
  env.CORE_BANKING_URL = 'http://127.0.0.1:' + upstreamPort;

  var server = spawn(process.execPath, [path.join(__dirname, '..', '..', 'mock-server', 'server.js')],
    { env: env, stdio: 'ignore' });
  server.on('exit', function () { exited = true; });

  function finish(err) {
    server.kill();
    upstream.close();
    if (err) { throw err; }
    process.stdout.write('proxy regression test: ' + PATHS.length + ' requests, server still up - OK\n');
  }

  function next(i) {
    if (i === PATHS.length) { return finish(); }
    get(port, PATHS[i], function (err, status, body) {
      try {
        assert.ifError(err);
        assert.strictEqual(exited, false, 'server exited after ' + PATHS[i]);
        assert.strictEqual(status, 200, PATHS[i] + ' -> ' + status);
        assert.strictEqual(body.indexOf('core-banking /api/v1'), 0, 'not proxied: ' + body);
      } catch (e) {
        return finish(e);
      }
      next(i + 1);
    });
  }

  waitUntilUp(port, 25, function (err) {
    if (err) { return finish(err); }
    next(0);
  });
});
