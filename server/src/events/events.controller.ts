import {
  Body,
  BadRequestException,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  UseInterceptors,
  UploadedFile,
  Res,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiBody, ApiConsumes, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import { memoryStorage } from 'multer';
import type { Response } from 'express';
import { CurrentUser } from '../auth/decorators/current-user.decorator.js';
import { OrganizerOnly } from '../auth/decorators/access.decorator.js';
import type { AuthenticatedUser } from '../auth/types/authenticated-user.js';
import { ALLOWED_EVENT_IMAGE_TYPES, MAX_EVENT_IMAGE_SIZE_BYTES } from '../database/entities/domain.types.js';
import { CreateEventDto } from './dto/create-event.dto.js';
import { FindEventsDto } from './dto/find-events.dto.js';
import { FindRegistrationsDto } from './dto/find-registrations.dto.js';
import { UpdateEventDto } from './dto/update-event.dto.js';
import { EventsService } from './events.service.js';

@ApiTags('События')
@Controller('events')
export class EventsController {
  constructor(private readonly eventsService: EventsService) {}

  @Get('files/:storageKey')
  @ApiOperation({ summary: 'Получить обложку события' })
  async getImage(@Param('storageKey') storageKey: string, @Res() response: Response): Promise<void> {
    const image = await this.eventsService.getImage(storageKey);
    response.type(image.mimeType);
    response.setHeader('Cache-Control', 'public, max-age=3600');
    response.sendFile(image.path);
  }

  @Post(':id/image')
  @OrganizerOnly()
  @ApiConsumes('multipart/form-data')
  @ApiBody({ schema: { type: 'object', properties: { file: { type: 'string', format: 'binary' } } } })
  @UseInterceptors(FileInterceptor('file', {
    storage: memoryStorage(),
    limits: { fileSize: MAX_EVENT_IMAGE_SIZE_BYTES },
    fileFilter: (_request, file, callback) => {
      if (!ALLOWED_EVENT_IMAGE_TYPES.includes(file.mimetype as (typeof ALLOWED_EVENT_IMAGE_TYPES)[number])) return callback(new BadRequestException('Поддерживаются JPEG, PNG и WebP'), false);
      callback(null, true);
    },
  }))
  @ApiOperation({ summary: 'Загрузить или заменить обложку своего события' })
  uploadImage(@Param('id') id: string, @UploadedFile() file: Express.Multer.File, @CurrentUser() user: AuthenticatedUser) {
    return this.eventsService.uploadImage(id, user.sub, file);
  }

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

  @Get('archive')
  @ApiOperation({ summary: 'Найти прошедшие опубликованные события с фильтрами и пагинацией' })
  @ApiQuery({ name: 'page', required: false, example: 1 })
  @ApiQuery({ name: 'limit', required: false, example: 10 })
  @ApiQuery({ name: 'search', required: false, example: 'лекция' })
  @ApiQuery({ name: 'venueId', required: false, example: '1' })
  @ApiQuery({ name: 'from', required: false, example: '2026-01-01T00:00:00+08:00' })
  @ApiQuery({ name: 'to', required: false, example: '2026-12-31T23:59:59+08:00' })
  findArchived(@Query() query: FindEventsDto) {
    return this.eventsService.findArchived(query);
  }
  @Get('mine')
  @OrganizerOnly()
  @ApiOperation({ summary: 'Получить свои события, включая черновики (только организатор)' })
  findMine(@CurrentUser() user: AuthenticatedUser) {
    return this.eventsService.findMine(user.sub);
  }

  @Get(':id/registrations')
  @OrganizerOnly()
  @ApiOperation({ summary: 'Посмотреть страницу списка посетителей своего события (только организатор)' })
  @ApiQuery({ name: 'page', required: false, example: 1 })
  @ApiQuery({ name: 'limit', required: false, example: 25, maximum: 25 })
  findRegistrations(
    @Param('id') id: string,
    @CurrentUser() user: AuthenticatedUser,
    @Query() query: FindRegistrationsDto,
  ) {
    return this.eventsService.findRegistrations(id, user.sub, query);
  }  @Get(':id')
  @ApiOperation({ summary: 'Получить опубликованное событие по ID' })
  findPublishedById(@Param('id') id: string) {
    return this.eventsService.findPublishedById(id);
  }

  @Post()
  @OrganizerOnly()
  @ApiOperation({ summary: 'Создать черновик события (только организатор)' })
  create(@Body() dto: CreateEventDto, @CurrentUser() user: AuthenticatedUser) {
    return this.eventsService.create(dto, user.sub);
  }

  @Patch(':id/publish')
  @OrganizerOnly()
  @ApiOperation({ summary: 'Опубликовать своё будущее событие (только организатор)' })
  publish(@Param('id') id: string, @CurrentUser() user: AuthenticatedUser) {
    return this.eventsService.publish(id, user.sub);
  }

  @Patch(':id')
  @OrganizerOnly()
  @ApiOperation({ summary: 'Изменить своё событие (только организатор)' })
  update(
    @Param('id') id: string,
    @Body() dto: UpdateEventDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.eventsService.update(id, dto, user.sub);
  }

  @Delete(':id')
  @OrganizerOnly()
  @ApiOperation({ summary: 'Удалить своё событие (только организатор)' })
  remove(@Param('id') id: string, @CurrentUser() user: AuthenticatedUser) {
    return this.eventsService.remove(id, user.sub);
  }
}
