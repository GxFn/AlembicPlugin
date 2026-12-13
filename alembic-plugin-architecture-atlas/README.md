# AlembicPlugin Architecture Atlas

给第一次接触 AlembicPlugin 的开发者、宿主适配维护者和发布审阅者使用。以「退款请求应设置超时」为教学案例，沿着一个问题，从双宿主入口找到实际代码、可观察结果和测试边界。

本图谱是独立的、本地运行的静态阅读器。源码基线为 2026-12-12 复核的 AlembicPlugin 0.3.0，提交 `7bcae635c20ff18cce41d462e2f472e429bb2e01`。Atlas 自身后续提交不会改变产品基线。

## 运行

从本目录运行，使用 Node.js 26.13.1 或更高版本和 npm。源码核验需要父仓与两套已检出的插件子模块。Core 导出从当前可读包清单核验。不会安装或激活 Alembic 插件。

```sh
npm ci
npm run dev
```

服务只监听回环地址。访问终端显示的预览地址。也可[直接打开便携版](static/AlembicPlugin-Atlas.html#/home)。修改后执行 `npm run build` 并刷新浏览器。浏览器直接读取本目录 dist 下的四个制品，无 CDN、业务后端或宿主权限依赖。把 dist 单独交给静态 HTTP 服务也可阅读。分离的 dist 文件需要 HTTP 服务。单文件版将 JSON 和布局 Worker 一并嵌入，允许离线打开。

## 按问题选入口

- [业务推演](static/AlembicPlugin-Atlas.html#/flows)围绕「一次 MCP 调用到底做到了哪一步」展开。试试[严格发布无路由与引擎抛错](static/AlembicPlugin-Atlas.html#/flows/search/strict/R-11-offline?against=error&proof=test)、[已读作业与发起重扫](static/AlembicPlugin-Atlas.html#/flows/job/rescan/R-08-start?against=status&proof=source)、[工具就绪且规则不通过](static/AlembicPlugin-Atlas.html#/flows/guard/failed/R-12-status?against=passed&proof=test)。
- 对照时从左、右两列切换情境。按上、下方向键移动已选步骤。点原图可看到同一关系在当前条件下的证据，点工具名进入对应操作，返回后保留步骤与证据页签。手机可从证据底部返回本步。结局和本步的判断分别展示。

- 先看[给退款请求补上超时](static/AlembicPlugin-Atlas.html#/guide/journey)。选择[普通检索](static/AlembicPlugin-Atlas.html#/tools/alembic_search?operation=search)或[严格发布不可用](static/AlembicPlugin-Atlas.html#/cases/strict)，通过关系卡进入实现和断言，再返回原图。
- [文件入口](static/AlembicPlugin-Atlas.html#/files/07)只读直接引用。[运行路径](static/AlembicPlugin-Atlas.html#/flow/11)用条件选择与阶段定位展示真实调用。文件图中的虚线是类型引用，检索往返图中的绿色虚线表示回包。
- [业务旅程](static/AlembicPlugin-Atlas.html#/journeys)、[MCP 合同](static/AlembicPlugin-Atlas.html#/tools)和[证据台账](static/AlembicPlugin-Atlas.html#/ledger)服务不同问题。操作页默认选择一个实际分支，仍可打开“完整合同与注册依据”。

## 阅读与操作

- 先从[检索往返图](static/AlembicPlugin-Atlas.html#/flow/01)看一次请求与返回。初读用[项目总览](static/AlembicPlugin-Atlas.html#/guide/start)、[业务主线](static/AlembicPlugin-Atlas.html#/guide/journey)、[核心对象](static/AlembicPlugin-Atlas.html#/guide/objects)、[设计原则](static/AlembicPlugin-Atlas.html#/guide/principles)。时序图可按左右键逐步读，绿色标示当前双方和交接，手机也能在下方选择步骤。
- 调试先看[双宿主启动](static/AlembicPlugin-Atlas.html#/topic/02)和[Search 调用](static/AlembicPlugin-Atlas.html#/flow/11?edge=R-11-engine)。再切到[文件图](static/AlembicPlugin-Atlas.html#/files/11?edge=I-90a6374627)，用源码编号在图和表之间跳转。箭头从导入方指向被引用方。文件图的全图展开专题入口文件的全部直接引用，未递归拉入整个依赖闭包。点文件可查上游、下游和更多使用位置。
- 维护用[合同地图](static/AlembicPlugin-Atlas.html#/tools)、[情境对照](static/AlembicPlugin-Atlas.html#/cases)、[文件索引](static/AlembicPlugin-Atlas.html#/index)和[审阅台账](static/AlembicPlugin-Atlas.html#/ledger)。Codex 与 Claude Code 使用同一份源目录，宿主筛选还可选择基线采样时的会话可见名称。
- 全局搜索使用 / 或 ⌘/Ctrl K，支持业务问题、情境、返回字段、错误码、符号、工具、相对路径及证据编号。点选关系后复制页面链接会包含关系或步骤。拖动平移，⌘/Ctrl 加滚轮缩放。全图用于看整体，阅读模式优先保留字号。主题与收藏只保存在当前浏览器。

## 工程与核验入口

|命令|职责|
|---|---|
|npm run typecheck|阅读器 TypeScript 严格检查|
|npm run check:structure|核对 23 个专题、登记表、路由、引用、定义、测试断言、图源及证据覆盖|
|npm run check:current|复扫 Git 文件和子模块固定点，比较每个文件的 SHA-256、AST、Core 导出和工具结构|
|npm run check:diagrams|比对图源、读者代码、全图关系数、渲染几何、四组回执和截图散列|
|npm run build|esbuild 构建静态站与单文件 HTML，打入脱敏的选定源码行与静态索引|
|npm run check|类型、来源、结构、已保存的浏览器回执和独立构建|
|npm run browser|另启隔离站和临时浏览器，实际执行四尺寸验收，核对箭头两端和源码往返链接|
|npm run browser -- --probe|仅将试验截图与回执写入忽略的 .tmp|
|node scripts/gallery.mjs|构建后生成三类图的分组缩览，供人工查看|
|npm run review|在产品源码与 AST 一致时，为复核过的内容生成台账|

浏览器脚本使用 playwright-core 与本机 Chrome，可设置 ATLAS_CHROME 指向已安装的兼容 Chromium 可执行文件。脚本关闭临时浏览器和测试服务，保留独立的阅读服务。普通检查验证已保存的回执，不会偷偷重跑浏览器或改写指纹。安装目录的快照记录在 plans/artifacts.json，当前检查不会去访问个人安装缓存。截图见 [proof](proof/)。

## 更新顺序

1. 运行 `npm run check:current` 识别变化。先重读变化文件的真实入口、调用方和断言，再修改图文。不能用旧回执认证新运行包。
2. 产品基线确实迁移且已审阅时，在产品工作树干净的情况下运行 `node scripts/inventory.mjs --reviewed YYYY-MM-DD` 和 `node scripts/scan.mjs`。版本、清单或工具集合变化时同时复核跨版本叙述与检查器中的预期。单改图文不用移动基线。
3. 运行 `node scripts/stage.mjs` 逐题验证，再用 `npm run review` 登记。阅读器与内容变化后，用 `npm run browser`、`node scripts/gallery.mjs` 复查渲染与交互。
4. 执行 `npm run check`，检查 Git 范围只包含本目录，存档差异说明。禁止把静态证据改写成已完成的产品运行验证。

## 资料入口

[推演逐步依据](plans/walks.md) · [专题规划](plans/PLAN.md) · [内容格式与证据](plans/method.md) · [源码库存](plans/inventory.json) · [逐文件索引](plans/file-index.json) · [静态依赖](plans/static.json) · [工具合同](plans/contracts.json) · [逐文档进度](plans/progress.md) · [按关系复核断言](plans/assertions.md) · [逐图审阅](plans/review.md) · [按操作分支查证](plans/operations.md) · [条件路径](plans/paths.json) · [对照截图](proof/compare/) · [浏览器回执](plans/browser.json) · [源码问题](plans/issues.md) · [交付说明](plans/delivery.md)

运行 `node scripts/delivery.mjs` 可在浏览器回执与当前内容一致时重新生成[交付说明](plans/delivery.md)。[证据统计](plans/coverage.json)和网页台账使用同一分类结果，关联断言总数由直接与间接两类相加。本轮延续 [9cee3a3 交付](plans/history-9cee3a3-delivery.md)与[当时的浏览器回执](plans/history-9cee3a3-browser.json)。原始基线的运行记录位于 [1927413 历史回执](plans/history-1927413-browser.json)。
