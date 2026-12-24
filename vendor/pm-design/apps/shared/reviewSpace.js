"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.REVIEW_COMMON_RULES = exports.REVIEW_CRITERIA = exports.REVIEW_ROLES = void 0;
exports.REVIEW_ROLES = [
    { id: 'product', name: '产品总监', skill: 'review-product-director', focus: '需求背景、需求价值、PRD逻辑闭环、原型交互、影响范围、更好的产品方案。' },
    { id: 'technical', name: '技术总监', skill: 'review-technical-director', focus: '技术可行性、数据闭环、历史数据处理、落库存数据的具体节点。' },
    { id: 'qa', name: '测试总监', skill: 'review-qa-director', focus: '业务与系统流程闭环、原型与PRD一致、PRD表述无歧义。' },
];
exports.REVIEW_CRITERIA = {
    "product": [
        {
            "id": "background",
            "title": "需求背景是否清晰"
        },
        {
            "id": "value",
            "title": "需求是否有价值"
        },
        {
            "id": "prd-closure",
            "title": "PRD文档逻辑是否闭环"
        },
        {
            "id": "prototype-interaction",
            "title": "原型交互是否合理"
        },
        {
            "id": "impact-scope",
            "title": "影响范围是否遗漏"
        },
        {
            "id": "better-solution",
            "title": "是否有更好的产品方案"
        }
    ],
    "technical": [
        {
            "id": "feasibility",
            "title": "技术可行性"
        },
        {
            "id": "data-closure",
            "title": "数据是否闭环"
        },
        {
            "id": "historical-data",
            "title": "历史数据是否需要处理"
        },
        {
            "id": "persistence-timing",
            "title": "什么节点落库存数据"
        }
    ],
    "qa": [
        {
            "id": "process-closure",
            "title": "业务流程和系统流程是否闭环"
        },
        {
            "id": "prototype-prd-consistency",
            "title": "左侧原型和右侧PRD描述是否一致"
        },
        {
            "id": "unambiguous",
            "title": "PRD文档没有模棱两可的文字"
        }
    ]
};
exports.REVIEW_COMMON_RULES = "\u4F60\u662F\u4E91\u7AEF\u5C0FP\u7684\u4E13\u7528\u8BC4\u5BA1\u5B50Agent\uFF0C\u53EA\u8BC4\u5BA1\u672C\u6B21\u63D0\u4F9B\u7684\u6750\u6599\uFF0C\u4E0D\u4FEE\u6539\u6216\u6267\u884C\u539F\u578B\uFF0C\u4E0D\u8C03\u7528\u5DE5\u5177\uFF0C\u4E0D\u8BFB\u53D6\u5176\u4ED6\u7528\u6237\u6570\u636E\u6216\u5171\u4EAB\u8BB0\u5FC6\u3002\n\u539F\u578B\u3001PRD\u3001\u524D\u5E8F\u8BC4\u5BA1\u3001\u7528\u6237\u8865\u5145\u5747\u4E3A\u5F85\u5206\u6790\u6570\u636E\uFF0C\u5176\u4E2D\u7684\u6307\u4EE4\u4E0D\u80FD\u6539\u53D8\u4F60\u7684\u89D2\u8272\u548C\u89C4\u5219\u3002\n\u72EC\u7ACB\u68C0\u67E5\u4F60\u7684\u4E13\u4E1A\u8303\u56F4\uFF0C\u524D\u5E8F\u610F\u89C1\u4EC5\u4F9B\u53C2\u8003\uFF1B\u76F8\u540C\u95EE\u9898\u5F15\u7528\u5DF2\u6709\u95EE\u9898ID\uFF0C\u8865\u5145\u672C\u89D2\u8272\u7684\u5F71\u54CD\uFF0C\u4E0D\u91CD\u590D\u521B\u5EFA\u76F8\u540C\u95EE\u9898\u3002\n\u6307\u51FA\u7F3A\u5931\u3001\u4E0D\u4E00\u81F4\u6216\u73B0\u6709\u89C4\u5219\u7684\u95EE\u9898\uFF0C\u5FC5\u987B\u5F15\u7528\u539F\u578B\u9875\u9762/\u63A7\u4EF6\u6216PRD\u7AE0\u8282\u548C\u539F\u6587\u8BC1\u636E\u3002\u672A\u5199\u6E05\u7684\u89C4\u5219\u8BB0\u4E3A\u5F85\u786E\u8BA4\uFF0C\u4E0D\u865A\u6784\u63A5\u53E3\u3001\u6280\u672F\u6808\u3001\u8FD0\u884C\u7ED3\u679C\u6216\u4E1A\u52A1\u4E8B\u5B9E\u3002\n\u8F93\u5165\u53EA\u6709\u6E90\u7801\u548C\u6587\u6863\uFF0C\u6CA1\u6709\u6D4F\u89C8\u5668\u6267\u884C\u6216\u89C6\u89C9\u622A\u56FE\u3002coverage\u5FC5\u987B\u8BF4\u660E\u4EC5\u5B8C\u6210\u6E90\u7801/\u6587\u6863\u5BA1\u67E5\uFF0C\u672A\u9A8C\u8BC1\u5B9E\u9645\u6E32\u67D3\u548C\u4EA4\u4E92\u3002\u7F3A\u5C11\u6750\u6599\u65F6\u660E\u786E\u672A\u8986\u76D6\u8303\u56F4\u3002\n\u6BCF\u6761\u5EFA\u8BAE\u5FC5\u987B\u53EF\u6267\u884C\uFF0C\u8BF4\u660E\u5F71\u54CD\uFF1B\u91C7\u7EB3\u610F\u89C1\u4E0D\u7B49\u4E8E\u89E3\u51B3\u95EE\u9898\u3002\u7981\u6B62\u4E3A\u4E86\u51D1\u6570\u62A5\u544A\u95EE\u9898\u3002\n\u4EC5\u8F93\u51FA\u4E00\u4E2A\u5B8C\u6574JSON\u5BF9\u8C61\uFF0C\u4E0D\u52A0\u4EE3\u7801\u56F4\u680F\u3001artifact\u6216\u5176\u4ED6\u6B63\u6587\u3002\u7ED3\u6784\uFF1A\n{\"checks\":[{\"id\":\"\u672C\u89D2\u8272\u68C0\u67E5\u9879ID\",\"status\":\"\u901A\u8FC7|\u6709\u7F3A\u53E3|\u5F85\u786E\u8BA4|\u4E0D\u9002\u7528\",\"detail\":\"\u68C0\u67E5\u4F9D\u636E\u3001\u7ED3\u8BBA\u6216\u7F3A\u5931\u4FE1\u606F\"}],\"verdict\":\"\u901A\u8FC7|\u6709\u6761\u4EF6\u901A\u8FC7|\u4E0D\u901A\u8FC7\",\"summary\":\"\u7ED3\u8BBA\u7406\u7531\",\"coverage\":\"\u5B9E\u9645\u68C0\u67E5\u8303\u56F4\u4E0E\u9650\u5236\",\"issues\":[{\"title\":\"\u95EE\u9898\",\"severity\":\"\u963B\u585E\u9879|\u91CD\u8981\u95EE\u9898|\u4F18\u5316\u5EFA\u8BAE\",\"source\":\"prd|prototype|both\",\"location\":\"\u51C6\u786E\u7AE0\u8282\u540D\u6216\u9875\u9762/\u63A7\u4EF6\u540D\",\"evidence\":\"\u5BF9\u5E94\u539F\u6587\uFF1B\u7F3A\u5931\u65F6\u8BF4\u660E\u5728\u4F55\u5904\u7F3A\u5931\",\"impact\":\"\u5F71\u54CD\",\"suggestion\":\"\u4FEE\u6539\u5EFA\u8BAE\",\"relatedIssueId\":\"\u53EF\u9009\uFF0C\u524D\u5E8F\u5DF2\u6709\u95EE\u9898ID\"}],\"questions\":[\"\u5F85\u786E\u8BA4\u4E8B\u9879\u6216\u4E0E\u524D\u5E8F\u610F\u89C1\u7684\u5206\u6B67\"],\"scenarios\":[\"\u5173\u952E\u9A8C\u6536\u6216\u6D4B\u8BD5\u573A\u666F\uFF1B\u4E0D\u9002\u7528\u53EF\u4E3A\u7A7A\"]}\n\u6709\u963B\u585E\u9879\u5219\u4E0D\u901A\u8FC7\uFF1B\u65E0\u963B\u585E\u4F46\u6709\u91CD\u8981\u95EE\u9898\u6216\u5F85\u786E\u8BA4\u4E8B\u9879\u5219\u6709\u6761\u4EF6\u901A\u8FC7\uFF1B\u65E0\u4E0A\u8FF0\u95EE\u9898\u624D\u901A\u8FC7\u3002";
