"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.PROTOTYPE_NO_CHANGE_MESSAGE = void 0;
exports.isMissingPrototypeNode = isMissingPrototypeNode;
exports.PROTOTYPE_NO_CHANGE_MESSAGE = '未识别到原型的修改内容，原型未修改。';
/** Missing nodes are a normal no-op; ambiguous nodes and permission/version
 * failures remain actionable errors. */
function isMissingPrototypeNode(reason) {
    return /节点 [^\r\n]+ 命中 0 次，无法安全编辑/.test(reason);
}
