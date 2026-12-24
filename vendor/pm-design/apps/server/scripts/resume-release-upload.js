"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
/** Resume only the upload phase of a previously built release; never repack. */
var node_fs_1 = require("node:fs");
var node_path_1 = require("node:path");
var node_child_process_1 = require("node:child_process");
var node_string_decoder_1 = require("node:string_decoder");
var better_sqlite3_1 = require("better-sqlite3");
var appReleasePublish_js_1 = require("../src/appReleasePublish.js");
var config_js_1 = require("../src/config.js");
var release_lock_mjs_1 = require("../../../scripts/release-lock.mjs");
var releaseProgress_js_1 = require("../../shared/releaseProgress.js");
var _a = process.argv.slice(2), releaseId = _a[0], database = _a[1];
if (!releaseId || !database || !node_path_1.default.isAbsolute(database) || !node_fs_1.default.existsSync(database))
    throw Error('Specify an existing release ID and database');
var lease = (0, release_lock_mjs_1.acquireReleaseLock)(config_js_1.ROOT);
var db = new better_sqlite3_1.default(database);
db.pragma('busy_timeout=8000');
var child;
var claimed = false;
try {
    if ((0, release_lock_mjs_1.isReleaseLockActive)(config_js_1.ROOT, 'upload'))
        throw Error('Previous uploader is still running');
    var row = db.prepare('SELECT * FROM app_releases WHERE id=?').get(releaseId);
    if (!row || row.status !== 'failed')
        throw Error('Only a stopped, failed upload may be resumed');
    if (db.prepare("SELECT id FROM app_releases WHERE status='publishing'").get())
        throw Error('Another release is running');
    (0, appReleasePublish_js_1.assertReleaseArtifacts)(row.version);
    var backup = node_path_1.default.join(config_js_1.ROOT, 'artifacts/release-logs', Date.now() + '-before-upload-resume.json');
    node_fs_1.default.writeFileSync(backup, JSON.stringify(row, null, 2), { mode: 384 });
    var state_1 = (0, releaseProgress_js_1.parseReleaseProgress)(row.progress_json) || (0, releaseProgress_js_1.createReleaseProgress)();
    var log_1 = node_path_1.default.join(config_js_1.ROOT, 'artifacts/release-logs', Date.now() + '-resume-release-upload.log');
    node_fs_1.default.writeFileSync(log_1, '', { mode: 384 });
    state_1.logFile = node_path_1.default.basename(log_1);
    var change = db.prepare("UPDATE app_releases SET status='publishing',error_message='',progress_stage='deploying',progress_message='已接管：第 1 步发布自动更新，第 2 步发布官网安装包',progress_json=? WHERE id=? AND status='failed'").run(JSON.stringify(state_1), releaseId);
    if (!change.changes)
        throw Error('Release state changed');
    claimed = true;
    var save_1 = function (event) { state_1 = (0, releaseProgress_js_1.updateReleaseProgress)(state_1, event); db.prepare('UPDATE app_releases SET progress_json=? WHERE id=?').run(JSON.stringify(state_1), releaseId); if (event.type === 'upload-stage')
        db.prepare('UPDATE app_releases SET progress_message=? WHERE id=?').run(event.message, releaseId); };
    var decoder_1 = new node_string_decoder_1.StringDecoder('utf8');
    var pending_1 = '';
    child = (0, node_child_process_1.spawn)(process.execPath, [node_path_1.default.join(config_js_1.ROOT, 'scripts/release-worker.mjs'), String(process.pid), node_path_1.default.join(config_js_1.ROOT, 'scripts/deploy-website.mjs')], { cwd: config_js_1.ROOT, env: process.env, stdio: ['ignore', 'pipe', 'pipe'] });
    if (child.pid)
        lease.setWorker(child.pid);
    var heartbeat = setInterval(function () { return save_1({ type: 'heartbeat' }); }, 10000);
    child.stdout.on('data', function (buf) { node_fs_1.default.appendFileSync(log_1, buf); pending_1 += decoder_1.write(buf); var lines = pending_1.split(/[\r\n]/); pending_1 = lines.pop() || ''; for (var _i = 0, lines_1 = lines; _i < lines_1.length; _i++) {
        var line = lines_1[_i];
        var at = line.indexOf('PM_RELEASE_EVENT ');
        if (at >= 0)
            try {
                save_1(JSON.parse(line.slice(at + 17)));
            }
            catch (_a) { }
    } });
    child.stderr.on('data', function (buf) { return node_fs_1.default.appendFileSync(log_1, buf); });
    for (var _i = 0, _b = ['SIGINT', 'SIGTERM']; _i < _b.length; _i++) {
        var sig = _b[_i];
        process.once(sig, function () { return child === null || child === void 0 ? void 0 : child.kill('SIGTERM'); });
    }
    var code = void 0;
    try {
        code = await new Promise(function (resolve, reject) { child.once('error', reject); child.once('close', resolve); });
    }
    finally {
        clearInterval(heartbeat);
        lease.setWorker(null);
    }
    if (code !== 0)
        throw Error('Upload process stopped (' + code + '); see ' + log_1);
    db.prepare("UPDATE app_releases SET progress_stage='verifying',progress_message='两步上传完成，正在验证线上版本' WHERE id=?").run(releaseId);
    await (0, appReleasePublish_js_1.verifyRemoteRelease)(row.version);
    db.prepare("UPDATE app_releases SET status='published',published_at=?,error_message='',progress_stage='published',progress_message='自动更新及官网安装包已分两步发布并验证' WHERE id=?").run(new Date().toISOString(), releaseId);
    console.log('Release upload completed and verified');
}
catch (error) {
    if (claimed)
        db.prepare("UPDATE app_releases SET status='failed',progress_stage='failed',error_message=?,progress_message='上传已停止；已启用的更新源保持可用，可保留断点重试' WHERE id=?").run(String(error), releaseId);
    console.error(error);
    process.exitCode = 1;
}
finally {
    db.close();
    lease.release();
}
