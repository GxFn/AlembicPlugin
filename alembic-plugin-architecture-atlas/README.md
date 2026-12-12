# AlembicPlugin Architecture Atlas

给第一次接触 AlembicPlugin 的开发者、宿主适配维护者和发布审阅者使用。以「退款请求应设置超时」为教学案例，沿着一个问题，从双宿主入口找到实际代码、可观察结果和测试边界。

本图谱是独立的、本地运行的静态阅读器。源码基线为 2026-12-12 复核的 AlembicPlugin 0.3.0，提交 `7bcae635c20ff18cce41d462e2f472e429bb2e01`。Atlas 自身后续提交不会改变产品基线。

## 运行

从本目录运行，使用 Node.js 26.13.1 或更高版本和 npm。源码核验需要父仓与两套已检出的插件子模块。Core 导出从当前可读包清单核验。不会安装或激活 Alembic 插件。

```sh
npm ci
npm run dev
```

服务只监听回环地址。默认 [打开首页](http://127.0.0.1:55537/#/home)，冲突时读取终端打印的新地址，也可用 PORT 指定端口。修改后执行 `npm run build` 并刷新浏览器。浏览器直接读取本目录 dist 下的四个制品，无 CDN、业务后端或宿主权限依赖。把 dist 单独交给静态 HTTP 服务也可阅读。请勿使用 file 协议。

## 三种读法

- 先从[检索往返图](http://127.0.0.1:55537/#/flow/01)看一次请求与返回。初读用[项目总览](http://127.0.0.1:55537/#/guide/start)、[业务主线](http://127.0.0.1:55537/#/guide/journey)、[核心对象](http://127.0.0.1:55537/#/guide/objects)、[设计原则](http://127.0.0.1:55537/#/guide/principles)。时序图可按左右键逐步读，绿色标示当前双方和交接，手机也能在下方选择步骤。
- 调试先看[双宿主启动](http://127.0.0.1:55537/#/topic/02)和[Search 调用](http://127.0.0.1:55537/#/flow/11?edge=R-11-engine)。再切到[文件图](http://127.0.0.1:55537/#/files/11?edge=I-90a6374627)，用源码编号在图和表之间跳转。箭头从导入方指向被引用方。文件图的全图展开专题入口文件的全部直接引用，未递归拉入整个依赖闭包。点文件可查上游、下游和更多使用位置。
- 维护用[合同地图](http://127.0.0.1:55537/#/tools)、[情境对照](http://127.0.0.1:55537/#/cases)、[文件索引](http://127.0.0.1:55537/#/index)和[审阅台账](http://127.0.0.1:55537/#/ledger)。Codex 与 Claude Code 使用同一份源目录，宿主筛选还可选择基线采样时的会话可见名称。
- 全局搜索使用 / 或 ⌘/Ctrl K，支持符号、工具、相对路径及证据编号。点选关系后复制页面链接会包含关系或步骤。拖动平移，⌘/Ctrl 加滚轮缩放。全图用于看整体，阅读模式优先保留字号。主题与收藏只保存在当前浏览器。

## 工程与核验入口

|命令|职责|
|---|---|
|npm run typecheck|阅读器 TypeScript 严格检查|
|npm run check:structure|核对 23 个专题、登记表、路由、引用、定义、测试断言、图源及证据覆盖|
|npm run check:current|复扫 Git 文件和子模块固定点，比较每个文件的 SHA-256、AST、Core 导出和工具结构|
|npm run check:diagrams|比对图源、读者代码、全图关系数、渲染几何、四组回执和截图散列|
|npm run build|esbuild 构建静态站，打入脱敏的选定源码行与静态索引|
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

[专题规划](plans/PLAN.md) · [内容格式与证据](plans/method.md) · [源码库存](plans/inventory.json) · [逐文件索引](plans/file-index.json) · [静态依赖](plans/static.json) · [工具合同](plans/contracts.json) · [逐文档进度](plans/progress.md) · [按关系复核断言](plans/assertions.md) · [逐图审阅](plans/review.md) · [浏览器回执](plans/browser.json) · [源码问题](plans/issues.md) · [交付说明](plans/delivery.md)
