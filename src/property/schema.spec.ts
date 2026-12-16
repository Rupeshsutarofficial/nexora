/**
 * Run: npx ts-node -r tsconfig-paths/register src/property/schema.spec.ts
 * Or after build, validate via extension import flow.
 */
import { createEmptyPropertyRecord, propertyRecordSchema } from "src/property/schema";

function assert(condition: boolean, message: string): void {
  if (!condition) {
    throw new Error(message);
  }
}

const empty = createEmptyPropertyRecord();
const parsed = propertyRecordSchema.safeParse(empty);
assert(parsed.success, "empty property should validate");

const bad = propertyRecordSchema.safeParse({ id: "", schemaVersion: 1 });
assert(!bad.success, "invalid id should fail");

// eslint-disable-next-line no-console
console.log("property schema.spec: OK");