import { Serializer } from '@nestjs/microservices';
import { randomUUID } from 'node:crypto';
import { TracingContext } from './tracing.context';

export class TracingClientSerializer implements Serializer {
  serialize(packet: unknown): Record<string, unknown> {
    const traceId = TracingContext.getTraceId() || randomUUID();
    const userId = TracingContext.getUserId();
    const packetObj =
      typeof packet === 'object' && packet !== null
        ? (packet as Record<string, unknown>)
        : { data: packet };

    return {
      ...packetObj,
      trace: {
        traceId,
        userId,
        timestamp: Date.now(),
      },
    };
  }
}
