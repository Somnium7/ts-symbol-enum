import { suite, test } from 'node:test';
import assert from 'node:assert';
import { SymbolEnum } from './index.mts';
import { z } from 'zod';


type Assert<T extends true> = T;
type Equal<A, B> = (<T>() => T extends A ? 1 : 2) extends (<T>() => T extends B ? 1 : 2) ? true : false;

const TestEnum = SymbolEnum(
  'TestEnum',
  [class { static readonly ZED: unique symbol;}, 'Z'],
  [class { static readonly NINE: unique symbol;}, 9],
  [class { static readonly NEGATIVE_ONE: unique symbol;}, -1n],
  [class { static readonly MINUS_ONE: unique symbol;}, -1n],
  [class { static readonly UNDEFINED: unique symbol;}, undefined],
  [class { static readonly NULL: unique symbol;}, null],
  [class { static readonly NAN: unique symbol;}, NaN],
  [class { static readonly ZERO: unique symbol;}, 0],
  [class { static readonly BIG_ZERO: unique symbol;}, 0n],
  [class { static readonly B: unique symbol;}, 20],
);
type TestEnum<T = unknown> = SymbolEnum<typeof TestEnum, T>;

const statusZodAlt = z.union([TestEnum.zodValues.ZED, TestEnum.zodValues.NINE]);
type TestEnumRawValues = (typeof TestEnum.rawValuesArray)[number];



type _ = [
  Assert<Equal<
    z.infer<typeof TestEnum.zod>,
    TestEnum
  >>,
  Assert<Equal<
    ReturnType<typeof TestEnum.zod.parse>,
    TestEnum
  >>,
  Assert<Equal<
    ReturnType<typeof TestEnum.zod.encode>,
    TestEnumRawValues
  >>,
  Assert<Equal<
    z.infer<typeof TestEnum.zodValues.ZED>,
    TestEnum<'ZED'>
  >>,
  Assert<Equal<
    z.infer<typeof TestEnum.zodValues.NINE>,
    TestEnum<'NINE'>
  >>,
  Assert<Equal<
    z.infer<typeof statusZodAlt>,
    TestEnum<'ZED'> | TestEnum<'NINE'>
  >>,
];

const TestSchema1 = z.discriminatedUnion('status', [
  z.object({
    status: TestEnum.zodValues.ZED,
    createdAt: z.string(),
  }),
  z.object({
    status: TestEnum.zodValues.NINE,
    approvedBy: z.string(),
  }),
]);

const TestSchema2 = z.union([
  z.object({
    status: TestEnum.zodValues.ZED,
    createdAt: z.string(),
  }),
  z.object({
    status: TestEnum.zodValues.NINE,
    approvedBy: z.string(),
  }),
]);

