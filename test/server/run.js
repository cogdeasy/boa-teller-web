'use strict';

// Runs every test/server/*.test.js under plain Node, one after another (called by `npm test`).
var fs = require('fs');
var path = require('path');
var spawnSync = require('child_process').spawnSync;

var failed = 0;
fs.readdirSync(__dirname).filter(function (f) { return /\.test\.js$/.test(f); }).sort().forEach(function (f) {
  process.stdout.write('\n' + f + '\n');
  var result = spawnSync(process.execPath, [path.join(__dirname, f)], { stdio: 'inherit' });
  if (result.status !== 0) { failed += 1; }
});
process.exitCode = failed ? 1 : 0;
