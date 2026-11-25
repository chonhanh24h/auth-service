import { Global, Module, DynamicModule } from '@nestjs/common';
import { AppLogger } from './app.logger';

@Global()
@Module({
  providers: [
    {
      provide: AppLogger,
      useFactory: () => new AppLogger(),
    },
  ],
  exports: [AppLogger],
})
export class LoggerModule {
  static forRoot(serviceName: string): DynamicModule {
    return {
      module: LoggerModule,
      global: true,
      providers: [
        {
          provide: AppLogger,
          useFactory: () => new AppLogger(serviceName),
        },
      ],
      exports: [AppLogger],
    };
  }
}
