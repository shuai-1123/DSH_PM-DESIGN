"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.validPrototypePlatform = validPrototypePlatform;
exports.resolvePrototypePlatform = resolvePrototypePlatform;
function validPrototypePlatform(value) {
    return value === 'web' || value === 'mobile' ? value : null;
}
function resolvePrototypePlatform(attrs, bound) {
    return validPrototypePlatform(bound) || validPrototypePlatform(attrs['data-pm-platform']) || validPrototypePlatform(attrs['data-platform']);
}
