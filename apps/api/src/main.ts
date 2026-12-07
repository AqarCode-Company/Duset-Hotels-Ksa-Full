import 'reflect-metadata'
import { ValidationPipe } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import { NestFactory } from '@nestjs/core'
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger'
import helmet from 'helmet'
import { AppModule } from './app.module.js'

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create(AppModule)
  const config = app.get(ConfigService)

  const port = Number(config.get<string>('PORT') ?? 3000)
  const corsOrigin = config.get<string>('CORS_ORIGIN') ?? '*'

  app.use(helmet())
  app.enableCors({
    origin: corsOrigin === '*' ? true : corsOrigin.split(',').map((origin) => origin.trim()),
    credentials: true,
  })

  // Every route lives under /api; the Swagger UI stays at /docs.
  app.setGlobalPrefix('api')
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
    }),
  )

  const document = SwaggerModule.createDocument(
    app,
    new DocumentBuilder()
      .setTitle('Duset Hotels KSA API')
      .setDescription('Backend for the Duset Hotel Suites website and dashboard.')
      .setVersion('0.1.0')
      .build(),
  )
  SwaggerModule.setup('docs', app, document)

  await app.listen(port)
  // eslint-disable-next-line no-console
  console.log(`API listening on http://localhost:${port}/api (docs: /docs)`)
}

void bootstrap()
