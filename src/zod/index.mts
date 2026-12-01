import { SymbolEnumUnfrozen } from '../enum.mts';
import type { SymbolEnum as SymbolEnumType } from '../index.mts';
import type { ClassAndValuePairs, ValidateClassAndValuePairs, EnumObjectType, Prettify, InfoFromClassAndValuePairs } from '../util.mts';
import { z } from 'zod';

type SymbolEnumCodecSource<S, R> = {
  name: string;
  keysArray: readonly string[];
  rawValuesArray: readonly R[];
  valuesArray: readonly S[];
  rawValuesDescription: string;
  parse(value: unknown): S;
  isValidValue(value: unknown): boolean;
  unparse(value: S): R;
};

function createZodCodec<S, R>(symbolEnum: SymbolEnumCodecSource<S, R>) {
  const input = z.custom<R>(
    (value) => symbolEnum.isValidValue(value),
    { message: `Invalid raw value for ${symbolEnum.name}. Expected one of: ${symbolEnum.rawValuesDescription}.` },
  );
  const output = z.custom<S>(
    (value): value is S =>
      typeof value === 'symbol' && symbolEnum.valuesArray.some((symbolValue) => symbolValue === value),
    { message: `Invalid symbol for ${symbolEnum.name}.` },
  );

  return z.codec(input, output, {
    decode: (rawValue) => symbolEnum.parse(rawValue),
    encode: (symbolValue) => symbolEnum.unparse(symbolValue),
  });
}

export type ZodEnumObjectType<N extends string, E extends ClassAndValuePairs> = Prettify<
  EnumObjectType<N, E> & {
    zod: ReturnType<typeof createZodCodec<
      InfoFromClassAndValuePairs<E>[number][2],
      InfoFromClassAndValuePairs<E>[number][1]
    >>;
  }
>;

export function SymbolEnum<
  const N extends string,
  const E extends ClassAndValuePairs,
>(name: N, ...classAndRawValuePairs: E & ValidateClassAndValuePairs<E>): ZodEnumObjectType<N, E> {
  const enumObject: EnumObjectType<N, E> = SymbolEnumUnfrozen(name, ...classAndRawValuePairs) as EnumObjectType<N, E>;
  return Object.freeze(Object.assign(enumObject, {
    zod: createZodCodec(enumObject),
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


