import { suite, test } from 'node:test';
import assert from 'node:assert';
import { SymbolEnum } from './index.mts';
import { z } from 'zod';

const obj1: unique symbol = Symbol('obj1');
const obj2: unique symbol = Symbol('obj2');

const LiteralTestCodec1 = z.codec(
  // z.literal(1),
  // z.literal('one'),
  z.literal('one'),
  z.custom<typeof obj1>((val): val is typeof obj1 => val === obj1),
  {
    decode: (): typeof obj1 => obj1,
    encode: () => 'one' as const,
  }
)

const LiteralTestCodec2 = z.codec(
  // z.literal(2),
  // z.literal('two'),
  z.literal('two'),
  z.custom<typeof obj2>((val): val is typeof obj2 => val === obj2),
  {
    decode: (): typeof obj2 => obj2,
    encode: () => 'two' as const,
  }
)

const TestUnionSchema = z.discriminatedUnion(
    'type',
    [
        z.object({
            type: LiteralTestCodec1,
            valueString: z.string(),
        }),
        z.object({
            type: LiteralTestCodec2,
            valueNumber: z.number(),
        }),
    ]
)

const domain = TestUnionSchema.decode({
  type: 'one',
  valueString: 'test value',
})

const raw = TestUnionSchema.encode({
  type: obj1,
  valueString: 'test value',
})
console.log({ domain, raw });

type Assert<T extends true> = T;
type Equal<A, B> = (<T>() => T extends A ? 1 : 2) extends (<T>() => T extends B ? 1 : 2) ? true : false;

const Status = SymbolEnum(
  'Status',
  [class { static readonly PENDING: unique symbol; }, 'pending'],
  [class { static readonly APPROVED: unique symbol; }, 'approved'],
);
type Status<T = unknown> = SymbolEnum<typeof Status, T>;

const statusZodAlt = z.union([Status.zodValues.PENDING, Status.zodValues.APPROVED]);
type RawStatus = (typeof Status.rawValuesArray)[number];



type _ = [
  Assert<Equal<
    z.infer<typeof Status.zod>,
    Status
  >>,
  Assert<Equal<
    ReturnType<typeof Status.zod.parse>,
    Status
  >>,
  Assert<Equal<
    ReturnType<typeof Status.zod.encode>,
    RawStatus
  >>,
  Assert<Equal<
    z.infer<typeof Status.zodValues.PENDING>,
    Status<'PENDING'>
  >>,
  Assert<Equal<
    z.infer<typeof Status.zodValues.APPROVED>,
    Status<'APPROVED'>
  >>,
  Assert<Equal<
    z.infer<typeof statusZodAlt>,
    Status
  >>,
];

const EventSchema = z.discriminatedUnion('status', [
  z.object({
    status: Status.zodValues.PENDING,
    createdAt: z.string(),
  }),
  z.object({
    status: Status.zodValues.APPROVED,
    approvedBy: z.string(),
  }),
]);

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

  test('zodValues is a frozen null-prototype object of member schemas', () => {
    assert.strictEqual(Object.getPrototypeOf(Status.zodValues), null);
    assert.strictEqual(Object.isFrozen(Status.zodValues), true);
    assert.deepStrictEqual(Object.keys(Status.zodValues), ['PENDING', 'APPROVED']);
    assert.strictEqual(Status.zodValues.PENDING.parse('pending'), Status.PENDING);
    assert.strictEqual(Status.zodValues.APPROVED.parse('approved'), Status.APPROVED);
  });

  test('member schemas reject other values and enum members', () => {
    const invalidRawValue = Status.zodValues.PENDING.safeParse('cancelled');
    assert.strictEqual(invalidRawValue.success, false);
    assert.strictEqual(invalidRawValue.error.issues[0]?.message, 'Invalid raw value for Status.PENDING! Expected: "pending".');
  });

  test('member schemas narrow decoded symbols in a discriminated union', () => {
    const event = EventSchema.parse({
      status: 'approved',
      approvedBy: 'Ada',
    });
    assert.strictEqual(event.status, Status.APPROVED);
    assert.strictEqual(event.approvedBy, 'Ada');
  });
});
