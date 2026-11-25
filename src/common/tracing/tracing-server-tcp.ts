import { ServerTCP, TcpOptions } from '@nestjs/microservices';
import { randomUUID } from 'node:crypto';
import { TracingContext } from './tracing.context';
import { AppLogger } from '../logger/app.logger';

interface RawIncomingMessage {
  pattern?: unknown;
  data?: unknown;
  id?: string;
  trace?: {
    traceId?: string;
    userId?: string;
    timestamp?: number;
  };
}

export class TracingServerTCP extends ServerTCP {
  private customLogger?: AppLogger;

  constructor(options: Required<TcpOptions>['options'], logger?: AppLogger) {
    super(options);
    this.customLogger = logger;
  }

  async handleMessage(socket: any, rawMessage: unknown): Promise<any> {
    const msg =
      typeof rawMessage === 'object' && rawMessage !== null
        ? (rawMessage as RawIncomingMessage)
        : undefined;

    const traceId = msg?.trace?.traceId || randomUUID();
    const userId = msg?.trace?.userId;
    const start = Date.now();

    return TracingContext.run({ traceId, userId }, async () => {
      let pattern = 'unknown';
      if (typeof msg?.pattern === 'string') {
        pattern = msg.pattern;
      } else if (typeof msg?.pattern === 'object' && msg?.pattern !== null) {
        pattern = JSON.stringify(msg.pattern);
      }

      try {
        // eslint-disable-next-line @typescript-eslint/no-unsafe-argument, @typescript-eslint/no-unsafe-return
        return await super.handleMessage(socket, rawMessage as any);
      } finally {
        const durationMs = Date.now() - start;
        if (this.customLogger) {
          this.customLogger.log(
            { cmd: pattern, durationMs },
            `TCP [${pattern}] completed in ${durationMs}ms`,
          );
        }
      }
    });
  }
}
