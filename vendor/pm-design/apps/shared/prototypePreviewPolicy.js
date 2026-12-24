"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.canStreamNewPrototype = canStreamNewPrototype;
/** New prototypes may stream; an existing formal prototype stays stable during edits. */
function canStreamNewPrototype(existingHtml) { return !String(existingHtml || '').trim(); }
