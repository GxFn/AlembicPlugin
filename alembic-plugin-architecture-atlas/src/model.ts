import {
  Activity,
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  BookMarked,
  Bookmark,
  BookOpen,
  Box,
  Boxes,
  Braces,
  Check,
  ChevronDown,
  ChevronRight,
  CircleDot,
  Code,
  Compass,
  createElement,
  Database,
  FileCode,
  FlaskConical,
  Focus,
  GitBranch,
  History,
  Layers,
  LayoutGrid,
  Link,
  List,
  Maximize,
  Menu,
  Minimize,
  Monitor,
  Moon,
  MousePointer2,
  Move,
  Network,
  Notebook,
  Orbit,
  Package,
  PanelLeft,
  PanelRight,
  RefreshCcw,
  RotateCcw,
  Route,
  Scan,
  ScanSearch,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  SquareCheck,
  Star,
  Sun,
  Terminal,
  Waypoints,
  Workflow,
  X,
  Zap,
  ZoomIn,
  ZoomOut,
} from 'lucide';

const icons = {
  Layers,
  Box,
  Orbit,
  Workflow,
  ShieldCheck,
  BookOpen,
  Menu,
  X,
  Network,
  ZoomIn,
  ZoomOut,
  Maximize,
  Minimize,
  RotateCcw,
  Scan,
  Move,
  Monitor,
  PanelLeft,
  PanelRight,
  ArrowLeft,
  ArrowRight,
  ChevronRight,
  ChevronDown,
  Sun,
  Moon,
  Link,
  Bookmark,
  Search,
  LayoutGrid,
  List,
  GitBranch,
  FileCode,
  Star,
  Waypoints,
  Focus,
  Check,
  SlidersHorizontal,
  ArrowUpRight,
  Code,
  Terminal,
  Package,
  Compass,
  Braces,
  ScanSearch,
  Database,
  Zap,
  Route,
  Notebook,
  FlaskConical,
  BookMarked,
  Boxes,
  Activity,
  History,
  CircleDot,
  RefreshCcw,
  SquareCheck,
  MousePointer2,
};
export const icon = (name: string) => createElement(icons[name as keyof typeof icons] || Box).outerHTML;
export const esc = (s: unknown) =>
  String(s ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
export const q = <T extends HTMLElement = HTMLElement>(sel: string, root: ParentNode = document) =>
  root.querySelector<T>(sel)!;
export const all = (sel: string, root: ParentNode = document) => [
  ...root.querySelectorAll<HTMLElement>(sel),
];
export const btn = (op: string, title: string, ic: string, text = '') =>
  `<button data-act="${op}" title="${esc(title)}" aria-label="${esc(title)}">${ic ? icon(ic) : ''}${text}</button>`;
export type Ref = {
  path: string;
  line: number;
  symbol: string;
  snippet: string;
  test?: string;
  assertion?: string;
};
export type Edge = {
  level?: string;
  role?: string;
  scope?: string;
  check?: Ref;
  related?: Ref[];
  id: string;
  from: string;
  to: string;
  label?: string;
  why?: string;
  branch?: string;
  ref?: Ref;
  kind?: string;
  line?: number;
  spec?: string;
  members?: { name: string; local: string; type: boolean; uses: number[] }[];
};
export type Meta = {
  diagramId: string;
  viewType: string;
  truthKind: string;
  sourceFingerprint: string;
  sourcePaths: string[];
  testPaths: string[];
  schemaPaths: string[];
  verifiedAt: string;
  baselineCommit: string;
};
export type Topic = { id: string; title: string; group: string; question: string };
export type RoutePath = { key: string; label: string; summary: string; ids: string[] };
export type Doc = Topic & {
  conditions: {
    branch: string;
    edge: string;
    label: string;
    why: string;
    at: Ref;
    check: Ref;
    scope: string;
  }[];
  stages: { title: string; ids: string[] }[];
  routes: RoutePath[];
  entryIds: string[];
  note: string;
  noteTitle: string;
  filesIntro: string;
  flowIntro: string;
  evidence: Ref[];
  body: string;
  type: string;
  questionGraph: string;
  main: string[];
  flow: Edge[];
  checks: Ref[];
  metadata: Meta;
  graph: Meta;
  edgeIds: string[];
  allIds: string[];
};
export type Operation = {
  key: string;
  title: string;
  effect: string;
  input: string;
  handler: string;
  target: Ref;
  refs: Ref[];
  success: string;
  failure: string;
  samples: Ref[];
  bound: string;
  topic: string;
  branch: string;
  edge: string;
};
export type Tool = {
  operations: Operation[];
  field: string;
  hosts: string[];
  name: string;
  topic: string;
  module: string;
  title: string;
  effect: string;
  skill: string;
  input: string;
  handler: string;
  handlers: Ref[];
  labels: string[];
  service: string;
  core: string;
  success: string;
  failure: string;
  host: string;
  refs: Ref[];
  sample: Ref;
  level: string;
  schema: string;
  metadata: Meta;
};
export type Case = {
  branch: string;
  id: string;
  title: string;
  condition: string;
  result: string;
  topic: string;
  edge: string;
  check: Ref;
};
export type WalkStep = {
  id: string;
  topic: string;
  branch: string;
  phase: number;
  actor: string;
  title: string;
  fact: string;
  refs: Ref[];
  checks: Ref[];
  scope: string;
  level: string;
};
export type WalkCase = {
  id: string;
  label: string;
  op: string;
  values: string[];
  outcome: string;
  effect: string;
  steps: WalkStep[];
};
export type Walk = {
  id: string;
  name: string;
  tool: string;
  topic: string;
  title: string;
  intro: string;
  note: string;
  fields: string[];
  inputs: number;
  request: number[];
  wire: number[];
  cases: WalkCase[];
};
export type Atlas = {
  walks: Walk[];
  docs: Doc[];
  topics: Topic[];
  files: { path: string; kind: string; sha: string; size: number }[];
  edges: Edge[];
  defs: Record<string, [string, number, number, string][]>;
  baseline: { version: string; commit: string; date: string };
  tools: Tool[];
  cases: Case[];
  observed: { date: string; names: string[]; prior: string };
  coverage: { total: number; direct: number; indirect: number; linked: number; sourceOnly: number };
};
const inline = document.querySelector('#atlas-inline')?.textContent;
export const db: Atlas & ExtraData = inline
  ? JSON.parse(inline)
  : await fetch('./atlas.json').then((r) => r.json());
export const kind = (p: string) =>
  p.includes('alembic-claude') || p.endsWith('/ClaudeCodeHostAdapter.ts')
    ? 'Claude Code'
    : p.includes('alembic-codex') || p.endsWith('/CodexHostAdapter.ts')
      ? 'Codex'
      : p.startsWith('@alembic')
        ? 'Core 包'
        : p.startsWith('lib/service') || p.includes('/injection/') || p.includes('/repository/')
          ? '服务'
          : p.includes('/recipe-pipeline/')
            ? '生成管线'
            : p.includes('/mcp/') || p.includes('schemas')
              ? 'MCP 合同'
              : p.startsWith('lib/') || p.startsWith('bin/')
                ? '宿主运行时'
                : p.startsWith('scripts/')
                  ? '构建'
                  : p.startsWith('dist/')
                    ? '制品'
                    : '外部依赖';
export const short = (p: string) => (p.startsWith('@') ? p : p.split('/').at(-1)!);
// 原文保留上下文，但把真正命中的一行和相邻行分开显示。测试只显示命中的断言。
export function proof(r: Ref) {
  const line = r.line === 1 ? 1 : r.line - 1;
  const code = r.assertion
    ? esc(r.assertion)
    : r.snippet
        .split('\n')
        .map((s, i) => {
          const n = line + i;
          return `<span class="codeLine${n === r.line ? ' anchorLine' : ''}"><span aria-hidden="true">${n}</span>${esc(s)}</span>`;
        })
        .join('');
  return `<details class="proof"><summary><code>${esc(r.path)}:${r.line}</code> ${esc(r.symbol)}</summary>${r.test ? `<p>${esc(r.test)}</p>` : ''}<pre>${code}</pre><a href="#/index?path=${encodeURIComponent(r.path)}&line=${r.line}">查看文件与关联关系 ↗</a></details>`;
}
export const member = (e: Edge) =>
  (e.members || [])
    .map(
      (m) =>
        (m.type ? 'type ' : '') +
        m.name +
        (m.local !== m.name ? ` → ${m.local}` : '') +
        (m.uses.length ? ` · L${m.uses.join(', ')}` : ''),
    )
    .join(' / ');
export const edgeText = (e: Edge) =>
  [
    e.id,
    e.from,
    e.to,
    e.label,
    e.why,
    e.branch,
    e.spec,
    e.ref?.symbol,
    e.scope,
    e.check?.path,
    e.ref?.path,
    ...(e.related || []).map((r) => `${r.path}:${r.line}`),
    member(e),
  ].join(' ');
export const match = (text: string, term: string) =>
  term
    .toLowerCase()
    .trim()
    .split(/\s+/)
    .every((w) => text.toLowerCase().includes(w));
export function notify(s: string) {
  const t = q('#toast');
  t.textContent = s;
  t.classList.add('on');
  setTimeout(() => t.classList.remove('on'), 2100);
}
export type Handoff = {
  check?: Ref;
  scope?: string;
  level?: string;
  id: string;
  from: string;
  to: string;
  label: string;
  why: string;
  fact: string;
  branch: string;
  ref: Ref;
  edge?: string;
};
export type Journey = {
  actors: string[];
  id: string;
  title: string;
  scope: string;
  items: Handoff[];
  metadata: Meta;
};
export type Guide = { id: string; title: string; body: string; related: string[]; metadata: Meta };
type Artifact = {
  version: string;
  core: string;
  commit: string | null;
  names: string[];
  declaredDistHash: string;
  entryHash: string;
  references: { file: string; hash: string; anchors: [number, string][] }[];
};
export type ExtraData = {
  guides: Guide[];
  journeys: Journey[];
  artifacts: { cache: Artifact; dist: Artifact };
  sampleLines: Record<string, Record<string, string>>;
};
export function stamp(m: Meta) {
  return `<details class="stamp"><summary>来源与复核记录　${m.diagramId} · ${m.verifiedAt}</summary><p>${m.viewType} · ${m.truthKind} · 基线 ${m.baselineCommit.slice(0, 9)}</p><small>SHA-256　${m.sourceFingerprint}</small><div>${[...new Set([...m.sourcePaths, ...m.schemaPaths, ...m.testPaths])].map((p) => `<a href="#/index?path=${encodeURIComponent(p)}">${esc(p)}</a>`).join('')}</div></details>`;
}
