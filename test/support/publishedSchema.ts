import { AjvJsonSchemaValidator } from '@modelcontextprotocol/sdk/validation/ajv';
import { assert, expect } from 'vitest';
import { getMcpOutputProjector, withMcpOutputSchema } from '#host-runtime/mcp/output-contract.js';

const ajv = new AjvJsonSchemaValidator();
type Validator = ReturnType<typeof ajv.getValidator>;

// 仅在当前测试文件的隔离进程内复用编译结果。替换 Schema 时重新编译。
// 每份回包仍校验实际发布的 JSON Schema，不缓存返回值。
const validators = new Map<string, { schema: unknown; validate: Validator }>();

export function expectPublishedSchemaValid(name: string, value: unknown, context = name) {
  const projector = getMcpOutputProjector(name);
  assert(projector, context);
  let entry = validators.get(name);
  if (!entry || entry.schema !== projector.outputSchema) {
    const tool = withMcpOutputSchema<{ name: string; outputSchema?: unknown }>({ name });
    assert(tool.outputSchema, context);
    const validate = ajv.getValidator(tool.outputSchema as Parameters<typeof ajv.getValidator>[0]);
    entry = { schema: projector.outputSchema, validate };
    validators.set(name, entry);
  }
  const result = entry.validate(value);
  expect(result.valid, `${context} ajv: ${result.errorMessage ?? ''}`).toBe(true);
}
