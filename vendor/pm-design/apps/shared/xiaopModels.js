"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.visibleXiaopModels = visibleXiaopModels;
exports.selectedXiaopModel = selectedXiaopModel;
/** Routing aliases are accepted by the gateway but should not duplicate user choices. */
function visibleXiaopModels(models) {
    var seen = new Set();
    return models.filter(function (model) {
        if (!model.id || seen.has(model.id) || /·\s*(别名|原厂)|·.*下线/.test(model.name))
            return false;
        seen.add(model.id);
        return true;
    });
}
var modelAliases = {
    'minimax-m-3-0': 'minimax-m3', 'glm-5-3': 'glm-5.3', 'glm-5-2': 'glm-5.2', 'minimax-m-2-7': 'minimax-m2.7',
    'deepseek/deepseek-flash': 'deepseek-v4.1-flash-1017',
    'deepseek/deepseek-v4-pro-0813': 'deepseek-v4-pro-0813',
};
function selectedXiaopModel(models, previous, defaultModel) {
    var _a;
    if (defaultModel === void 0) { defaultModel = ''; }
    var _loop_1 = function (candidate) {
        var canonical = modelAliases[candidate] || candidate;
        if (models.some(function (model) { return model.id === canonical; }))
            return { value: canonical };
    };
    for (var _i = 0, _b = [previous, defaultModel]; _i < _b.length; _i++) {
        var candidate = _b[_i];
        var state_1 = _loop_1(candidate);
        if (typeof state_1 === "object")
            return state_1.value;
    }
    return ((_a = models[0]) === null || _a === void 0 ? void 0 : _a.id) || defaultModel;
}
