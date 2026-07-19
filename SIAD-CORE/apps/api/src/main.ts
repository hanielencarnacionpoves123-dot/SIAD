import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  app.setGlobalPrefix('api/v1');

  const swaggerConfig = new DocumentBuilder()
    .setTitle('SIAD API')
    .setDescription(
      'Sistema Inteligente de Análisis de Datos — UNHEVAL egresados 2024. Muestreo M.A.S. y reportes descriptivos.',
    )
    .setVersion('1.0')
    .addTag('Salud', 'Estado del servicio y conexión PostgreSQL (Supabase)')
    .addTag('Población', 'Metadatos del dataset importado')
    .addTag('Muestreo', 'Cálculo M.A.S. y muestra activa')
    .addTag('Reportes', 'Tablas de frecuencia y datos para gráficos')
    .build();

  const document = SwaggerModule.createDocument(app, swaggerConfig);
  SwaggerModule.setup('api/docs', app, document, {
    customSiteTitle: 'SIAD — Documentación API',
  });

  const corsList = (process.env.CORS_ORIGIN ?? 'http://localhost:5173,http://localhost:5174')
    .split(',')
    .map((o) => o.trim().replace(/\/+$/, ''))
    .filter(Boolean);
  app.enableCors({
    origin: corsList,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
    exposedHeaders: ['Content-Disposition', 'Content-Length', 'Content-Type'],
  });
  const port = Number(process.env.PORT ?? 3000);
  await app.listen(port);
}

bootstrap();
