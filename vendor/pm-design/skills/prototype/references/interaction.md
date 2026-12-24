## 【交互表面硬规则】（生成时就必须遵守，禁止事后才补）

**原则：凡是用户能点进去看到的界面，生成时就必须是独立的 DOM 表面，禁止用「同页改文案 / 只 JS 换内容」冒充新页面。**

1. **列表点进详情 / 编辑 / 设置**：可以是另一张 `<section class="screen" …>`，用 `showScreen('id')` 切换；也可以是 `.modal` 或 `.drawer`。两种都可以。禁止只在列表屏里用 JS 改 innerHTML 假装进了详情。
2. **确认、表单、详情弹层**：必须是独立 `.modal` 或 `.drawer`，带稳定 `id` + `data-scope` + `data-parent-screen` 和遮罩。遮罩在页面和面板中间：盖住后面的页面，面板的 z-index 高于遮罩，遮罩不能盖住弹层里的内容。点击按钮只做 `classList.add('show')`，禁止没有独立节点、点完才拼 DOM。
3. **侧栏 / 抽屉配置**：必须是独立 `.drawer` + Overlay，同上。
4. **每个可打开表面**都要能在所属目录的“原型修改范围”中选中；`data-scope` 写当前业务目录名称，`data-title` 写具体页面或弹窗名称。
5. **页面呈现硬性规则**：能看见的列表、示例行、表单、页签和弹窗都直接写在 HTML 里。打开、关闭、切换优先用点击事件，作用在已经存在的节点上。不要用脚本把页面画出来，不要用 innerHTML 拼接列表。只有点一下要现场多出一行，或同一个弹窗要填入被点那一行的内容时，才写一小段脚本。HTML 里事先写齐所有 `.screen` / `.modal` / `.drawer`。Web 独立页面的菜单和顶部栏必须在动笔时就写在这一页的 section.screen 里面，作为它的子节点。结构是 section 自己横向排布：style="display:flex;flex-direction:row;align-items:stretch;width:100%;height:100vh"，里面先 aside 侧栏（拉满高度），再右侧一列，顶部是一整条页签。禁止把横排只写在不存在的 .app 上，也禁止写在 section 外面。查询区用 placeholder，查询和重置同一组不拆行。弹窗、抽屉、嵌入详情和手机页不要套用。已有页面已经有菜单和顶部栏时，小改保留它们，不要为了补框架重画整页。
6. **自检清单（输出前必须过一遍）**：
   - [ ] 影响范围每条都能在 HTML 里找到同名 `data-scope`（且在 `.modal`/`.drawer`/`.screen` 上，不在 overlay 上）
   - [ ] 详情可以是整页，也可以是弹窗或抽屉；弹层遮罩在页面之上、面板之下
   - [ ] 每个「点进去」的目标都有独立 `.screen` 或 `.modal`/`.drawer`
   - [ ] 所有弹层默认隐藏，仅 `.show` 可见
   - [ ] 没有「只有按钮、没有对应表面节点」的交互
   - [ ] 同目录弹窗的 `data-scope` 一致，`id` 唯一，`data-title` 清晰，宿主链可追溯
   - [ ] `openModal` / `closeModal` 同时控制面板 id 与 `id+'Overlay'` 遮罩
   - [ ] 每个弹窗均为 header/body/footer 纵向结构；标题、按钮没有被表格挤成竖排，宽表正文可滚动
   - [ ] 已有目标项均可正常跳转，缺少目标仅禁用该项；两者可在同一导航共存，没有无解释的无响应项或 toast/alert 占位跳转

### 正确示例（节选）

```html
<section class="screen active" id="list" data-scope="售后订单列表">…表格…</section>
<section class="screen" id="detail" data-scope="订单详情">…详情…</section>
<div class="modal-overlay" id="refundModalOverlay"></div>
<div class="modal" id="refundModal" data-scope="发起退款" data-parent-screen="list">…</div>
<script>
  function showScreen(id){ /* 切 .screen.active */ }
  function openModal(id){
    var overlay = document.getElementById(id + 'Overlay');
    var modal = document.getElementById(id);
    if (overlay) overlay.classList.add('show');
    if (modal) modal.classList.add('show');
  }
  function closeModal(id){
    var overlay = document.getElementById(id + 'Overlay');
    var modal = document.getElementById(id);
    if (overlay) overlay.classList.remove('show');
    if (modal) modal.classList.remove('show');
  }
</script>
```

### 错误示例（禁止）

- 只有 `list` 一屏，点「详情」用 JS 把表格换成详情 DOM
- 弹窗 HTML 不在文档里，点击时 `createElement` 现拼
- 影响范围写了「发起退款」，HTML 里却没有 `data-scope="发起退款"` 的节点
- 为二次确认弹窗随意创建新影响范围名，或省略宿主、稳定 id，导致无法定位修改
- 遮罩 `.modal-overlay` 上写 `data-scope`（联动只认面板节点）

## 交互入口与预览标记

- 可打开页面、详情、弹窗、抽屉的按钮提供 `data-pm-target="目标稳定id"`，并同时实现实际点击处理；元数据不能代替交互。
- 优先用可追踪的调用：`onclick="openModal('newModal')"`、`onclick="switchScreen('detail')"`。动态行参数可另传，但目标 id 保持固定，同一表面复用。
- 示例：`<button data-pm-target="newModal" onclick="openModal('newModal')">新增测评单</button>`，对应 `<div class="modal" id="newModal" data-scope="测评管理" data-title="新增测评单" data-parent-screen="assessmentList">…</div>`。
- 尚未实现的操作应禁用并说明原因，不生成空 onclick、空函数或仅 alert 的假交互。关闭/返回、遮罩、键盘焦点也要可用。
- 交互虚线和目标提示由预览器提供，不把标记图标、虚线、提示浮层写进业务 HTML。导出原型保留真实交互和目标元数据。
- 交付前逐个核对目标存在、id 不重复、点击能打开目标、关闭或返回能回到宿主；桌面与移动弹窗检查标题、表单、底部按钮纵向排列。

### 弹窗布局与显隐契约

- 新弹窗根面板显式声明 `flex-direction:column;align-items:stretch`，显示态使用 `display:flex`；遮罩负责居中，面板负责纵向排版，不能依赖预览层强制 flex。
- 标题、摘要、正文、底部按钮作为纵向子区块；标题与底部 `flex-shrink:0`，正文 `min-height:0;min-width:0;overflow:auto`，宽表在正文内滚动。
- 打开/关闭统一同步 `.show`；若同时使用 inline display，显示态必须与原布局一致，关闭清除 `.show` 并隐藏。
- 修改既有自定义 flex/grid 弹窗时保留其布局意图。交付前在实际预览中打开弹窗检查，不只检查单独 HTML：标题不竖排、摘要不挤成一列、底部可见、长内容可滚动。

