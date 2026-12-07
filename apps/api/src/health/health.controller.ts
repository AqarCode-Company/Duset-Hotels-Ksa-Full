import { Controller, Get } from '@nestjs/common'
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger'

export interface HealthResponse {
  status: 'ok'
  uptime: number
}

@ApiTags('health')
@Controller('health')
export class HealthController {
  @Get()
  @ApiOperation({ summary: 'Liveness probe — status and process uptime in seconds' })
  @ApiOkResponse({ description: 'Service is up' })
  check(): HealthResponse {
    return { status: 'ok', uptime: Math.round(process.uptime()) }
  }
}
