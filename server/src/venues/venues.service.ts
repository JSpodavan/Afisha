import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from '../database/entities/user.entity.js';
import { Event } from '../database/entities/event.entity.js';
import { Venue } from '../database/entities/venue.entity.js';
import type { CreateVenueDto } from './dto/create-venue.dto.js';
import type { UpdateVenueDto } from './dto/update-venue.dto.js';

@Injectable()
export class VenuesService {
  constructor(
    @InjectRepository(Venue)
    private readonly venues: Repository<Venue>,
    @InjectRepository(Event)
    private readonly events: Repository<Event>,
  ) {}

  findAll(): Promise<Venue[]> {
    return this.venues.find({ order: { name: 'ASC', id: 'ASC' } });
  }

  findMine(userId: string): Promise<Venue[]> {
    return this.venues.find({
      where: { createdBy: { id: userId } },
      order: { name: 'ASC', id: 'ASC' },
    });
  }
  async findOne(id: string): Promise<Venue> {
    this.assertId(id);
    const venue = await this.venues.findOne({ where: { id } });
    if (!venue) throw new NotFoundException('Площадка не найдена');
    return venue;
  }

  async create(dto: CreateVenueDto, userId: string): Promise<Venue> {
    const venue = this.venues.create({
      ...dto,
      createdBy: { id: userId } as User,
    });
    return this.venues.save(venue);
  }

  async update(id: string, dto: UpdateVenueDto, userId: string): Promise<Venue> {
    this.assertId(id);
    const venue = await this.venues.findOne({ where: { id, createdBy: { id: userId } } });
    if (!venue) {
      const exists = await this.venues.exist({ where: { id } });
      if (!exists) throw new NotFoundException('Площадка не найдена');
      throw new ForbiddenException('Можно изменять только свои площадки');
    }

    if (dto.capacity !== undefined) {
      const incompatibleEvents = await this.events
        .createQueryBuilder('event')
        .where('event.venue_id = :venueId', { venueId: id })
        .andWhere('event.participant_limit > :capacity', { capacity: dto.capacity })
        .getCount();
      if (incompatibleEvents > 0) {
        throw new ConflictException('Вместимость площадки не может быть меньше лимита участников существующего события');
      }
    }

    Object.assign(venue, dto);
    return this.venues.save(venue);
  }

  async remove(id: string, userId: string): Promise<{ message: string }> {
    const venue = await this.venues.findOne({ where: { id, createdBy: { id: userId } } });
    if (!venue) {
      const exists = await this.venues.exist({ where: { id } });
      if (!exists) throw new NotFoundException('Площадка не найдена');
      throw new ForbiddenException('Можно удалять только свои площадки');
    }

    try {
      await this.venues.remove(venue);
    } catch (error) {
      if (this.isForeignKeyViolation(error)) {
        throw new ConflictException('Нельзя удалить площадку, пока на ней запланированы события');
      }
      throw error;
    }

    return { message: 'Площадка удалена' };
  }

  private assertId(id: string): void {
    if (!/^\d+$/.test(id)) throw new NotFoundException('Площадка не найдена');
  }

  private isForeignKeyViolation(error: unknown): boolean {
    return typeof error === 'object' && error !== null && 'code' in error && error.code === '23503';
  }
}
