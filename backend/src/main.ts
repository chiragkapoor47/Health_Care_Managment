import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { Logger, ValidationPipe } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';

async function bootstrap() {
  const logger = new Logger('HealthcareAPI');
  const app = await NestFactory.create(AppModule);

  app.enableCors({
    origin: '*',
    methods: 'GET,HEAD,PUT,PATCH,POST,DELETE,OPTIONS',
    credentials: true,
  });

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
      forbidNonWhitelisted: false,
    }),
  );

  // Swagger API Documentation
  const config = new DocumentBuilder()
    .setTitle('Healthcare Blockchain & AI Record Management API')
    .setDescription(
      'Unified enterprise platform integrating Patients, Doctors, Diagnostic Labs, Pharmacies, Hyperledger Fabric Blockchain, and AI Clinical Assistant.',
    )
    .setVersion('1.0')
    .addBearerAuth()
    .build();

  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('api/docs', app, document);

  const port = process.env.PORT || 4000;
  await app.listen(port, '0.0.0.0');
  logger.log(`Healthcare Backend REST API running at http://localhost:${port}`);
  logger.log(`Interactive API Documentation available at http://localhost:${port}/api/docs`);
}

bootstrap();
