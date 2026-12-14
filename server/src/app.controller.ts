import { Controller, Get } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('Состояние сервиса')
@Controller()
export class AppController {
  @Get('health')
  @ApiOperation({ summary: 'Проверить, что REST API запущен' })
  getHealth(): { status: string; service: string; timestamp: string } {
    return {
      status: 'ok',
      service: 'afisha-api',
      timestamp: new Date().toISOString(),
    };
  }
}
