import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../auth/decorators/current-user.decorator.js';
import { Roles } from '../auth/decorators/roles.decorator.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { RolesGuard } from '../auth/guards/roles.guard.js';
import type { AuthenticatedUser } from '../auth/types/authenticated-user.js';
import { UserRole } from '../database/entities/domain.types.js';
import { CreateEventDto } from './dto/create-event.dto.js';
import { FindEventsDto } from './dto/find-events.dto.js';
import { UpdateEventDto } from './dto/update-event.dto.js';
import { EventsService } from './events.service.js';

@ApiTags('События')
@Controller('events')
export class EventsController {
  constructor(private readonly eventsService: EventsService) {}

  @Get()
  @ApiOperation({ summary: 'Найти опубликованные события с фильтрами и пагинацией' })
  @ApiQuery({ name: 'page', required: false, example: 1 })
  @ApiQuery({ name: 'limit', required: false, example: 10 })
  @ApiQuery({ name: 'search', required: false, example: 'лекция' })
  @ApiQuery({ name: 'venueId', required: false, example: '1' })
  @ApiQuery({ name: 'from', required: false, example: '2027-01-01T00:00:00+08:00' })
  @ApiQuery({ name: 'to', required: false, example: '2027-02-01T00:00:00+08:00' })
  findPublished(@Query() query: FindEventsDto) {
    return this.eventsService.findPublished(query);
  }

  @Get('mine')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ORGANIZER)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Получить свои события, включая черновики (только организатор)' })
  findMine(@CurrentUser() user: AuthenticatedUser) {
    return this.eventsService.findMine(user.sub);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Получить опубликованное событие по ID' })
  findPublishedById(@Param('id') id: string) {
    return this.eventsService.findPublishedById(id);
  }

  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ORGANIZER)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Создать черновик события (только организатор)' })
  create(@Body() dto: CreateEventDto, @CurrentUser() user: AuthenticatedUser) {
    return this.eventsService.create(dto, user.sub);
  }

  @Patch(':id/publish')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ORGANIZER)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Опубликовать своё будущее событие (только организатор)' })
  publish(@Param('id') id: string, @CurrentUser() user: AuthenticatedUser) {
    return this.eventsService.publish(id, user.sub);
  }

  @Patch(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ORGANIZER)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Изменить своё событие (только организатор)' })
  update(
    @Param('id') id: string,
    @Body() dto: UpdateEventDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.eventsService.update(id, dto, user.sub);
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ORGANIZER)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Удалить своё событие (только организатор)' })
  remove(@Param('id') id: string, @CurrentUser() user: AuthenticatedUser) {
    return this.eventsService.remove(id, user.sub);
  }
}
