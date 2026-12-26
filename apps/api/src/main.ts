import { ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { NestExpressApplication } from '@nestjs/platform-express';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import * as fs from 'fs';
import helmet from 'helmet';
import * as path from 'path';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  const configService = app.get(ConfigService);

  const apiPrefix = configService.get<string>('API_PREFIX', 'api/v1');
  const port = Number(
    configService.get<string>('PORT') || configService.get<string>('API_PORT') || 4000,
  );
  const corsOrigins = configService
    .get<string>('CORS_ORIGINS', 'http://localhost:3000,http://localhost:3001,http://localhost:8081')
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean);

  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' },
    }),
  );

  app.enableCors({
    origin: corsOrigins,
    credentials: true,
  });

  app.setGlobalPrefix(apiPrefix);
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  const apiRoot = fs.existsSync(path.resolve(process.cwd(), 'public', 'catalog'))
    ? process.cwd()
    : path.resolve(__dirname, '..');

  // Serve curated lookbook assets & locally uploaded media
  app.useStaticAssets(path.resolve(apiRoot, 'public', 'catalog'), {
    prefix: '/catalog/',
  });
  app.useStaticAssets(path.resolve(apiRoot, 'uploads'), {
    prefix: '/uploads/',
  });

  const swaggerConfig = new DocumentBuilder()
    .setTitle('Aziyah Boutique — Boutique Moments API')
    .setDescription('Unified Commerce REST API for Web, Android App, and Admin Dashboard')
    .setVersion('1.0.0')
    .addBearerAuth()
    .build();
  const document = SwaggerModule.createDocument(app, swaggerConfig);
  SwaggerModule.setup('api/docs', app, document);

  await app.listen(port, '0.0.0.0');
  console.log(`Aziyah Boutique API listening on http://0.0.0.0:${port}/${apiPrefix}`);
  console.log(`Swagger Docs available at http://0.0.0.0:${port}/api/docs`);
}

bootstrap();
