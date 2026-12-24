"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.coalesceAuthorization = coalesceAuthorization;
/** Only concurrent validations coalesce; settled membership decisions are never cached. */
function coalesceAuthorization(validate) {
    var pending = new Map();
    return function (token, includeMembers) {
        var key = token + ':' + includeMembers;
        var previous = pending.get(key);
        if (previous)
            return previous;
        var request = Promise.resolve().then(function () { return validate(token, includeMembers); });
        if (pending.size < 2048) {
            pending.set(key, request);
            void request.finally(function () { if (pending.get(key) === request)
                pending.delete(key); }).catch(function () { });
        }
        return request;
    };
}
