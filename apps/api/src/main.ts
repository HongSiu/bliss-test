import { ConsoleLogger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import helmet from 'helmet';
import { AppModule, ObserveInstrument } from './app.module.js';

async function bootstrap() {
  const app = await NestFactory.create(AppModule, {
    instrument: ObserveInstrument,
    logger: new ConsoleLogger({
      json: process.env.NODE_ENV === 'production',
      redact: ['password', 'authorization', 'passwordHash', 'hkid'],
    }),
  });

  app.enableShutdownHooks();
  const config = app.get(ConfigService);
  const origins = loopbackOrigins(config.getOrThrow<string>('CORS_ORIGIN'));

  app.enableCors({
    origin: origins,
    methods: ['GET', 'POST', 'OPTIONS'],
    allowedHeaders: ['Authorization', 'Content-Type'],
  });
  app.use(helmet());

  const document = SwaggerModule.createDocument(
    app,
    new DocumentBuilder()
      .setTitle('Bliss Registry API')
      .setDescription(
        'User records protected by a Bearer JWT. HKID numbers are returned in full only to admins.',
      )
      .setVersion('1.0')
      .addBearerAuth()
      .build(),
  );
  SwaggerModule.setup('docs', app, document);

  const port = Number(config.getOrThrow<number>('PORT'));
  await app.listen(port, '0.0.0.0');
}

await bootstrap();

function loopbackOrigins(configured: string): string[] {
  const origins = new Set(
    configured
      .split(',')
      .map((origin) => origin.trim())
      .filter(Boolean),
  );

  const snapshot = Array.from(origins);
  for (const origin of snapshot) {
    try {
      const url = new URL(origin);
      if (url.hostname === 'localhost') url.hostname = '127.0.0.1';
      else if (url.hostname === '127.0.0.1') url.hostname = 'localhost';
      else continue;
      origins.add(url.origin);
    } catch {
      continue;
    }
  }

  return [...origins];
}
