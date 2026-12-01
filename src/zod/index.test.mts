import { suite, test } from 'node:test';
import assert from 'node:assert';
import { SymbolEnum } from './index.mts';
import type { z } from 'zod';

type Assert<T extends true> = T;
type Equal<A, B> = (<T>() => T extends A ? 1 : 2) extends (<T>() => T extends B ? 1 : 2) ? true : false;

const Status = SymbolEnum(
  'Status',
  [class { static readonly PENDING: unique symbol; }, 'pending'],
  [class { static readonly APPROVED: unique symbol; }, 'approved'],
);

type _ = [
  Assert<Equal<
    ReturnType<typeof Status.zod.parse>,
    typeof Status.PENDING | typeof Status.APPROVED
  >>,
  Assert<Equal<
    z.infer<typeof Status.zod>,
    typeof Status.PENDING | typeof Status.APPROVED
  >>,
];

suite('SymbolEnum Zod integration', () => {
  test('zod schema parses raw values to enum symbols', () => {
    assert.strictEqual(Status.zod.parse('pending'), Status.PENDING);
    assert.strictEqual(Status.zod.parse('approved'), Status.APPROVED);
    assert.strictEqual(Status.zod.decode('approved'), Status.APPROVED);
  });

  test('zod codec encodes enum symbols to raw values', () => {
    assert.strictEqual(Status.zod.encode(Status.PENDING), 'pending');
    assert.strictEqual(Status.zod.encode(Status.APPROVED), 'approved');
  });

  test('zod schema rejects invalid raw values', () => {
    const result = Status.zod.safeParse('unknown');
    assert.strictEqual(result.success, false);
    assert.strictEqual(
      result.error.issues[0]?.message,
      'Invalid raw value for Status. Expected one of: "pending", "approved".',
    );
  });

  test('zod codec rejects invalid symbols when encoding', () => {
    const result = Status.zod.safeEncode(Symbol('Status.UNKNOWN') as never);
    assert.strictEqual(result.success, false);
    assert.strictEqual(
      result.error.issues[0]?.message,
      'Invalid symbol for Status.',
    );
  });
});
