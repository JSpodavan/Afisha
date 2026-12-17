import { Controller, Delete, Get, Param, Post } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../auth/decorators/current-user.decorator.js';
import { ParticipantOnly } from '../auth/decorators/access.decorator.js';
import type { AuthenticatedUser } from '../auth/types/authenticated-user.js';
import { RegistrationsService } from './registrations.service.js';

@ApiTags('Регистрации на события')
@ParticipantOnly()
@Controller('events/:eventId/registrations')
export class RegistrationsController {
  constructor(private readonly registrationsService: RegistrationsService) {}

  @Post()
  @ApiOperation({ summary: 'Записаться на событие или встать в лист ожидания' })
  register(@Param('eventId') eventId: string, @CurrentUser() user: AuthenticatedUser) {
    return this.registrationsService.register(eventId, user.sub);
  }

  @Get('me')
  @ApiOperation({ summary: 'Посмотреть свою регистрацию на событие' })
  findMine(@Param('eventId') eventId: string, @CurrentUser() user: AuthenticatedUser) {
    return this.registrationsService.findMine(eventId, user.sub);
  }

  @Delete('me')
  @ApiOperation({ summary: 'Отменить свою регистрацию' })
  cancel(@Param('eventId') eventId: string, @CurrentUser() user: AuthenticatedUser) {
    return this.registrationsService.cancel(eventId, user.sub);
  }
}



