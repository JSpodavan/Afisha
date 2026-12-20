import 'reflect-metadata';
import { hash } from 'bcryptjs';
import { rm, mkdir } from 'node:fs/promises';
import { resolve } from 'node:path';
import { DataSource } from 'typeorm';
import {
  databaseEntities,
  Event,
  EventStatus,
  Registration,
  RegistrationStatus,
  User,
  UserRole,
  Venue,
} from './entities/index.js';

const accounts = {
  organizer: { email: 'organizer@afisha.local', password: 'Organizer2026!', name: 'Демо Организатор' },
  secondOrganizer: { email: 'organizer2@afisha.local', password: 'Organizer2026!', name: 'Второй Организатор' },
  participant: { email: 'participant@afisha.local', password: 'Participant2026!', name: 'Демо Посетитель' },
};

const dataSource = new DataSource({
  type: 'postgres',
  host: process.env.DB_HOST ?? 'localhost',
  port: Number(process.env.DB_PORT ?? '5432'),
  username: process.env.DB_USERNAME ?? 'afisha',
  password: process.env.DB_PASSWORD ?? 'afisha_local_password',
  database: process.env.DB_NAME ?? 'afisha',
  entities: [...databaseEntities],
  synchronize: true,
});

async function ensureUser(email: string, fullName: string, passwordHash: string, role: UserRole): Promise<User> {
  const repository = dataSource.getRepository(User);
  let user = await repository.findOne({ where: { email } });
  if (!user) user = repository.create({ email, fullName, passwordHash, role });
  else {
    user.fullName = fullName;
    user.passwordHash = passwordHash;
    user.role = role;
  }
  return repository.save(user);
}

async function ensureVenue(name: string, address: string, capacity: number, organizer: User): Promise<Venue> {
  const repository = dataSource.getRepository(Venue);
  let venue = await repository.findOne({ where: { name, address, createdBy: { id: organizer.id } } });
  if (!venue) venue = repository.create({ name, address, capacity, createdBy: organizer });
  venue.capacity = capacity;
  venue.description = 'Демонстрационная площадка для курсового проекта.';
  return repository.save(venue);
}

async function ensureEvent(
  definition: { title: string; description: string; startsAt: Date; endsAt: Date; participantLimit: number },
  venue: Venue,
  organizer: User,
): Promise<Event> {
  const repository = dataSource.getRepository(Event);
  let event = await repository.findOne({ where: { title: definition.title, organizer: { id: organizer.id } } });
  if (!event) event = repository.create({ ...definition, status: EventStatus.PUBLISHED, venue, organizer });
  Object.assign(event, definition, { status: EventStatus.PUBLISHED, venue, organizer });
  return repository.save(event);
}

async function ensureRegistration(event: Event, user: User, status: RegistrationStatus, registeredAt: Date): Promise<void> {
  const repository = dataSource.getRepository(Registration);
  let registration = await repository.findOne({ where: { event: { id: event.id }, user: { id: user.id } } });
  if (!registration) registration = repository.create({ event, user });
  registration.status = status;
  registration.registeredAt = registeredAt;
  registration.statusUpdatedAt = registeredAt;
  await repository.save(registration);
}

async function resetData(): Promise<void> {
  await dataSource.query('DROP TABLE IF EXISTS migrations');
  await dataSource.query('TRUNCATE TABLE event_files, registrations, events, venues, users RESTART IDENTITY CASCADE');
  const uploadsDirectory = resolve(process.cwd(), 'uploads', 'events');
  await rm(uploadsDirectory, { recursive: true, force: true });
  await mkdir(uploadsDirectory, { recursive: true });
}

