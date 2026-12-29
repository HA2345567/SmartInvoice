declare module 'bun:test' {
  interface ExpectMatchers<T> {
    toBe(expected: T): void;
    toEqual(expected: unknown): void;
    toContain(expected: string): void;
    toBeGreaterThan(expected: number): void;
    toBeNull(): void;
    toHaveLength(expected: number): void;
    toHaveProperty(key: string, value?: unknown): void;
    toBeUndefined(): void;
    toBeTruthy(): void;
    toThrow(expected?: unknown): void;
    toBeInstanceOf(expected: unknown): void;
    rejects: ExpectMatchers<unknown>;
    not: ExpectMatchers<T>;
  }
  export function describe(name: string, fn: () => void): void;
  export function it(name: string, fn: () => void | Promise<void>, timeout?: number): void;
  export { it as test };
  export function afterEach(fn: () => void | Promise<void>, timeout?: number): void;
  export function afterAll(fn: () => void | Promise<void>, timeout?: number): void;
  export function expect<T>(actual: T): ExpectMatchers<T>;
}
