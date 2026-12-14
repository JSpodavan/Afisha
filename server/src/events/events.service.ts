import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from '../database/entities/user.entity.js';
import { Event, EventStatus } from '../database/entities/index.js';
import { Venue } from '../database/entities/venue.entity.js';
import type { CreateEventDto } from './dto/create-event.dto.js';
import type { FindEventsDto } from './dto/find-events.dto.js';
import type { UpdateEventDto } from './dto/update-event.dto.js';

@Injectable()
export class EventsService {
  constructor(
    @InjectRepository(Event)
    private readonly events: Repository<Event>,
    @InjectRepository(Venue)
    private readonly venues: Repository<Venue>,
  ) {}

  async findPublished(query: FindEventsDto) {
    if (query.from && query.to && new Date(query.from) > new Date(query.to)) {
      throw new BadRequestException('Дата начала фильтра не может быть позже даты окончания');
    }

    const builder = this.events
      .createQueryBuilder('event')
      .leftJoinAndSelect('event.venue', 'venue')
      .where('event.status = :status', { status: EventStatus.PUBLISHED });

    if (query.search) {
      builder.andWhere('(event.title ILIKE :search OR event.description ILIKE :search)', {
        search: `%${query.search}%`,
      });
    }
    if (query.venueId) builder.andWhere('venue.id = :venueId', { venueId: query.venueId });
    if (query.from) builder.andWhere('event.startsAt >= :from', { from: query.from });
    if (query.to) builder.andWhere('event.startsAt <= :to', { to: query.to });

    const { page, limit } = query;
    const [items, total] = await builder
      .orderBy('event.startsAt', 'ASC')
      .addOrderBy('event.id', 'ASC')
      .skip((page - 1) * limit)
      .take(limit)
      .getManyAndCount();

    return { items, total, page, limit, pages: Math.ceil(total / limit) };
  }

  async findPublishedById(id: string): Promise<Event> {
    this.assertId(id);
    const event = await this.events.findOne({
      where: { id, status: EventStatus.PUBLISHED },
      relations: { venue: true },
    });
    if (!event) throw new NotFoundException('Опубликованное событие не найдено');
    return event;
  }

  findMine(userId: string): Promise<Event[]> {
    return this.events.find({
      where: { organizer: { id: userId } },
      relations: { venue: true },
      order: { startsAt: 'ASC', id: 'ASC' },
    });
  }

  async create(dto: CreateEventDto, userId: string): Promise<Event> {
    const venue = await this.venues.findOne({ where: { id: dto.venueId } });
    if (!venue) throw new NotFoundException('Площадка не найдена');
    this.validateEventValues(dto.startsAt, dto.endsAt, dto.participantLimit, venue.capacity);

    const event = this.events.create({
      title: dto.title,
      description: dto.description,
      startsAt: new Date(dto.startsAt),
      endsAt: new Date(dto.endsAt),
      participantLimit: dto.participantLimit,
      status: EventStatus.DRAFT,
      venue,
      organizer: { id: userId } as User,
    });
    return this.events.save(event);
  }

  async update(id: string, dto: UpdateEventDto, userId: string): Promise<Event> {
    const event = await this.findOwned(id, userId);
    const venue = dto.venueId
      ? await this.venues.findOne({ where: { id: dto.venueId } })
      : event.venue;
    if (!venue) throw new NotFoundException('Площадка не найдена');

    const startsAt = dto.startsAt ? new Date(dto.startsAt) : event.startsAt;
    const endsAt = dto.endsAt ? new Date(dto.endsAt) : event.endsAt;
    const participantLimit = dto.participantLimit ?? event.participantLimit;
    this.validateEventValues(startsAt, endsAt, participantLimit, venue.capacity);

    if (dto.title !== undefined) event.title = dto.title;
    if (dto.description !== undefined) event.description = dto.description;
    event.startsAt = startsAt;
    event.endsAt = endsAt;
    event.participantLimit = participantLimit;
    event.venue = venue;
    return this.events.save(event);
  }

  async publish(id: string, userId: string): Promise<Event> {
    const event = await this.findOwned(id, userId);
    if (event.startsAt <= new Date()) {
      throw new BadRequestException('Нельзя публиковать событие, время начала которого уже прошло');
    }
    event.status = EventStatus.PUBLISHED;
    return this.events.save(event);
  }

  async remove(id: string, userId: string): Promise<{ message: string }> {
    const event = await this.findOwned(id, userId);
    await this.events.remove(event);
    return { message: 'Событие удалено' };
  }

  private async findOwned(id: string, userId: string): Promise<Event> {
    this.assertId(id);
    const event = await this.events.findOne({
      where: { id, organizer: { id: userId } },
      relations: { venue: true, organizer: true },
    });
    if (event) return event;

    const exists = await this.events.exist({ where: { id } });
    if (!exists) throw new NotFoundException('Событие не найдено');
    throw new ForbiddenException('Можно изменять только свои события');
  }

  private validateEventValues(
    startsAt: string | Date,
    endsAt: string | Date,
    participantLimit: number,
    venueCapacity: number,
  ): void {
    if (new Date(endsAt) <= new Date(startsAt)) {
      throw new BadRequestException('Время окончания должно быть позже времени начала');
    }
    if (participantLimit > venueCapacity) {
      throw new BadRequestException('Лимит участников не может превышать вместимость площадки');
    }
  }

  private assertId(id: string): void {
    if (!/^\d+$/.test(id)) throw new NotFoundException('Событие не найдено');
  }
}
