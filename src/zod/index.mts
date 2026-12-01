import { SymbolEnumUnfrozen } from '../enum.mts';
import type { SymbolEnum as SymbolEnumType } from '../index.mts';
import type { ClassAndValuePairs, ValidateClassAndValuePairs, EnumObjectType, Prettify } from '../util.mts';
import { z } from "zod";

export type ZodEnumObjectType<N extends string, E extends ClassAndValuePairs> = Prettify<EnumObjectType<N, E> & {
  zod: any; // TODO
}>;

export function SymbolEnum<
  const N extends string,
  const E extends ClassAndValuePairs,
>(name: N, ...classAndRawValuePairs: E & ValidateClassAndValuePairs<E>): ZodEnumObjectType<N, E> {
  const enumObject = SymbolEnumUnfrozen(name, ...classAndRawValuePairs);
  return Object.freeze(Object.assign(enumObject, {
    zod: 1,
  })) as unknown as ZodEnumObjectType<N, E>;
}

export type SymbolEnum<T extends { readonly entriesArray: readonly (readonly [string, symbol])[] }, K> = SymbolEnumType<T, K>;
