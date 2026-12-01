import { rawValueDescription, SymbolEnumUnfrozen } from '../enum.mts';
import type { SymbolEnum as SymbolEnumType } from '../index.mts';
import type { ClassAndValuePairs, ValidateClassAndValuePairs, EnumObjectType, Prettify, InfoFromClassAndValuePairs } from '../util.mts';
import { z } from 'zod';

type ZodCustomCodec<A, B> = z.ZodCodec<z.ZodCustom<A, A>, z.ZodCustom<B, B>>;

type ZodEnumValuesType<E extends ClassAndValuePairs> = Prettify<{
  readonly [Info in InfoFromClassAndValuePairs<E>[number] as Info[0]]: ZodCustomCodec<Info[1], Info[2]>;
}>;


type SymbolEnumGen = {
  name: string;
  keysArray: readonly string[];
  rawValuesArray: readonly unknown[];
  valuesArray: readonly symbol[];
  entriesArray: readonly (readonly [string, symbol])[];
  rawValuesDescription: string;
  parse(value: unknown): symbol;
  isValidValue(value: unknown): boolean;
  unparse(value: symbol): unknown;
};

function createZodEnumLiteral<RawValue, SymbolValue extends symbol>(
  name: string,
  rawValue: RawValue,
  symbolValue: SymbolValue,
): ZodCustomCodec<RawValue, SymbolValue> {
  return z.codec(
    z.custom<RawValue>(
      (val: unknown): val is RawValue => val === rawValue || (val !== val && rawValue !== rawValue),
      { message: `Invalid raw value for ${name}! Expected: ${rawValueDescription(rawValue)}.` },
    ),
    z.custom<SymbolValue>(
      (val: unknown): val is SymbolValue => val === symbolValue,
      { message: `Invalid symbol value for ${name}!.` },
    ),
    {
      decode: (): SymbolValue => symbolValue,
      encode: (): RawValue => rawValue,
    },
  );
}

function createZodEnumLiterals<E extends ClassAndValuePairs>(symbolEnum: SymbolEnumGen): ZodEnumValuesType<E> {
  const zodValues: Record<string, ZodCustomCodec<unknown, symbol>> = Object.create(null);
  for (const [key, symbolValue] of symbolEnum.entriesArray) {
    const rawValue = symbolEnum.unparse(symbolValue);
    zodValues[key] = createZodEnumLiteral(
      `${symbolEnum.name}.${key}`,
      rawValue,
      symbolValue,
    );
  }
  return Object.freeze(zodValues) as ZodEnumValuesType<E>;
}

function createZodCodec<
  const N extends string,
  const E extends ClassAndValuePairs,
>(symbolEnum: SymbolEnumGen): ZodCustomCodec<
  EnumObjectType<N, E>['rawValuesArray'][number],
  EnumObjectType<N, E>['valuesArray'][number]
> {
  const input = z.custom(
    (value) => symbolEnum.isValidValue(value),
    { message: `Invalid raw value for ${symbolEnum.name}. Expected one of: ${symbolEnum.rawValuesDescription}.` },
  );
  const output = z.custom(
    (value) =>
      typeof value === 'symbol' && symbolEnum.valuesArray.some((symbolValue) => symbolValue === value),
    { message: `Invalid symbol for ${symbolEnum.name}.` },
  );

  return z.codec(input, output, {
    decode: (rawValue) => symbolEnum.parse(rawValue),
    encode: (symbolValue) => symbolEnum.unparse(symbolValue as symbol),
  }) as never;
}

export type ZodEnumObjectType<N extends string, E extends ClassAndValuePairs> = Prettify<
  EnumObjectType<N, E> & {
    zodValues: ZodEnumValuesType<E>;
    zod: ReturnType<typeof createZodCodec<N, E>>;
  }
>;

export function SymbolEnum<
  const N extends string,
  const E extends ClassAndValuePairs,
>(name: N, ...classAndRawValuePairs: E & ValidateClassAndValuePairs<E>): ZodEnumObjectType<N, E> {
  const enumObject: EnumObjectType<N, E> = SymbolEnumUnfrozen(name, ...classAndRawValuePairs) as EnumObjectType<N, E>;
  return Object.freeze(Object.assign(enumObject, {
    zod: createZodCodec(enumObject),
    zodValues: createZodEnumLiterals(enumObject),
  })) as unknown as ZodEnumObjectType<N, E>;
}

export type SymbolEnum<T extends { readonly entriesArray: readonly (readonly [string, symbol])[] }, K> = SymbolEnumType<T, K>;


const stringToBigInt = z.codec(z.string(), z.bigint(), {
  decode: (str) => BigInt(str),
  encode: (bigint) => bigint.toString(),
});

stringToBigInt.decode("12345");  // => 12345n
stringToBigInt.parse("12345");  // => 12345n
stringToBigInt.encode(12345n);   // => "12345"


