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
Object.defineProperty(exports, "__esModule", { value: true });
exports.ReviewExecutionError = void 0;
exports.reviewFailure = reviewFailure;
var xiaopFailure_js_1 = require("./xiaopFailure.js");
var ReviewExecutionError = /** @class */ (function (_super) {
    __extends(ReviewExecutionError, _super);
    function ReviewExecutionError(code, message) {
        var _this = _super.call(this, message) || this;
        _this.code = code;
        return _this;
    }
    return ReviewExecutionError;
}(Error));
exports.ReviewExecutionError = ReviewExecutionError;
function reviewFailure(error, aborted) {
    if (aborted === void 0) { aborted = false; }
    if (error instanceof ReviewExecutionError)
        return { code: error.code, message: error.message };
    return (0, xiaopFailure_js_1.xiaopFailure)(error, aborted);
}
