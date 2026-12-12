import { posix as path } from 'node:path';
import ts from 'typescript';
import { read, save, sha, source } from './inventory.mjs';
import { clean } from './privacy.mjs';

// 只解析受控源码。禁用模块加载和自动类型发现，绝不执行被索引的插件。
export function scan(files) {
  const names = new Set(files.map((f) => f.path));
  const paths = [...names].filter((p) => /\.[cm]?[jt]sx?$/.test(p));
  const imports = JSON.parse(source('package.json')).imports;
  const rel = (s) => path.relative(process.cwd(), s);
  const sources = new Map(
    paths.map((p) => [p, ts.createSourceFile(p, source(p), ts.ScriptTarget.Latest, true)]),
  );
  const options = {
    allowJs: true,
    noResolve: true,
    noLib: true,
    types: [],
    target: ts.ScriptTarget.Latest,
  };
  const host = ts.createCompilerHost(options);
  host.getSourceFile = (p) => sources.get(p) ?? sources.get(rel(p));
  const program = ts.createProgram(paths, options, host);
  const checker = program.getTypeChecker();
  const edges = [],
    defs = {},
    registry = {},
    unresolved = [],
    dynamic = [],
    tests = {};
  function resolve(from, spec) {
    let p = spec;
    if (p.startsWith('#')) {
      const key = Object.keys(imports).find((k) => p.startsWith(k.slice(0, -1)));
      if (!key) {
        return null;
      }
      p = imports[key]['alembic-dev'].replace('*', p.slice(key.length - 1)).slice(2);
    } else if (p.startsWith('.')) {
      p = path.join(path.dirname(from), p);
    } else {
      return spec;
    }
    return [p, p.replace(/\.js$/, '.ts'), `${p}.ts`, `${p}/index.ts`].find((s) => names.has(s)) || null;
  }
  for (const [file, sf] of sources) {
    const lines = (n) => sf.getLineAndCharacterOfPosition(n.getStart(sf)).line + 1;
    const symbols = new Map(),
      out = (defs[file] = []),
      seen = new Map();
    const isTest = file.startsWith('test/');
    function record(node, mod, tag, bindings) {
      if (!mod || !ts.isStringLiteralLike(mod)) {
        dynamic.push({ file, line: lines(node), expr: node.getText(sf).slice(0, 120) });
        return;
      }
      const spec = mod.text,
        to =
          resolve(file, spec) ??
          (spec.startsWith('../dist/') ? path.join(path.dirname(file), spec) : null);
      if (!to) {
        unresolved.push({ file, spec, line: lines(node) });
        return;
      }
      const members = bindings.map(([id, original, type]) => {
        const item = { name: original || id.text, local: id.text, type, uses: [] };
        const sym = checker.getSymbolAtLocation(id);
        if (sym) {
          symbols.set(sym, item);
        }
        return item;
      });
      const kinds = new Set(members.map((m) => m.type));
      const kind =
        tag === 'import'
          ? kinds.size > 1
            ? 'mixed'
            : kinds.has(true)
              ? 'type'
              : members.length
                ? 'value'
                : 'effect'
          : tag;
      const key = [file, spec, kind, ...members.map((m) => m.local)].join('|');
      const seq = (seen.get(key) || 0) + 1;
      seen.set(key, seq);
      edges.push({
        id: `I-${sha(`${key}|${seq}`).slice(0, 10)}`,
        from: file,
        to,
        spec,
        kind,
        line: lines(node),
        members,
      });
    }
    function walk(n) {
      const binding = [];
      if (ts.isImportDeclaration(n)) {
        const c = n.importClause,
          b = c?.namedBindings;
        if (c?.name) {
          binding.push([c.name, 'default', c.isTypeOnly]);
        }
        if (b && ts.isNamespaceImport(b)) {
          binding.push([b.name, '*', c.isTypeOnly]);
        }
        if (b && ts.isNamedImports(b)) {
          for (const e of b.elements) {
            binding.push([e.name, e.propertyName?.text, e.isTypeOnly || c.isTypeOnly]);
          }
        }
        record(n, n.moduleSpecifier, 'import', binding);
      } else if (ts.isExportDeclaration(n) && n.moduleSpecifier) {
        const b = n.exportClause;
        if (b && ts.isNamedExports(b)) {
          for (const e of b.elements) {
            binding.push([e.name, e.propertyName?.text, e.isTypeOnly || n.isTypeOnly]);
          }
        }
        record(n, n.moduleSpecifier, n.isTypeOnly ? 'export type' : 'export', binding);
      } else if (ts.isImportTypeNode(n) && ts.isLiteralTypeNode(n.argument)) {
        record(n, n.argument.literal, 'type', []);
      } else if (ts.isCallExpression(n)) {
        if (
          n.expression.kind === ts.SyntaxKind.ImportKeyword ||
          n.expression.getText(sf) === 'require'
        ) {
          let parent = n.parent;
          while (ts.isAwaitExpression(parent) || ts.isParenthesizedExpression(parent)) {
            parent = parent.parent;
          }
          if (ts.isVariableDeclaration(parent)) {
            if (ts.isIdentifier(parent.name)) {
              binding.push([parent.name, '*', false]);
            } else {
              for (const e of parent.name.elements) {
                if (ts.isBindingElement(e) && ts.isIdentifier(e.name)) {
                  binding.push([e.name, e.propertyName?.getText(sf), false]);
                }
              }
            }
          }
          record(
            n,
            n.arguments[0],
            n.expression.kind === ts.SyntaxKind.ImportKeyword ? 'dynamic' : 'require',
            binding,
          );
        }
        if (
          isTest &&
          /^(test|it)(\.(skip|only|todo|concurrent)|\.each\([\s\S]*\))?$/.test(
            n.expression.getText(sf),
          ) &&
          n.arguments[0]
        ) {
          const test = {
            line: lines(n),
            title: clean(n.arguments[0].getText(sf).slice(1, -1)),
            assertions: [],
          };
          function assertions(a) {
            if (ts.isExpressionStatement(a) && /^(await )?(expect\(|assert[.(])/.test(a.getText(sf))) {
              test.assertions.push([lines(a), clean(a.getText(sf).replace(/\s+/g, ' ').slice(0, 350))]);
            } else {
              ts.forEachChild(a, assertions);
            }
          }
          assertions(n);
          (tests[file] ??= []).push(test);
        }
      }
      if (
        n.name &&
        ts.isIdentifier(n.name) &&
        (ts.isFunctionDeclaration(n) ||
          ts.isClassDeclaration(n) ||
          ts.isMethodDeclaration(n) ||
          ts.isInterfaceDeclaration(n) ||
          ts.isTypeAliasDeclaration(n) ||
          ts.isEnumDeclaration(n) ||
          (ts.isVariableDeclaration(n) && ts.isSourceFile(n.parent.parent.parent)))
      ) {
        out.push([
          n.name.text,
          lines(n),
          sf.getLineAndCharacterOfPosition(n.end).line + 1,
          ts.SyntaxKind[n.kind],
        ]);
      }
      if (
        (file.endsWith('/mcp/tools.ts') || file.endsWith('/host/local-tool-catalog.ts')) &&
        ts.isObjectLiteralExpression(n)
      ) {
        const value = (k) => n.properties.find((x) => x.name?.getText(sf) === k)?.initializer;
        const name = value('name')?.text;
        if (name?.startsWith('alembic_') && value('inputSchema')) {
          (registry[name] ??= []).push({
            file,
            line: lines(n),
            schema: value('inputSchema').getText(sf),
          });
        }
      }
      ts.forEachChild(n, walk);
    }
    walk(sf);
    function usages(n) {
      if (ts.isIdentifier(n)) {
        const s = ts.isShorthandPropertyAssignment(n.parent)
          ? checker.getShorthandAssignmentValueSymbol(n.parent)
          : checker.getSymbolAtLocation(n);
        const b = symbols.get(s);
        if (
          b &&
          s.declarations?.every((d) => n.pos < d.pos || n.end > d.end) &&
          !b.uses.includes(lines(n))
        ) {
          b.uses.push(lines(n));
        }
      }
      ts.forEachChild(n, usages);
    }
    if (symbols.size) {
      usages(sf);
    }
  }
  return { edges, defs, registry, unresolved, dynamic, tests };
}
if (import.meta.main) {
  const data = scan(JSON.parse(read('plans/inventory.json')));
  save('plans/static.json', `${JSON.stringify(data)}\n`);
  console.log(
    data.edges.length,
    Object.keys(data.registry).length,
    data.unresolved.length,
    data.dynamic.length,
    data.unresolved.slice(0, 5),
    data.edges.find(
      (e) => e.spec === '@alembic/core/search' && e.from.includes('read-only-search-executor'),
    ),
  );
}
