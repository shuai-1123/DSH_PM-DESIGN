"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.prdReviewRouter = void 0;
var express_1 = require("express");
var auth_js_1 = require("../auth.js");
var activity_js_1 = require("../activity.js");
var dbBackup_js_1 = require("../dbBackup.js");
var prdReviews_js_1 = require("../prdReviews.js");
var reviewSpaces_js_1 = require("./reviewSpaces.js");
exports.prdReviewRouter = (0, express_1.Router)({ mergeParams: true });
exports.prdReviewRouter.use(auth_js_1.authMiddleware);
exports.prdReviewRouter.use("/spaces", reviewSpaces_js_1.reviewSpacesRouter);
exports.prdReviewRouter.get("/", (0, auth_js_1.requireProjectRole)("owner", "editor", "viewer"), function (req, res) {
    res.json({ document: (0, prdReviews_js_1.getPrdReview)(req.params.projectId) });
});
exports.prdReviewRouter.put("/", (0, auth_js_1.requireProjectRole)("owner", "editor"), function (req, res) {
    var _a;
    var document = (0, prdReviews_js_1.savePrdReview)(req.params.projectId, String(((_a = req.body) === null || _a === void 0 ? void 0 : _a.content) || ""), req.user.id);
    (0, activity_js_1.addActivity)(req.params.projectId, req.user.id, "prd_review_update", "更新需求评审");
    (0, dbBackup_js_1.backupDatabase)("prd-review-update");
    res.json({ document: document });
});
