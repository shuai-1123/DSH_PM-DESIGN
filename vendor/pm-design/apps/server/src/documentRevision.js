"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.documentBaseRevision = documentBaseRevision;
/** Empty team documents start at revision 0; only absent revisions use the legacy default. */
function documentBaseRevision(document) {
    var _a;
    return Number((_a = document === null || document === void 0 ? void 0 : document.revision) !== null && _a !== void 0 ? _a : 1);
}
