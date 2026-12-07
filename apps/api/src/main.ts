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

  // CORS_ORIGIN is a comma-separated allowlist of origins. With credentials
  // enabled, a wildcard would let any site call the API with a visitor's
  // cookies, so an unset (or wildcard-only) value means no CORS at all:
  // the API then answers same-origin requests only.
  const configuredOrigins = (config.get<string>('CORS_ORIGIN') ?? '')
    .split(',')
    .map((origin) => origin.trim())
    .filter((origin) => origin.length > 0)
  const allowedOrigins = configuredOrigins.filter((origin) => origin !== '*')

  if (allowedOrigins.length !== configuredOrigins.length) {
    // eslint-disable-next-line no-console
    console.warn('CORS_ORIGIN contains "*", which cannot be combined with credentials; ignoring it.')
  }

  app.use(helmet())
  if (allowedOrigins.length > 0) {
    app.enableCors({ origin: allowedOrigins, credentials: true })
    // eslint-disable-next-line no-console
    console.log(`CORS enabled with credentials for: ${allowedOrigins.join(', ')}`)
  } else {
    app.enableCors({ origin: false })
    // eslint-disable-next-line no-console
    console.log('CORS disabled: no CORS_ORIGIN allowlist set, so only same-origin requests are served.')
  }

  // Every route lives under /api; the Swagger UI is opt-in and stays at /docs.
  app.setGlobalPrefix('api')
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
    }),
  )

  const nodeEnv = config.get<string>('NODE_ENV') ?? 'development'
  const swaggerRequested = (config.get<string>('ENABLE_SWAGGER') ?? '').trim().toLowerCase() === 'true'
  const swaggerEnabled = swaggerRequested && nodeEnv !== 'production'

  if (swaggerRequested && !swaggerEnabled) {
    // eslint-disable-next-line no-console
    console.warn('ENABLE_SWAGGER is set but NODE_ENV is "production"; the Swagger UI stays off.')
  }

  if (swaggerEnabled) {
    const document = SwaggerModule.createDocument(
      app,
      new DocumentBuilder()
        .setTitle('Duset Hotels KSA API')
        .setDescription('Backend for the Duset Hotel Suites website and dashboard.')
        .setVersion('0.1.0')
        .build(),
    )
    SwaggerModule.setup('docs', app, document)
    // eslint-disable-next-line no-console
    console.log('Swagger UI enabled at /docs')
  } else {
    // eslint-disable-next-line no-console
    console.log('Swagger UI disabled (set ENABLE_SWAGGER=true to serve /docs outside production).')
  }

  await app.listen(port)
  // eslint-disable-next-line no-console
  console.log(`API listening on http://localhost:${port}/api`)
}

void bootstrap()
