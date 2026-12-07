import 'reflect-metadata'
import { ValidationPipe } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import { NestFactory } from '@nestjs/core'
import type { NestExpressApplication } from '@nestjs/platform-express'
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger'
import { AppModule } from './app.module.js'
import { parseAllowedOrigins } from './auth/cors-origins.js'

/**
 * helmet 8 types its entry with a named default (`helmet as default`); the 7.x
 * line used `export = helmet`. Which of the two a build sees depends on the
 * module interop and resolution the compiler applies, and the type check Vercel
 * runs is not the same compiler run as `nest build`. A dynamic import is legal
 * for both shapes, and the callable is picked at runtime instead of at compile
 * time, so neither the import statement nor the call depends on
 * `esModuleInterop`.
 */
type HelmetMiddleware = (req: unknown, res: unknown, next: (error?: unknown) => void) => void
type HelmetFactory = (options?: Record<string, unknown>) => HelmetMiddleware

async function loadHelmet(): Promise<HelmetFactory> {
  const loaded: unknown = await import('helmet')
  const candidate = typeof loaded === 'function' ? loaded : (loaded as { default?: unknown }).default
  return candidate as HelmetFactory
}

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create<NestExpressApplication>(AppModule)
  const config = app.get(ConfigService)

  // The API runs behind a proxy (Vercel, or any reverse proxy). Without this
  // every visitor arrives with the proxy's address, so the password attempt
  // limit would be shared by everybody and one attacker's wrong guesses could
  // lock a real person out of their own account. One hop is what the documented
  // deployment has.
  //
  // It is a setting because it is only safe when the proxy is really there: a
  // server reached directly would take the client's word for its own address.
  // Set TRUST_PROXY=0 for a deployment with no proxy in front.
  const trustProxySetting = (config.get<string>('TRUST_PROXY') ?? '').trim() || '1'
  const trustProxy = Number(trustProxySetting)
  if (!Number.isInteger(trustProxy) || trustProxy < 0) {
    throw new Error('TRUST_PROXY must be 0 (no proxy) or a whole number of proxy hops.')
  }
  app.set('trust proxy', trustProxy)
  console.log(
    trustProxy === 0
      ? 'trust proxy off: the client address is the connection address.'
      : `trust proxy: ${trustProxy} hop(s) in front of the API.`,
  )

  // An empty or blank PORT would otherwise parse to 0 and bind a random port.
  const port = Number((config.get<string>('PORT') ?? '').trim() || 3000)

  // CORS_ORIGIN is a comma-separated allowlist of origins. The session is a
  // cookie, so a wildcard would let any site call the API with a visitor's
  // credentials; it is ignored. An unset value means no CORS at all: the API
  // then answers same-origin requests only.
  const { origins: allowedOrigins, hadWildcard } = parseAllowedOrigins(config.get<string>('CORS_ORIGIN'))

  if (hadWildcard) {
    console.warn('CORS_ORIGIN contains "*", which cannot be combined with credentials; ignoring it.')
  }

  app.use((await loadHelmet())())
  if (allowedOrigins.length > 0) {
    app.enableCors({
      origin: allowedOrigins,
      credentials: true,
      allowedHeaders: ['Content-Type', 'Accept', 'X-CSRF-Token'],
    })
    console.log(`CORS enabled with credentials for: ${allowedOrigins.join(', ')}`)
  } else {
    app.enableCors({ origin: false })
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
    console.log('Swagger UI enabled at /docs')
  } else {
    console.log('Swagger UI disabled (set ENABLE_SWAGGER=true to serve /docs outside production).')
  }

  await app.listen(port)
  console.log(`API listening on http://localhost:${port}/api`)
}

void bootstrap()
