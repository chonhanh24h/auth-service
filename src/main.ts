import { NestFactory } from '@nestjs/core';
import { MicroserviceOptions } from '@nestjs/microservices';
import { AppModule } from './app.module';
import { config } from 'dotenv';
import { TracingServerTCP } from './common/tracing/tracing-server-tcp';
import { AppLogger } from './common/logger/app.logger';

// Tải biến môi trường từ file .env trước khi khởi tạo app
config();

async function bootstrap() {
  const port = process.env.PORT ? parseInt(process.env.PORT, 10) : 3001;
  const logger = new AppLogger('auth-service');

  const app = await NestFactory.createMicroservice<MicroserviceOptions>(
    AppModule,
    {
      strategy: new TracingServerTCP(
        {
          host: '0.0.0.0', // Để có thể kết nối từ bên ngoài container (nếu dùng Docker)
          port: port,
        },
        logger,
      ),
      logger: logger,
    },
  );

  await app.listen();
  logger.log(`Auth Microservice is running on port: ${port}`, 'Bootstrap');
}
bootstrap().catch((err) => {
  console.error(err);
});
