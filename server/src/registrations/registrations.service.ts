import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
import {
  Event,
  EventStatus,
  Registration,
  RegistrationStatus,
} from '../database/entities/index.js';

@Injectable()
export class RegistrationsService {
  constructor(@InjectDataSource() private readonly dataSource: DataSource) {}

  async register(eventId: string, userId: string) {
    this.assertEventId(eventId);
    return this.dataSource.transaction(async (manager) => {
      const event = await manager
        .getRepository(Event)
        .createQueryBuilder('event')
        .setLock('pessimistic_write')
        .where('event.id = :eventId', { eventId })
        .getOne();

      if (!event) throw new NotFoundException('Событие не найдено');
      if (event.status !== EventStatus.PUBLISHED) {
        throw new BadRequestException('Запись доступна только на опубликованные события');
      }
      if (event.startsAt <= new Date()) {
        throw new BadRequestException('Нельзя записаться на уже начавшееся событие');
      }
      if (event.endsAt <= new Date()) {
        throw new BadRequestException('Нельзя записаться на завершившееся событие');
      }

      const registrations = manager.getRepository(Registration);
      const existing = await registrations.findOne({
        where: { event: { id: eventId }, user: { id: userId } },
      });
      if (existing && existing.status !== RegistrationStatus.CANCELLED) {
        throw new ConflictException('Вы уже записаны на это событие');
      }

      const confirmedCount = await registrations.count({
        where: { event: { id: eventId }, status: RegistrationStatus.CONFIRMED },
      });
      const status =
        confirmedCount < event.participantLimit
          ? RegistrationStatus.CONFIRMED
          : RegistrationStatus.WAITLISTED;
      const now = new Date();
      const registration =
        existing ??
        registrations.create({
          event: { id: eventId },
          user: { id: userId },
          registeredAt: now,
          statusUpdatedAt: now,
        });
      registration.status = status;
      registration.registeredAt = now;
      registration.statusUpdatedAt = now;

      const saved = await registrations.save(registration);
      return {
        id: saved.id,
        eventId,
        status: saved.status,
        registeredAt: saved.registeredAt,
        message:
          status === RegistrationStatus.CONFIRMED
            ? 'Вы записаны, место подтверждено'
            : 'Свободных мест нет, вы добавлены в лист ожидания',
      };
    });
  }

  async findMine(eventId: string, userId: string) {
    this.assertEventId(eventId);
    const registration = await this.dataSource.getRepository(Registration).findOne({
      where: { event: { id: eventId }, user: { id: userId } },
    });
    if (!registration) throw new NotFoundException('Регистрация на это событие не найдена');
    return {
      id: registration.id,
      eventId,
      status: registration.status,
      registeredAt: registration.registeredAt,
      statusUpdatedAt: registration.statusUpdatedAt,
    };
  }

  async cancel(eventId: string, userId: string) {
    this.assertEventId(eventId);
    return this.dataSource.transaction(async (manager) => {
      const event = await manager
        .getRepository(Event)
        .createQueryBuilder('event')
        .setLock('pessimistic_write')
        .where('event.id = :eventId', { eventId })
        .getOne();
      if (!event) throw new NotFoundException('Событие не найдено');

      const registrations = manager.getRepository(Registration);
      const registration = await registrations.findOne({
        where: { event: { id: eventId }, user: { id: userId } },
      });
      if (!registration || registration.status === RegistrationStatus.CANCELLED) {
        throw new NotFoundException('Активная регистрация на это событие не найдена');
      }

      const wasConfirmed = registration.status === RegistrationStatus.CONFIRMED;
      const now = new Date();
      registration.status = RegistrationStatus.CANCELLED;
      registration.statusUpdatedAt = now;
      await registrations.save(registration);

      let promotedFromWaitlist = false;
      if (wasConfirmed) {
        const nextInQueue = await registrations.findOne({
          where: { event: { id: eventId }, status: RegistrationStatus.WAITLISTED },
          order: { registeredAt: 'ASC', id: 'ASC' },
        });
        if (nextInQueue) {
          nextInQueue.status = RegistrationStatus.CONFIRMED;
          nextInQueue.statusUpdatedAt = now;
          await registrations.save(nextInQueue);
          promotedFromWaitlist = true;
        }
      }

      return { message: 'Регистрация отменена', promotedFromWaitlist };
    });
  }

  private assertEventId(eventId: string): void {
    if (!/^\d+$/.test(eventId)) throw new NotFoundException('Событие не найдено');
  }
}
