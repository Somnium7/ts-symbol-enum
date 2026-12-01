
export type Prettify<T> = {
  [K in keyof T]: T[K];
} & {};

export type ClassType = abstract new () => any;
export type StaticProperties<T extends ClassType> = Exclude<keyof T, 'prototype'>;

export type IsUnion<T, U = T> =
  T extends any
    ? [U] extends [T] ? false : true
    : never;

export type ExactlyOneStatic<T extends ClassType> = IsUnion<StaticProperties<T>> extends true ? never : unknown;
export type AllStaticAreSymbols<T extends ClassType> = T[StaticProperties<T>] extends symbol ? unknown : never;
export type AllStaticAreNonNumeric<T extends ClassType> = StaticProperties<T> extends `${bigint}` ? never : unknown;

export type MapIndex<
  T extends readonly (readonly unknown[])[],
  I extends number,
> = { [K in keyof T]: T[K][I] };

export type TupleToArrayLike<T extends readonly unknown[]> = {
  [K in keyof T as K extends `${infer N extends number}` ? N : never]: T[K];
};

export type EntriesTupleToRecord<T extends readonly (readonly [string, unknown])[]> = {
  readonly [P in T[number] as P[0]]: P[1];
};

export type NonReadonlyTuple<T extends readonly unknown[]> = {
  -readonly [K in keyof T]: T[K];
};

export type ClassAndValuePair = readonly [ClassType, unknown];
export type ClassAndValuePairs = readonly ClassAndValuePair[];
export type ValidateClassAndValuePairs<
  E extends ClassAndValuePairs,
  Seen extends readonly unknown[] = []
> =
  E extends readonly [
    readonly [infer C extends ClassType, unknown],
    ...infer Rest extends ClassAndValuePairs
  ]
    ? ExactlyOneStatic<C>
      & AllStaticAreSymbols<C>
      & AllStaticAreNonNumeric<C>
      & (StaticProperties<C> extends Seen[number] ? never : unknown)
      & ValidateClassAndValuePairs<Rest, [...Seen, StaticProperties<C>]>
    : unknown;

export type InfoFromClassAndValuePair<T extends ClassAndValuePair> = T extends readonly [infer C extends ClassType, infer V]
  ? StaticProperties<C> extends infer SPK extends keyof C
  ? readonly [
    SPK,
    V,
    C[SPK],
    readonly [SPK, C[SPK]],
  ]
  : never
  : never;

export type InfoFromClassAndValuePairs<
  E extends ClassAndValuePairs,
> =
  E extends readonly [
    infer Head extends ClassAndValuePair,
    ...infer Rest extends ClassAndValuePairs
  ]
    ? readonly [InfoFromClassAndValuePair<Head>, ...InfoFromClassAndValuePairs<Rest>]
    : readonly [];


export type EnumObjectType<N extends string, E extends ClassAndValuePairs> =
  InfoFromClassAndValuePairs<E> extends infer Info extends readonly (readonly unknown[])[]
  ? MapIndex<Info, 0> extends infer KeyTuple extends readonly string[]
  ? MapIndex<Info, 1> extends infer ValueTuple extends readonly unknown[]
  ? MapIndex<Info, 2> extends infer SymbolValuesTuple extends readonly unknown[]
  ? MapIndex<Info, 3> extends infer SymbolEntriesTuple extends readonly (readonly [string, symbol])[]
  ? Prettify<{
    readonly size: E['length'];
    readonly length: E['length'];
    readonly name: N;
    readonly keysArray: KeyTuple;
    readonly valuesArray: SymbolValuesTuple;
    readonly rawValuesArray: ValueTuple;
    readonly entriesArray: SymbolEntriesTuple;
    readonly rawValuesDescription: string;
    parse(rawValue: unknown): SymbolValuesTuple[number];
    tryParse(rawValue: unknown): SymbolValuesTuple[number] | undefined;
    isValidValue(rawValue: unknown): rawValue is ValueTuple[number];
    unparse(symbolValue: SymbolValuesTuple[number]): ValueTuple[number];
    keyOf(symbolValue: SymbolValuesTuple[number]): KeyTuple[number];
    has(keyName: string): keyName is KeyTuple[number];
    get(keyName: string): SymbolValuesTuple[number] | undefined;
    forEach(callbackfn: (value: SymbolValuesTuple[number], key: KeyTuple[number], map: EnumObjectType<N, E>) => void, thisArg?: unknown): void;
    values(): MapIterator<SymbolValuesTuple[number]>;
    keys(): MapIterator<KeyTuple[number]>;
    entries(): MapIterator<NonReadonlyTuple<SymbolEntriesTuple[number]>>;
    [Symbol.iterator](): MapIterator<NonReadonlyTuple<SymbolEntriesTuple[number]>>;
  } & EntriesTupleToRecord<SymbolEntriesTuple>
    & TupleToArrayLike<SymbolValuesTuple>>
  : never
  : never
  : never
  : never
  : never;
