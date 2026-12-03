declare module 'node:bench' {
  export interface BenchContext {
    readonly index: number;
    readonly name: string;
    readonly params: Readonly<Record<string, string | number | boolean>>;
    readonly phase: 'warmup' | 'measurement';
    start(): void;
    end(operations: number, options?: { detail?: unknown }): void;
    record(sample: { operations: number; duration_ns: bigint; detail?: unknown }): void;
    done(): void;
  }

  export interface BenchOptions {
    samples?: number;
    warmup?: number;
    params?: Record<string, string | number | boolean>;
    tags?: string[];
    skip?: boolean | string;
    timeout?: number;
    only?: boolean;
  }

  export function bench(
    name: string,
    fn: (context: BenchContext) => void | Promise<void>,
  ): Promise<unknown>;
  export function bench(
    name: string,
    options: BenchOptions,
    fn: (context: BenchContext) => void | Promise<void>,
  ): Promise<unknown>;
  export function suite(name: string, fn: () => void): Promise<void>;
  export const describe: typeof suite;
}
