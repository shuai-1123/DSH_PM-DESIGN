"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.requireSkillEditor = void 0;
var auth_js_1 = require("./auth.js");
var teams_js_1 = require("./teams.js");
var db_js_1 = require("./db.js");
/** Personal users manage their own workspace; shared/admin permissions stay intact. */
var requireSkillEditor = function (req, res, next) {
    if (req.user && !req.cloudDataBase && (0, auth_js_1.getUserEdition)(req.user.id) === 'personal') {
        var team = (0, db_js_1.getDb)().prepare("SELECT kind,created_by FROM teams WHERE id=?").get((0, teams_js_1.getActiveTeamId)(req.user.id));
        if ((team === null || team === void 0 ? void 0 : team.kind) === 'personal' && team.created_by === req.user.id) {
            next();
            return;
        }
    }
    return (0, auth_js_1.requireAccountAdmin)(req, res, next);
};
exports.requireSkillEditor = requireSkillEditor;
