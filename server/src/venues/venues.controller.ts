import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
} from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../auth/decorators/current-user.decorator.js';
import { OrganizerOnly } from '../auth/decorators/access.decorator.js';
import type { AuthenticatedUser } from '../auth/types/authenticated-user.js';
import { CreateVenueDto } from './dto/create-venue.dto.js';
import { UpdateVenueDto } from './dto/update-venue.dto.js';
import { VenuesService } from './venues.service.js';

@ApiTags('Площадки')
@Controller('venues')
export class VenuesController {
  constructor(private readonly venuesService: VenuesService) {}

  @Get()
  @ApiOperation({ summary: 'Получить список площадок' })
  findAll() {
    return this.venuesService.findAll();
  }

  @Get('mine')
  @OrganizerOnly()
  @ApiOperation({ summary: 'Получить свои площадки (только организатор)' })
  findMine(@CurrentUser() user: AuthenticatedUser) {
    return this.venuesService.findMine(user.sub);
  }
  @Get(':id')
  @ApiOperation({ summary: 'Получить площадку по ID' })
  findOne(@Param('id') id: string) {
    return this.venuesService.findOne(id);
  }

  @Post()
  @OrganizerOnly()
  @ApiOperation({ summary: 'Создать площадку (только организатор)' })
  create(@Body() dto: CreateVenueDto, @CurrentUser() user: AuthenticatedUser) {
    return this.venuesService.create(dto, user.sub);
  }

  @Patch(':id')
  @OrganizerOnly()
  @ApiOperation({ summary: 'Изменить свою площадку (только организатор)' })
  update(
    @Param('id') id: string,
    @Body() dto: UpdateVenueDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.venuesService.update(id, dto, user.sub);
  }

  @Delete(':id')
  @OrganizerOnly()
  @ApiOperation({ summary: 'Удалить свою площадку, если у неё нет событий' })
  remove(@Param('id') id: string, @CurrentUser() user: AuthenticatedUser) {
    return this.venuesService.remove(id, user.sub);
  }
}
