import { AsyncLocalStorage } from 'node:async_hooks';

export interface TraceContext {
  traceId: string;
  userId?: string;
  spanId?: string;
  [key: string]: any;
}

const storage = new AsyncLocalStorage<TraceContext>();

export class TracingContext {
  static get(): TraceContext | undefined {
    return storage.getStore();
  }

  static getTraceId(): string | undefined {
    return storage.getStore()?.traceId;
  }

  static getUserId(): string | undefined {
    return storage.getStore()?.userId;
  }

  static run<T>(context: TraceContext, fn: () => T): T {
    return storage.run(context, fn);
  }
}
