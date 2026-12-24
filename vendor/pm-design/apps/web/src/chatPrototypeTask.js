"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.needsPrototypeScopePlan = needsPrototypeScopePlan;
var prototypeStreamingRequest_1 = require("../../shared/prototypeStreamingRequest");
var prototypePagePlan_1 = require("../../shared/prototypePagePlan");
/** New pages confirm their inventory; existing edits retain the legacy workflow. */
function needsPrototypeScopePlan(input) {
    return !(input.hasCurrentScope && !input.hasCurrentPage) && input.kind === 'prototype' && Boolean(input.templateId) && (0, prototypeStreamingRequest_1.prototypeRequestCreatesPage)(input.message, Boolean(input.hasCurrentPage)) && !(0, prototypePagePlan_1.parseConfirmedPrototypePagePlan)(input.message);
}
