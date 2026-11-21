import { Injectable, LoggerService, Optional } from '@nestjs/common';
import pino, { Logger } from 'pino';
import { TracingContext } from '../tracing/tracing.context';

@Injectable()
export class AppLogger implements LoggerService {
  private readonly logger: Logger;
  private contextName?: string;

  constructor(@Optional() serviceName?: string) {
    const service = serviceName || process.env.SERVICE_NAME || 'auth-service';
    const isDev = process.env.NODE_ENV !== 'production';

    this.logger = pino({
      level: process.env.LOG_LEVEL || (isDev ? 'debug' : 'info'),
      formatters: {
        level(label) {
          return { level: label };
        },
      },
      timestamp: () => `,"timestamp":"${new Date().toISOString()}"`,
      base: {
        service,
        environment: process.env.NODE_ENV || 'dev',
      },
      redact: {
        paths: [
          'password',
          'token',
          'accessToken',
          'refreshToken',
          'authorization',
          'secret',
          '*.password',
          '*.token',
          '*.accessToken',
          '*.refreshToken',
          '*.authorization',
          '*.secret',
        ],
        censor: '[REDACTED]',
      },
      transport:
        process.env.LOG_PRETTY === 'true'
          ? {
              target: 'pino-pretty',
              options: { colorize: true, singleLine: true },
            }
          : undefined,
    });
  }

  setContext(context: string) {
    this.contextName = context;
  }

  private enrich(context?: string) {
    const trace = TracingContext.get();
    return {
      traceId: trace?.traceId,
      userId: trace?.userId,
      context: context || this.contextName,
    };
  }

  log(message: unknown, context?: string) {
    const meta = this.enrich(context);
    if (typeof message === 'object' && message !== null) {
      const msgObj = message as Record<string, unknown>;
      const msgText =
        typeof msgObj.message === 'string' ? msgObj.message : 'Log message';
      this.logger.info({ ...meta, ...msgObj }, msgText);
    } else {
      this.logger.info(meta, String(message));
    }
  }

  error(message: unknown, trace?: string, context?: string) {
    const meta = this.enrich(context);
    if (message instanceof Error) {
      this.logger.error(
        { ...meta, err: message, stack: message.stack },
        message.message,
      );
    } else if (typeof message === 'object' && message !== null) {
      const msgObj = message as Record<string, unknown>;
      const msgText =
        typeof msgObj.message === 'string' ? msgObj.message : 'Error occurred';
      this.logger.error({ ...meta, ...msgObj, stack: trace }, msgText);
    } else {
      this.logger.error({ ...meta, stack: trace }, String(message));
    }
  }

  warn(message: unknown, context?: string) {
    const meta = this.enrich(context);
    if (typeof message === 'object' && message !== null) {
      const msgObj = message as Record<string, unknown>;
      const msgText =
        typeof msgObj.message === 'string' ? msgObj.message : 'Warning';
      this.logger.warn({ ...meta, ...msgObj }, msgText);
    } else {
      this.logger.warn(meta, String(message));
    }
  }

  debug(message: unknown, context?: string) {
    const meta = this.enrich(context);
    if (typeof message === 'object' && message !== null) {
      const msgObj = message as Record<string, unknown>;
      const msgText =
        typeof msgObj.message === 'string' ? msgObj.message : 'Debug';
      this.logger.debug({ ...meta, ...msgObj }, msgText);
    } else {
      this.logger.debug(meta, String(message));
    }
  }

  verbose(message: unknown, context?: string) {
    const meta = this.enrich(context);
    if (typeof message === 'object' && message !== null) {
      const msgObj = message as Record<string, unknown>;
      const msgText =
        typeof msgObj.message === 'string' ? msgObj.message : 'Trace';
      this.logger.trace({ ...meta, ...msgObj }, msgText);
    } else {
      this.logger.trace(meta, String(message));
    }
  }
}
