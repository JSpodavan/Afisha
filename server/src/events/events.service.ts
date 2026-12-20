import {
  BadRequestException,
  ForbiddenException,
  Logger,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { promises as fs } from 'node:fs';
import { join } from 'node:path';
import { randomUUID } from 'node:crypto';
import { InjectDataSource, InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { User } from '../database/entities/user.entity.js';
import { Event, EventFile, EventStatus, Registration, RegistrationStatus, ALLOWED_EVENT_IMAGE_TYPES, MAX_EVENT_IMAGE_SIZE_BYTES } from '../database/entities/index.js';
import { Venue } from '../database/entities/venue.entity.js';
import type { CreateEventDto } from './dto/create-event.dto.js';
import type { FindEventsDto } from './dto/find-events.dto.js';
import type { FindRegistrationsDto } from './dto/find-registrations.dto.js';
import type { UpdateEventDto } from './dto/update-event.dto.js';

@Injectable()
export class EventsService {
  private readonly logger = new Logger(EventsService.name);

  constructor(
    @InjectDataSource()
    private readonly dataSource: DataSource,
    @InjectRepository(Event)
    private readonly events: Repository<Event>,
    @InjectRepository(Venue)
    private readonly venues: Repository<Venue>,
    @InjectRepository(EventFile)
    private readonly eventFiles: Repository<EventFile>,
    @InjectRepository(Registration)
    private readonly registrations: Repository<Registration>,
  ) {}

  findPublished(query: FindEventsDto) {
    return this.findCatalog(query, false);
  }

  findArchived(query: FindEventsDto) {
    return this.findCatalog(query, true);
  }

  private async findCatalog(query: FindEventsDto, archived: boolean) {
    if (query.from && query.to && new Date(query.from) > new Date(query.to)) {
      throw new BadRequestException('Дата начала фильтра не может быть позже даты окончания');
    }

    const now = new Date();
    const builder = this.events
      .createQueryBuilder('event')
      .leftJoinAndSelect('event.venue', 'venue')
      .leftJoinAndSelect('event.files', 'files')
      .where('event.status = :status', { status: EventStatus.PUBLISHED })
      .andWhere(archived ? 'event.endsAt < :now' : 'event.endsAt >= :now', { now });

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
      .orderBy('event.startsAt', archived ? 'DESC' : 'ASC')
      .addOrderBy('event.id', archived ? 'DESC' : 'ASC')
      .skip((page - 1) * limit)
      .take(limit)
      .getManyAndCount();

    return { items, total, page, limit, pages: Math.ceil(total / limit) };
  }
  async findRegistrations(id: string, userId: string, query: FindRegistrationsDto) {
    const event = await this.findOwned(id, userId);
    const where = { event: { id } };
    const [confirmedCount, waitingCount, [registrations, total]] = await Promise.all([
      this.registrations.count({ where: { ...where, status: RegistrationStatus.CONFIRMED } }),
      this.registrations.count({ where: { ...where, status: RegistrationStatus.WAITLISTED } }),
      this.registrations.findAndCount({
        where,
        relations: { user: true },
        order: { registeredAt: 'ASC', id: 'ASC' },
        skip: (query.page - 1) * query.limit,
        take: query.limit,
      }),
    ]);

    return {
      eventId: event.id,
      participantLimit: event.participantLimit,
      confirmedCount,
      waitingCount,
      total,
      page: query.page,
      limit: query.limit,
      pages: Math.ceil(total / query.limit),
      registrations: registrations.map((item) => ({
        id: item.id,
        fullName: item.user.fullName,
        email: item.user.email,
        status: item.status,
        registeredAt: item.registeredAt,
      })),
    };
  }
  async findPublishedById(id: string): Promise<Event> {
    this.assertId(id);
    const event = await this.events.findOne({
      where: { id, status: EventStatus.PUBLISHED },
      relations: { venue: true, files: true },
    });
    if (!event) throw new NotFoundException('Опубликованное событие не найдено');
    return event;
  }

  findMine(userId: string): Promise<Event[]> {
    return this.events.find({
      where: { organizer: { id: userId } },
      relations: { venue: true, files: true },
      order: { startsAt: 'ASC', id: 'ASC' },
    });
  }

  async uploadImage(id: string, userId: string, file: Express.Multer.File): Promise<EventFile> {
    const event = await this.findOwned(id, userId);
    if (!file) throw new BadRequestException('Выберите изображение для загрузки');
    if (!ALLOWED_EVENT_IMAGE_TYPES.includes(file.mimetype as (typeof ALLOWED_EVENT_IMAGE_TYPES)[number])) {
      throw new BadRequestException('Поддерживаются изображения JPEG, PNG и WebP');
    }
    if (file.size < 1 || file.size > MAX_EVENT_IMAGE_SIZE_BYTES) {
      throw new BadRequestException('Размер изображения должен быть не больше 5 МБ');
    }
    const detectedType = this.detectImageType(file.buffer);
    if (!detectedType || detectedType !== file.mimetype) {
      throw new BadRequestException('Содержимое файла не соответствует формату изображения');
    }

    const extension = detectedType === 'image/jpeg' ? '.jpg' : detectedType === 'image/png' ? '.png' : '.webp';
    const storageKey = `${randomUUID()}${extension}`;
    const directory = join(process.cwd(), 'uploads', 'events');
    await fs.mkdir(directory, { recursive: true });
    await fs.writeFile(join(directory, storageKey), file.buffer, { flag: 'wx' });

    try {
      const previous = await this.eventFiles.findOne({ where: { event: { id } } });
      const metadata = this.eventFiles.create({
        event,
        uploadedBy: { id: userId } as User,
        storageKey,
        originalName: file.originalname.slice(0, 255),
        mimeType: file.mimetype,
        sizeBytes: file.size,
      });
      const saved = await this.eventFiles.save(metadata);
      if (previous) {
        await fs.rm(join(directory, previous.storageKey), { force: true });
        await this.eventFiles.remove(previous);
      }
      return saved;
    } catch (reason) {
      await fs.rm(join(directory, storageKey), { force: true });
      throw reason;
    }
  }

  private detectImageType(buffer: Buffer): string | null {
    if (buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
      return 'image/jpeg';
    }
    if (
      buffer.length >= 8 &&
      buffer.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))
    ) {
      return 'image/png';
    }
    if (
      buffer.length >= 12 &&
      buffer.toString('ascii', 0, 4) === 'RIFF' &&
      buffer.toString('ascii', 8, 12) === 'WEBP'
    ) {
      return 'image/webp';
    }
    return null;
  }

  async getImage(storageKey: string): Promise<{ path: string; mimeType: string }> {
    const metadata = await this.eventFiles.findOne({ where: { storageKey } });
    if (!metadata) throw new NotFoundException('Изображение не найдено');
    const path = join(process.cwd(), 'uploads', 'events', metadata.storageKey);
    try {
      await fs.access(path);
    } catch {
      throw new NotFoundException('Файл изображения отсутствует в хранилище');
    }
    return { path, mimeType: metadata.mimeType };
  }

  async create(dto: CreateEventDto, userId: string): Promise<Event> {
    const venue = await this.findOwnedVenue(dto.venueId, userId);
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
    await this.findOwned(id, userId);
    return this.dataSource.transaction(async (manager) => {
      const eventRepository = manager.getRepository(Event);
      const event = await eventRepository
        .createQueryBuilder('event')
        .leftJoinAndSelect('event.venue', 'venue')
        .leftJoinAndSelect('event.organizer', 'organizer')
        .setLock('pessimistic_write', undefined, ['event'])
        .where('event.id = :id', { id })
        .andWhere('organizer.id = :userId', { userId })
        .getOne();
      if (!event) throw new NotFoundException('Событие не найдено');
      const venue = dto.venueId ? await this.findOwnedVenue(dto.venueId, userId) : event.venue;
      const startsAt = dto.startsAt ? new Date(dto.startsAt) : event.startsAt;
      const endsAt = dto.endsAt ? new Date(dto.endsAt) : event.endsAt;
      const previousLimit = event.participantLimit;
      const participantLimit = dto.participantLimit ?? previousLimit;
      this.validateEventValues(startsAt, endsAt, participantLimit, venue.capacity);
      const registrations = manager.getRepository(Registration);
      const confirmedCount = await registrations.count({
        where: { event: { id }, status: RegistrationStatus.CONFIRMED },
      });
      if (confirmedCount > participantLimit) {
        throw new BadRequestException(
          'Лимит участников нельзя уменьшить ниже числа подтверждённых регистраций',
        );
      }
      if (dto.title !== undefined) event.title = dto.title;
      if (dto.description !== undefined) event.description = dto.description;
      event.startsAt = startsAt;
      event.endsAt = endsAt;
      event.participantLimit = participantLimit;
      event.venue = venue;
      const saved = await eventRepository.save(event);
      if (participantLimit > previousLimit) {
        const waiting = await registrations.find({
          where: { event: { id }, status: RegistrationStatus.WAITLISTED },
          order: { registeredAt: 'ASC', id: 'ASC' },
          take: participantLimit - confirmedCount,
        });
        const statusUpdatedAt = new Date();
        for (const registration of waiting) {
          registration.status = RegistrationStatus.CONFIRMED;
          registration.statusUpdatedAt = statusUpdatedAt;
        }
        if (waiting.length > 0) await registrations.save(waiting);
      }
      return saved;
    });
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
    const files = await this.eventFiles.find({ where: { event: { id } } });
    await this.events.remove(event);
    const directory = join(process.cwd(), 'uploads', 'events');
    const cleanup = await Promise.allSettled(
      files.map((file) => fs.rm(join(directory, file.storageKey), { force: true })),
    );
    if (cleanup.some((result) => result.status === 'rejected')) {
      this.logger.error('Не удалось удалить файлы обложек события ' + id);
    }
    return { message: 'Событие удалено' };
  }
  private async findOwnedVenue(id: string, userId: string): Promise<Venue> {
    const venue = await this.venues.findOne({ where: { id, createdBy: { id: userId } } });
    if (venue) return venue;

    const exists = await this.venues.exist({ where: { id } });
    if (!exists) throw new NotFoundException('Площадка не найдена');
    throw new ForbiddenException('Можно использовать только свои площадки');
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