async function seed(): Promise<void> {
  await dataSource.initialize();
  if (process.argv.includes('--reset')) await resetData();

  const organizerHash = await hash(accounts.organizer.password, 12);
  const secondOrganizerHash = await hash(accounts.secondOrganizer.password, 12);
  const participantHash = await hash(accounts.participant.password, 12);
  const guestHash = await hash('DemoGuest2026!', 12);
  const organizer = await ensureUser(accounts.organizer.email, accounts.organizer.name, organizerHash, UserRole.ORGANIZER);
  const secondOrganizer = await ensureUser(accounts.secondOrganizer.email, accounts.secondOrganizer.name, secondOrganizerHash, UserRole.ORGANIZER);
  const participant = await ensureUser(accounts.participant.email, accounts.participant.name, participantHash, UserRole.PARTICIPANT);

  const venue = await ensureVenue('Городской концертный зал', 'ул. Центральная, 10', 120, organizer);
  const secondVenue = await ensureVenue('Культурный центр «Смена»', 'ул. Парковая, 7', 100, secondOrganizer);
  const now = Date.now();
  const hours = 60 * 60 * 1000;
  const days = 24 * hours;
  const mainEvent = await ensureEvent({
    title: 'Вечер живой музыки',
    description: 'Демонстрационное мероприятие с заполненными местами и очередью ожидания.',
    startsAt: new Date(now + 3 * days),
    endsAt: new Date(now + 3 * days + 3 * hours),
    participantLimit: 50,
  }, venue, organizer);

  const participants = dataSource.getRepository(User);
  const confirmedUsers: User[] = [participant];
  for (let index = 1; index < 50; index += 1) {
    const number = String(index).padStart(3, '0');
    confirmedUsers.push(await ensureUser(
      `visitor${number}@example.test`,
      `Посетитель ${number}`,
      guestHash,
      UserRole.PARTICIPANT,
    ));
  }
  const waitingUsers: User[] = [];
  for (let index = 1; index <= 3; index += 1) {
    const number = String(index).padStart(3, '0');
    waitingUsers.push(await ensureUser(
      `waiting${number}@example.test`,
      `Ожидающий посетитель ${number}`,
      guestHash,
      UserRole.PARTICIPANT,
    ));
  }
  void participants;

  const registrationBase = now - hours;
  for (const [index, user] of confirmedUsers.entries()) {
    await ensureRegistration(mainEvent, user, RegistrationStatus.CONFIRMED, new Date(registrationBase + index * 1000));
  }
  for (const [index, user] of waitingUsers.entries()) {
    await ensureRegistration(mainEvent, user, RegistrationStatus.WAITLISTED, new Date(registrationBase + (50 + index) * 1000));
  }

  await ensureEvent({
    title: 'Лекция о городской архитектуре',
    description: 'Открытая лекция об истории городских пространств.',
    startsAt: new Date(now + 7 * days),
    endsAt: new Date(now + 7 * days + 2 * hours),
    participantLimit: 60,
  }, venue, organizer);
  await ensureEvent({
    title: 'Мастер-класс по фотографии',
    description: 'Практическое занятие для начинающих фотографов.',
    startsAt: new Date(now + 10 * days),
    endsAt: new Date(now + 10 * days + 3 * hours),
    participantLimit: 25,
  }, secondVenue, secondOrganizer);
  await ensureEvent({
    title: 'Кинопоказ под открытым небом',
    description: 'Завершившееся мероприятие для демонстрации архива.',
    startsAt: new Date(now - 2 * days),
    endsAt: new Date(now - 2 * days + 2 * hours),
    participantLimit: 80,
  }, secondVenue, secondOrganizer);

  console.log('Демонстрационные данные добавлены.');
  console.log(`Участник: ${accounts.participant.email} / ${accounts.participant.password}`);
  console.log(`Организатор с событием и очередью: ${accounts.organizer.email} / ${accounts.organizer.password}`);
  console.log(`Второй организатор: ${accounts.secondOrganizer.email} / ${accounts.secondOrganizer.password}`);
  console.log('Вечер живой музыки: 50 подтверждённых записей, 3 человека в очереди.');
}

seed()
  .catch((error: unknown) => {
    console.error('Не удалось добавить демонстрационные данные:', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    if (dataSource.isInitialized) await dataSource.destroy();
  });

