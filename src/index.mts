import type { ClassAndValuePairs, ValidateClassAndValuePairs, EnumObjectType, Prettify, EntriesTupleToRecord } from './util.mts';
import { SymbolEnumUnfrozen } from './enum.mts';


export function SymbolEnum<
  const N extends string,
  const E extends ClassAndValuePairs,
>(name: N, ...classAndRawValuePairs: E & ValidateClassAndValuePairs<E>): EnumObjectType<N, E> {
  const enumObject = SymbolEnumUnfrozen(name, ...classAndRawValuePairs);
  return Object.freeze(enumObject) as EnumObjectType<N, E>;
}
export type SymbolEnum<T extends { readonly entriesArray: readonly (readonly [string, symbol])[] }, K> = Prettify<
  EntriesTupleToRecord<T['entriesArray']> extends infer SP
  ? [K, unknown] extends [unknown, K]
    ? SP[keyof SP]
    : (K extends keyof SP ? SP[K] : never)
  : never
>;
