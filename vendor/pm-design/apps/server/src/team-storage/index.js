"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
var node_path_1 = require("node:path");
var multiTenant_js_1 = require("./multiTenant.js");
var dataDir = node_path_1.default.resolve(process.env.PM_DESIGN_DATA_DIR || '/data');
var _a = (0, multiTenant_js_1.createMultiTeamStorageApp)({ dataDir: dataDir, pairingKey: process.env.PM_DESIGN_TEAM_PAIRING_KEY || '', platformBase: process.env.PM_DESIGN_PLATFORM_PUBLIC_BASE || 'https://work.pmhub.fun', viewerDir: process.env.PM_DESIGN_VIEWER_DIR || node_path_1.default.join(node_path_1.default.dirname(node_path_1.default.resolve(process.argv[1])), 'viewer') }), app = _a.app, close = _a.close;
var port = Number(process.env.PORT || 7458), host = process.env.HOST || '0.0.0.0';
var server = app.listen(port, host, function () { return console.log("[pm-team-storage] \u670D\u52A1\u5DF2\u542F\u52A8 http://".concat(host, ":").concat(server.address().port)); });
for (var _i = 0, _b = ['SIGTERM', 'SIGINT']; _i < _b.length; _i++) {
    var signal = _b[_i];
    process.on(signal, function () { return server.close(function () { close(); process.exit(0); }); });
}
