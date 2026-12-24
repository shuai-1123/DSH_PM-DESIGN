"use strict";
var __extends = (this && this.__extends) || (function () {
    var extendStatics = function (d, b) {
        extendStatics = Object.setPrototypeOf ||
            ({ __proto__: [] } instanceof Array && function (d, b) { d.__proto__ = b; }) ||
            function (d, b) { for (var p in b) if (Object.prototype.hasOwnProperty.call(b, p)) d[p] = b[p]; };
        return extendStatics(d, b);
    };
    return function (d, b) {
        if (typeof b !== "function" && b !== null)
            throw new TypeError("Class extends value " + String(b) + " is not a constructor or null");
        extendStatics(d, b);
        function __() { this.constructor = d; }
        d.prototype = b === null ? Object.create(b) : (__.prototype = b.prototype, new __());
    };
})();
var __awaiter = (this && this.__awaiter) || function (thisArg, _arguments, P, generator) {
    function adopt(value) { return value instanceof P ? value : new P(function (resolve) { resolve(value); }); }
    return new (P || (P = Promise))(function (resolve, reject) {
        function fulfilled(value) { try { step(generator.next(value)); } catch (e) { reject(e); } }
        function rejected(value) { try { step(generator["throw"](value)); } catch (e) { reject(e); } }
        function step(result) { result.done ? resolve(result.value) : adopt(result.value).then(fulfilled, rejected); }
        step((generator = generator.apply(thisArg, _arguments || [])).next());
    });
};
var __generator = (this && this.__generator) || function (thisArg, body) {
    var _ = { label: 0, sent: function() { if (t[0] & 1) throw t[1]; return t[1]; }, trys: [], ops: [] }, f, y, t, g = Object.create((typeof Iterator === "function" ? Iterator : Object).prototype);
    return g.next = verb(0), g["throw"] = verb(1), g["return"] = verb(2), typeof Symbol === "function" && (g[Symbol.iterator] = function() { return this; }), g;
    function verb(n) { return function (v) { return step([n, v]); }; }
    function step(op) {
        if (f) throw new TypeError("Generator is already executing.");
        while (g && (g = 0, op[0] && (_ = 0)), _) try {
            if (f = 1, y && (t = op[0] & 2 ? y["return"] : op[0] ? y["throw"] || ((t = y["return"]) && t.call(y), 0) : y.next) && !(t = t.call(y, op[1])).done) return t;
            if (y = 0, t) op = [op[0] & 2, t.value];
            switch (op[0]) {
                case 0: case 1: t = op; break;
                case 4: _.label++; return { value: op[1], done: false };
                case 5: _.label++; y = op[1]; op = [0]; continue;
                case 7: op = _.ops.pop(); _.trys.pop(); continue;
                default:
                    if (!(t = _.trys, t = t.length > 0 && t[t.length - 1]) && (op[0] === 6 || op[0] === 2)) { _ = 0; continue; }
                    if (op[0] === 3 && (!t || (op[1] > t[0] && op[1] < t[3]))) { _.label = op[1]; break; }
                    if (op[0] === 6 && _.label < t[1]) { _.label = t[1]; t = op; break; }
                    if (t && _.label < t[2]) { _.label = t[2]; _.ops.push(op); break; }
                    if (t[2]) _.ops.pop();
                    _.trys.pop(); continue;
            }
            op = body.call(thisArg, _);
        } catch (e) { op = [6, e]; y = 0; } finally { f = t = 0; }
        if (op[0] & 5) throw op[1]; return { value: op[0] ? op[1] : void 0, done: true };
    }
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.TeamWorkspaceError = void 0;
exports.enterTeamWorkspace = enterTeamWorkspace;
var db_js_1 = require("./db.js");
var teams_js_1 = require("./teams.js");
var teamDataServer_js_1 = require("./teamDataServer.js");
var TeamWorkspaceError = /** @class */ (function (_super) {
    __extends(TeamWorkspaceError, _super);
    function TeamWorkspaceError(message, status) {
        if (status === void 0) { status = 403; }
        var _this = _super.call(this, message) || this;
        _this.status = status;
        return _this;
    }
    return TeamWorkspaceError;
}(Error));
exports.TeamWorkspaceError = TeamWorkspaceError;
function assertAccess(userId, teamId) {
    var team = (0, teams_js_1.getTeam)(teamId);
    if (!team || team.kind !== 'org' || !(0, teams_js_1.getTeamRole)(teamId, userId))
        throw new TeamWorkspaceError('你不是该团队的成员，无法进入');
    var user = (0, db_js_1.getDb)().prepare('SELECT edition FROM users WHERE id=?').get(userId);
    if ((user === null || user === void 0 ? void 0 : user.edition) !== 'team')
        throw new TeamWorkspaceError('当前账号不是团队账号，请开通团队资格或通过有效邀请加入团队');
    return team;
}
function enterTeamWorkspace(userId_1, teamId_1) {
    return __awaiter(this, arguments, void 0, function (userId, teamId, checkConnection) {
        var e_1;
        if (checkConnection === void 0) { checkConnection = teamDataServer_js_1.checkTeamDataServerConnection; }
        return __generator(this, function (_a) {
            switch (_a.label) {
                case 0:
                    assertAccess(userId, teamId);
                    _a.label = 1;
                case 1:
                    _a.trys.push([1, 3, , 4]);
                    return [4 /*yield*/, checkConnection(teamId)];
                case 2:
                    _a.sent();
                    return [3 /*break*/, 4];
                case 3:
                    e_1 = _a.sent();
                    throw new TeamWorkspaceError(e_1 instanceof Error ? e_1.message : '团队云端未联通', 409);
                case 4:
                    // Entitlement and membership may change while the network probe is in progress.
                    assertAccess(userId, teamId);
                    return [2 /*return*/, (0, teams_js_1.setActiveTeamId)(userId, teamId)];
            }
        });
    });
}
