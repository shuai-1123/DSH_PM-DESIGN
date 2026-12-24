"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.isPrototypeOnlyCreation = isPrototypeOnlyCreation;
/** Explicit discovery choice, never inferred from free-text mentions. */
function isPrototypeOnlyCreation(message) {
    return /^\s*\[form answers\s*[—–\-−]\s*discovery\]/i.test(message) &&
        /(?:pipeline\s*[:=]\s*proto_only|\[value:\s*proto_only\]|只需画原型\s*[\[（(]*value:\s*proto_only)/i.test(message);
}
