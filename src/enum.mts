import type { ClassAndValuePairs, ValidateClassAndValuePairs, EnumObjectType } from './util.mts';

export function rawValueDescription(value: unknown): string {
  if (typeof value === 'number') {
    return `${value}`;
  }
  if (typeof value === 'string') {
    return JSON.stringify(value);
  }
  if (typeof value === 'bigint') {
    return `${value}n`;
  }
  if (typeof value === 'symbol') {
    return value.description === undefined ? 'Symbol()' : `Symbol(${JSON.stringify(value.description)})`;
  }
  if (value === null) {
    return 'null';
  }
  if (value === undefined) {
    return 'undefined';
  }
  if (typeof value === 'function') {
    return '[function]';
  }
  return '[object]';
}

export function SymbolEnumUnfrozen<
  const N extends string,
  const E extends ClassAndValuePairs,
>(name: N, ...classAndRawValuePairs: E & ValidateClassAndValuePairs<E>): EnumObjectType<N, E> {

  const length: E['length'] = classAndRawValuePairs.length;

  const keys: string[] = [];
  const values: symbol[] = [];
  const rawValues: unknown[] = [];
  const entries: (readonly [string, symbol])[] = [];
  const parseMap = new Map<unknown, symbol>();
  const unparseMap = new Map<symbol, unknown>();
  const keyOfMap = new Map<symbol, string>();
  const keySymbolMap = new Map<string, symbol>();
  const record: Record<string, symbol> = {};
  let index = 0;
  for (const [classDecl, rawValue] of classAndRawValuePairs) {
    const classDeclKeys: string[] = Object.keys(classDecl);
    if (classDeclKeys.length > 1) {
      throw new Error(`${name}: Class at index ${index} has multiple static symbol properties! It must have exactly one static symbol property.`);
    }
    const key: string | undefined = classDeclKeys[0];
    if (!key) {
      throw new Error(`${name}: Class at index ${index} does not have a static symbol property! It must have exactly one static symbol property.`);
    }
    if (/^-?\d+$/.test(key)) {
      throw new Error(`${name}: Class at index ${index} has static symbol property with a numeric name!`);
    }
    if (keySymbolMap.has(key)) {
      throw new Error(`${name}: Duplicate key '${key}' found at index ${index}! Each class must have a unique static symbol property name.`);
    }
    const symbolValue: symbol = Symbol(`${name}.${key}`);
    keys.push(key);
    values.push(symbolValue);
    rawValues.push(rawValue);
    entries.push(Object.freeze([key, symbolValue]));
    if (!parseMap.has(rawValue)) {
      parseMap.set(rawValue, symbolValue);
    }
    unparseMap.set(symbolValue, rawValue);
    keyOfMap.set(symbolValue, key);
    keySymbolMap.set(key, symbolValue);
    record[key] = symbolValue;
    record[index++] = symbolValue;
  }
  const rawValuesDescription = rawValues.map(rawValueDescription).join(', ');

  const enumObject: EnumObjectType<N, E> = Object.create(null);

  Object.assign(enumObject, {
    ...record,
    size: length,
    length,
    name,
    keysArray: Object.freeze(keys),
    valuesArray: Object.freeze(values),
    rawValuesArray: Object.freeze(rawValues),
    entriesArray: Object.freeze(entries),
    rawValuesDescription,
    parse: (value: unknown): symbol => {
      const symbolValue: symbol | undefined = parseMap.get(value);
      if (symbolValue === undefined) {
        throw new TypeError(`${name}.parse: Invalid value for enum ${name}: ${value}! Valid values are: ${rawValuesDescription}.`);
      }
      return symbolValue;
    },
    tryParse: (rawValue: unknown): symbol | undefined => parseMap.get(rawValue),
    isValidValue: (rawValue: unknown): boolean => parseMap.has(rawValue),
    unparse: (symbolValue: symbol): unknown => {
      if (!unparseMap.has(symbolValue)) {
        throw new TypeError(`${name}.unparse: Invalid symbol for enum ${name}: ${symbolValue.toString()}!`);
      }
      return unparseMap.get(symbolValue);
    },
    keyOf: (symbolValue: symbol): string => {
      const key: string | undefined = keyOfMap.get(symbolValue);
      if (key === undefined) {
        throw new TypeError(`${name}.keyOf: Invalid symbol for enum ${name}: ${symbolValue.toString()}!`);
      }
      return key;
    },
    // Map-like methods
    has: (keyName: string): boolean => keySymbolMap.has(keyName),
    get: (keyName: string): symbol | undefined => keySymbolMap.get(keyName),
    forEach: (callbackfn: (value: symbol, key: string, map: EnumObjectType<N, E>) => void, thisArg?: unknown): void => {
      for (const [key, value] of entries) {
        callbackfn.call(thisArg, value, key, enumObject);
      }
    },
    values: (): MapIterator<symbol> => keySymbolMap.values(),
    keys: (): MapIterator<string> => keySymbolMap.keys(),
    entries: (): MapIterator<[string, symbol]> => keySymbolMap.entries(),
    [Symbol.iterator]: (): MapIterator<[string, symbol]> => keySymbolMap.entries(),
  });
  return enumObject;
}
