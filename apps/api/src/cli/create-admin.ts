/**
 * Creates the first staff account for the dashboard.
 *
 *   ADMIN_EMAIL=you@example.com ADMIN_PASSWORD='a long passphrase' npm run admin:create -w @duset/api
 *
 * The values come from the environment (or apps/api/.env), never from the
 * command line or the repo, and the password is never printed. Running it again
 * with the same email changes nothing. Change the email or password later from
 * the dashboard's Account page.
 */
import { existsSync } from 'node:fs'
import { AdminBootstrapError, bootstrapAdmin } from '../auth/bootstrap-admin.js'
import { PasswordService } from '../auth/password.service.js'
import { PrismaService } from '../prisma/prisma.service.js'

const main = async (): Promise<number> => {
  if (existsSync('.env')) process.loadEnvFile('.env')

  // PrismaService, not a bare client: database access in this repository stays
  // behind the wrapper the API itself uses (AGENTS.md).
  const prisma = new PrismaService()
  try {
    const result = await bootstrapAdmin(prisma, new PasswordService(), {
      email: process.env.ADMIN_EMAIL,
      password: process.env.ADMIN_PASSWORD,
      name: process.env.ADMIN_NAME,
    })
    const email = (process.env.ADMIN_EMAIL ?? '').trim().toLowerCase()
    console.log(
      result === 'created'
        ? `Created the staff account ${email}. Sign in to the dashboard with it, then change the password from Account.`
        : `The staff account ${email} already exists; nothing changed.`,
    )
    return 0
  } catch (error) {
    if (error instanceof AdminBootstrapError) {
      console.error(error.message)
      return 1
    }
    throw error
  } finally {
    await prisma.$disconnect()
  }
}

process.exitCode = await main()
