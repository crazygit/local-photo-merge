# 预览图叠加交互 UI 重构 — Design Spec

日期：2026-05-13
状态：待实现
关联 PR：[#1](https://github.com/crazygit/local-photo-merge/pull/1) `feature/ui-improvements`

## 1. 背景与目标

当前页面采用"左侧照片列表 + 右侧预览"的双面板布局。用户反馈左侧列表占用了大量空间且存在控件复用——每张照片下方有一组按钮，预览区只能被动显示结果。

**目标：** 删除左侧列表，把所有图片操作（旋转、删除、排序）直接做到右侧预览图的对应缩略格上。简化页面结构，让"调整哪张图就在哪张图上操作"。

## 2. 范围

### In scope
- `local-photo-merge.html` 内所有左侧列表相关的 HTML / CSS / JS 删除或重构
- 预览区上方叠加可交互的 HTML overlay 层，按 layout grid 复刻每张图的位置
- 顶部新增两行工具栏（动作 + 配置）
- 增加"+ 添加照片"占位格
- 测试套件相应更新（`local-photo-merge.test.mjs`）

### Out of scope
- 后端、上传、图片处理算法本身（`mergeImages` / `compressCanvasToTarget` 不动）
- 隐私提示卡片、页脚（保留）
- 国际化、主题切换

## 3. 决策摘要（来自 brainstorming）

| 议题 | 决策 |
|---|---|
| 排序交互 | **A** — 整张图作为拖拽单元；每张图 hover 显示 ↺ ↻ ↕ ×，按 ↕ 拖动整张图换位 |
| 配置控件位置 | **A** — 顶部工具栏常驻一行 |
| 空状态 + 拖拽 | **A** — 整个预览区当 drop zone（仅空状态）；有图后窗口拖文件触发全屏 dim 提示 |
| 末尾占位 | 加一个虚线 `+` 添加格，永远在 grid 最后一格 |

## 4. 页面结构（重构后）

```
<main class="app">
  <div class="privacy-card">…保留…</div>

  <header class="toolbar">
    <div class="toolbar-row toolbar-actions">
      <button id="fileTrigger">+ 选择照片</button>
      <button id="clearButton">清空</button>
      <span class="status">5 张照片</span>
    </div>
    <div class="toolbar-row toolbar-config">
      <label>合并布局 <select id="layoutSelect">…</select></label>
      <label>间距 px <input id="spacingInput" type="number"></label>
      <label>生成文件最大MB <input id="maxSizeInput" type="number"></label>
      <label>背景色 <input id="backgroundColorInput" type="color" value="#ffffff"></label>
      <button id="mergeButton" class="primary-button">生成合并图</button>
    </div>
  </header>

  <section class="preview-area">
    <div class="preview-meta">
      <span id="previewHint">预览（按 ↕ 拖动可调换顺序）</span>
      <span id="previewSize">预览尺寸 5416 × 4801</span>
    </div>

    <!-- 关键：HTML overlay 层 -->
    <div class="preview-stage">
      <canvas id="previewCanvas"></canvas>
      <div id="overlayGrid" class="overlay-grid">
        <!-- 由 renderOverlay() 按 computeLayout 动态渲染 -->
        <div class="overlay-cell" data-id="…">
          <span class="overlay-badge">1</span>
          <div class="overlay-actions">
            <button class="overlay-btn handle">↕</button>
            <button class="overlay-btn" data-action="rotate-left">↺</button>
            <button class="overlay-btn" data-action="rotate-right">↻</button>
            <button class="overlay-btn danger" data-action="remove">×</button>
          </div>
        </div>
        <!-- ...更多图... -->
        <div class="overlay-cell add-cell" id="addCell">+</div>
      </div>

      <!-- 空状态：占满 stage，覆盖 canvas -->
      <div id="emptyDropzone" class="dropzone-full" hidden>
        <div class="icon">🖼️</div>
        <p>把照片拖到这里，或点上方"选择照片"</p>
      </div>

      <!-- 追加状态：拖文件进窗口时显示 -->
      <div id="appendOverlay" class="dropzone-overlay" hidden>松开鼠标即可追加</div>
    </div>
  </section>

  <input type="file" id="fileInput" accept="image/*" multiple hidden>

  <footer class="site-footer">…保留…</footer>
</main>
```

**删除：** `.workspace` 双面板、`<aside class="panel">` 整块照片列表、`.photo-list / .photo-item / .photo-meta / .thumb / .thumb-wrap / .photo-tools / .icon-button / .overlay-btn (旧定义) / .control-grid` CSS、HTML 中的列表渲染容器、`renderPhotoList` 函数。

**`refs` 调整：**

| 原 ref | 处置 |
|---|---|
| `fileInput` | 保留 |
| `dropZone` | 删除（语义并入 `emptyDropzone` + window-level drag listener） |
| `photoList` | 删除 |
| `layoutSelect` / `spacingInput` / `maxSizeInput` / `backgroundColorInput` | 保留（移到顶部 toolbar） |
| `mergeButton` / `clearButton` | 保留 |
| `previewCanvas` | 保留 |
| `statusText` | 删除；内容（错误/进度）改写到 `previewHint` |
| `outputInfo` | 删除；内容（文件大小/缩放说明）改写到 `previewHint` 或附加到 `previewSize` 同一行 |

新增 ref：`overlayGrid` / `addCell` / `emptyDropzone` / `appendOverlay` / `previewHint` / `previewSize`。`setStatus(message, isError)` 改为写到 `previewHint`，错误时套 `.error` 样式。

**保留并复用：** `state`、`mergeImages` / `compressCanvasToTarget` / `computeLayout` / `drawRotatedImage` / `formatBytes` / `escapeHtml` / `schedulePreviewUpdate` / `updatePreview` / `copyCanvasToPreview` / `downloadBlob` / `addFiles` / `removeItem` / `rotateItem` / `clearAll`。

## 5. 关键交互细节

### 5.1 Overlay grid 同步预览 layout

新增 `renderOverlay()`，在 `updatePreview()` 完成后调用：

1. 读取 `state.items` 和当前 `layoutSelect.value`
2. 调 `computeLayout(state.items.length, layoutValue)` 得到 `{ rows, cols }`
3. 设置 `#overlayGrid` 的 `grid-template-columns: repeat(cols, 1fr)` 与 `grid-template-rows: repeat(rows, 1fr)`
4. 按 `state.items` 顺序生成 `.overlay-cell`，每个 cell 内含 badge + actions
5. 在最后追加 `#addCell`（一个固定的"+"）

**hit-test 完全靠 DOM**——不在 canvas 像素上做坐标计算，省一大段易错代码。

### 5.2 拖拽排序

- 整张图（`.overlay-cell`）作为拖拽单元 —— ↕ 是手柄，**触发拖拽**，被拖动的是整张缩略格本身
- SortableJS 接到 `#overlayGrid`，配置：
  - `handle: ".overlay-btn.handle"`：必须按 ↕ 才能开始拖（避免与旋转/删除按钮冲突）
  - `filter: ".add-cell"`：禁止 `+` 占位被拖动或被换到中间
  - `onEnd`：按 DOM 顺序（排除 `#addCell`）重排 `state.items` → `schedulePreviewUpdate()` → `renderOverlay()`

### 5.3 "+" 添加占位

- 始终是 grid 的最后一格，纯 HTML 不参与 `state.items`
- 点击 → `refs.fileInput.click()`
- 视觉为虚线框，hover 变绿（与主题色 `--accent` 呼应）

### 5.4 hover / 触屏 / 键盘

```css
.overlay-cell .overlay-actions { opacity: 0; pointer-events: none; }
.overlay-cell:hover .overlay-actions,
.overlay-cell:focus-within .overlay-actions,
.overlay-cell.is-active .overlay-actions {
  opacity: 1;
  pointer-events: auto;
}
```

- **桌面**：hover 显示
- **触屏**：监听 `pointerdown`，给被点中的 cell 加 `.is-active`，再点别处或第二次点同一格收回
- **键盘**：tab 进入按钮自动触发 `:focus-within`

### 5.5 角标

每张 cell 左上角常驻 `.overlay-badge`（数字 1...N），不必 hover 就能看出当前顺序。

### 5.6 拖文件追加

- 在 `window` 上监听 `dragenter` / `dragover` / `dragleave` / `drop`
- 拖入时显示 `#appendOverlay`（绝对定位覆盖 stage，半透明 + 虚线）
- `drop` 时调用 `addFiles(e.dataTransfer.files)`，无论当前预览是否已有图

### 5.7 空状态

- `state.items.length === 0` 时：`#emptyDropzone` 显示，`#overlayGrid` 隐藏，canvas 清空
- 配置控件不禁用（保持简单），但 `mergeButton.disabled = true`
- 切换由 `renderOverlay()` 在每次状态变更后统一处理（`addFiles` / `removeItem` / `clearAll` 的现有调用链已经走 `schedulePreviewUpdate`，新增 `renderOverlay()` 调用即可）

## 6. 测试影响

`local-photo-merge.test.mjs` 全部 9 个用例核对：

| 测试 | 状态 | 说明 |
|---|---|---|
| page exposes the expected local photo merge controls | ✅ 不影响 | id 全保留 |
| page embeds SortableJS and keeps image processing local | ✅ 不影响 | 仍内嵌、无 fetch |
| page implements merge and target-size compression helpers | ✅ 不影响 | 函数名保留 |
| page automatically downloads after generating the merged JPG | ✅ 不影响 | downloadBlob 保留 |
| page escapes local filenames and uses compatible id generation | ✅ 不影响 | escapeHtml 保留 |
| page refreshes preview after image and control changes | ✅ 不影响 | 老断言（`addFiles/removeItem/rotateItem/onEnd → schedulePreviewUpdate`）全部继续成立 |
| **page keeps the preview visible while the photo controls scroll** | ❌ 整个删除 | 这条专测"双面板 sticky"，新设计是单列上下结构，断言全部不再适用 |
| page uses a modern theme and prominent privacy message | ✅ 不影响 | privacy 卡片 + 设计 token 保留 |
| README describes offline usage without CDN dependency | ✅ 不影响 | README 不动 |

**新增一个测试** `page renders preview overlay grid and add-cell`，断言：
- 存在 `id="overlayGrid"` 和 `id="addCell"`
- 存在 `function renderOverlay`
- `addFiles` / `removeItem` / `rotateItem` / `onEnd` 都触发 `renderOverlay()` 或保持触发 `schedulePreviewUpdate()`
- 不存在旧的 `.photo-list` / `.photo-item` / `class="photo-meta"` 选择器

## 7. 隐私护栏（保持）

- 不引入 `fetch` / `XMLHttpRequest` / `FormData`
- 不加 `<script src=...>` 或外部 `<link href="https://...">`
- SortableJS 仍 base64 内嵌

## 8. 不做的事（YAGNI）

- ❌ 不做"已选图按设备分组"或"标签"功能
- ❌ 不做撤销 / 重做
- ❌ 不做"双击放大查看原图"
- ❌ 不做"按比例锁定布局"或自定义 cols 输入

## 9. 风险与缓解

| 风险 | 缓解 |
|---|---|
| Overlay grid 与 canvas 像素位置不完全对齐（不同 layout 间距时） | overlay 不试图贴合像素，按 grid 公平分配；视觉上由 `gap` 与 canvas 内 `spacing` 大致对应即可，用户能识别"这是第 N 张"就够了 |
| 触屏 `.is-active` 被忽略导致按不到按钮 | 在 cell 上同时绑 `pointerdown` 和 `click`；确保第一次 tap 后 overlay 已显示 |
| SortableJS `filter` 与 `handle` 同时设置时少数版本兼容性问题 | 已嵌的 v1.15.7 支持，PR review 时 manually 验证 |
| 拖入文件追加时与浏览器默认打开图片冲突 | `dragover.preventDefault()` 必须，已是常规做法 |
