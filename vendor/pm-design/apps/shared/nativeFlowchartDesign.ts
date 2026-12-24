/** Native adaptation of diagram-design's semantic shapes, concise labels and readable hierarchy.
 * Reference: https://github.com/cathrynlavery/diagram-design (MIT).
 * Guidance only: no hard node-count gate and no replacement of the native editable format.
 */
export const NATIVE_FLOWCHART_DESIGN_RULE=`【原生流程图设计规范】
先理清流程，再排版：区分主路径、判断分支、异常与回退；开始/结束用 start/end，动作用 process，真正的条件才用 decision。每个判断出口都写清条件，分支收敛关系明确，不制造没有业务依据的步骤。
一节点表达一个动作或判断，用“提交订单”“库存充足？”等简短中文，通常控制在一到两行。必要的完整业务规则保留在附近的说明节点中，不能为缩短文案丢失信息；说明不要孤立放到离主图很远的位置。
主流程通常从上到下，适合时间线时可从左到右；同一主链对齐，正常分支与异常分支方向一致。优先使用正交连线、就近连接和明确的汇合，减少交叉和过长折返；避免让连线穿过无关节点。
新建图稿建议处理节点宽 176–224、高 56–80；判断节点宽高 120–160；开始/结束宽 112–144、高 40–48。根据文案自适应，不重叠。普通节点之间边缘留白约 32–56，判断分支可适当增加间距；不要把十几个节点拉成几千像素的空白长链。
复杂流程按业务阶段组织，跨角色交接可用泳道。不得硬性限制节点数量、删减步骤或生成无入口的子流程；确实需要总览与详细图时，保留完整业务关系，并让用户能理解对应关系。
默认视图由原生画布负责。新建图稿不要输出为了“全图适配”而缩小的 viewport；现有图稿的局部修改保留稳定节点 ID、未涉及的位置、尺寸、连线与表格。只在用户要求重排或已有明显重叠时调整相关布局。
交付仍是完整的原生流程图 JSON，不改成 HTML/SVG/Mermaid，不声称未发生的保存。`;