suite('SymbolEnum Zod integration', () => {
  test('zod schema parses raw values to enum symbols', () => {
    assert.strictEqual(TestEnum.zod.parse('Z'), TestEnum.ZED);
    assert.strictEqual(TestEnum.zod.parse(9), TestEnum.NINE);
    assert.strictEqual(TestEnum.zod.parse(-1n), TestEnum.NEGATIVE_ONE);
    assert.strictEqual(TestEnum.zod.parse(undefined), TestEnum.UNDEFINED);
    assert.strictEqual(TestEnum.zod.parse(null), TestEnum.NULL);
    assert.strictEqual(TestEnum.zod.parse(NaN), TestEnum.NAN);
    assert.strictEqual(TestEnum.zod.parse(0), TestEnum.ZERO);
    assert.strictEqual(TestEnum.zod.parse(0n), TestEnum.BIG_ZERO);
    assert.strictEqual(TestEnum.zod.parse(20), TestEnum.B);
  });

  test('zod codec encodes enum symbols to raw values', () => {
    assert.strictEqual(TestEnum.zod.encode(TestEnum.ZED), 'Z');
    assert.strictEqual(TestEnum.zod.encode(TestEnum.NINE), 9);
    assert.strictEqual(TestEnum.zod.encode(TestEnum.NEGATIVE_ONE), -1n);
    assert.strictEqual(TestEnum.zod.encode(TestEnum.MINUS_ONE), -1n);
    assert.strictEqual(TestEnum.zod.encode(TestEnum.UNDEFINED), undefined);
    assert.strictEqual(TestEnum.zod.encode(TestEnum.NULL), null);
    assert.strictEqual(TestEnum.zod.encode(TestEnum.NAN), NaN);
    assert.strictEqual(TestEnum.zod.encode(TestEnum.ZERO), 0);
    assert.strictEqual(TestEnum.zod.encode(TestEnum.BIG_ZERO), 0n);
    assert.strictEqual(TestEnum.zod.encode(TestEnum.B), 20);
  });

  test('zod schema rejects invalid raw values', () => {
    const result = TestEnum.zod.safeParse('unknown');
    assert.strictEqual(result.success, false);
    assert.strictEqual(
      result.error.issues[0]?.message,
      'Invalid raw value for TestEnum. Expected one of: "Z", 9, -1n, -1n, undefined, null, NaN, 0, 0n, 20.',
    );
  });

  test('zod codec rejects invalid symbols when encoding', () => {
    const result = TestEnum.zod.safeEncode(Symbol('TestEnum.UNKNOWN') as never);
    assert.strictEqual(result.success, false);
    assert.strictEqual(
      result.error.issues[0]?.message,
      'Invalid symbol for TestEnum.',
    );
  });

  test('zodValues is a frozen null-prototype object of member schemas', () => {
    assert.strictEqual(Object.getPrototypeOf(TestEnum.zodValues), null);
    assert.strictEqual(Object.isFrozen(TestEnum.zodValues), true);
    assert.deepStrictEqual(Object.keys(TestEnum.zodValues), ['ZED', 'NINE', 'NEGATIVE_ONE', 'MINUS_ONE', 'UNDEFINED', 'NULL', 'NAN', 'ZERO', 'BIG_ZERO', 'B']);
  });
  test('zodValues parses raw values to enum symbols', () => {
    assert.strictEqual(TestEnum.zodValues.ZED.parse('Z'), TestEnum.ZED);
    assert.strictEqual(TestEnum.zodValues.NINE.parse(9), TestEnum.NINE);
    assert.strictEqual(TestEnum.zodValues.NEGATIVE_ONE.parse(-1n), TestEnum.NEGATIVE_ONE);
    assert.strictEqual(TestEnum.zodValues.MINUS_ONE.parse(-1n), TestEnum.MINUS_ONE);
    assert.strictEqual(TestEnum.zodValues.UNDEFINED.parse(undefined), TestEnum.UNDEFINED);
    assert.strictEqual(TestEnum.zodValues.NULL.parse(null), TestEnum.NULL);
    assert.strictEqual(TestEnum.zodValues.NAN.parse(NaN), TestEnum.NAN);
    assert.strictEqual(TestEnum.zodValues.ZERO.parse(0), TestEnum.ZERO);
    assert.strictEqual(TestEnum.zodValues.BIG_ZERO.parse(0n), TestEnum.BIG_ZERO);
    assert.strictEqual(TestEnum.zodValues.B.parse(20), TestEnum.B);
  });

  test('member schemas reject other values and enum members', () => {
    const invalidRawValue = TestEnum.zodValues.ZED.safeParse('cancelled');
    assert.strictEqual(invalidRawValue.success, false);
    // assert.strictEqual(invalidRawValue.error.issues[0]?.message, 'Invalid raw value for TestEnum.ZED! Expected: "Z".');
    assert.strictEqual(invalidRawValue.error.issues[0]?.message, 'Invalid input: expected "Z"');
  });

  test('member schemas narrow decoded symbols in a discriminated union', () => {
    const event = TestSchema1.parse({
      status: 9,
      approvedBy: 'Ada',
    });
    assert.strictEqual(event.status, TestEnum.NINE);
    assert.strictEqual(event.approvedBy, 'Ada');
  });

  test('member schemas narrow decoded symbols in a discriminated union 2', () => {
    const event = TestSchema2.parse({
      status: 9,
      approvedBy: 'Ada',
    });
    assert.strictEqual(event.status, TestEnum.NINE);
    assert.strictEqual(event.approvedBy, 'Ada');
  });
});
