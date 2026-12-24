"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.adminReservationsRouter = exports.reservationsRouter = void 0;
var express_1 = require("express");
var auth_js_1 = require("../auth.js");
var db_js_1 = require("../db.js");
var reservations_js_1 = require("../reservations.js");
exports.reservationsRouter = (0, express_1.Router)();
// Limit public writes before password hashing. The map is bounded and expired entries are removed.
var attempts = new Map();
exports.reservationsRouter.post('/', function (req, res, next) {
    var now = Date.now();
    for (var _i = 0, attempts_1 = attempts; _i < attempts_1.length; _i++) {
        var _a = attempts_1[_i], key_1 = _a[0], value = _a[1];
        if (value.reset <= now)
            attempts.delete(key_1);
    }
    var peer = req.socket.remoteAddress || '';
    var localProxy = ['127.0.0.1', '::1', '::ffff:127.0.0.1'].includes(peer);
    var key = localProxy ? String(req.get('X-Real-IP') || peer) : peer;
    var entry = attempts.get(key) || { count: 0, reset: now + 60000 };
    if (entry.count >= 20 || (!attempts.has(key) && attempts.size >= 10000))
        return res.status(429).json({ error: '提交过于频繁，请稍后再试' });
    entry.count++;
    attempts.set(key, entry);
    try {
        res.status(201).json((0, reservations_js_1.createReservation)((0, db_js_1.getDb)(), req.body));
    }
    catch (error) {
        if (error instanceof reservations_js_1.ReservationError)
            return res.status(error.status).json({ error: error.message });
        next(error);
    }
});
exports.adminReservationsRouter = (0, express_1.Router)();
exports.adminReservationsRouter.use(auth_js_1.authMiddleware, auth_js_1.requireAccountAdmin);
exports.adminReservationsRouter.get('/', function (req, res) {
    res.set('Cache-Control', 'no-store');
    res.json((0, reservations_js_1.listReservations)((0, db_js_1.getDb)(), String(req.query.search || ''), Number(req.query.page) || 1));
});
