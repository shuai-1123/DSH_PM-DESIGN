"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
// Production independent storage app, with a test-only platform transport.
var server_js_1 = require("./team-storage/server.js");
var nativeFetch = globalThis.fetch;
var _a = (0, server_js_1.createStorageApp)({ dataDir: process.env.PM_DESIGN_DATA_DIR, pairingKey: process.env.PM_DESIGN_TEAM_PAIRING_KEY, platformBase: 'https://platform.test', platformFetch: function (input, options) { return nativeFetch(String(input).replace('https://platform.test', process.env.TEST_PLATFORM_ORIGIN), options); } }), app = _a.app, close = _a.close;
var server = app.listen(0, '127.0.0.1', function () { return process.stdout.write("TEST_PORT=".concat(server.address().port, "\n")); });
process.on('SIGTERM', function () { return server.close(function () { close(); process.exit(0); }); });
