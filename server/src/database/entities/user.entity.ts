import { Check, Column, Entity, OneToMany, PrimaryGeneratedColumn, type Relation } from 'typeorm';
import { UserRole } from './domain.types.js';
import { EventFile } from './event-file.entity.js';
import { Event } from './event.entity.js';
import { Registration } from './registration.entity.js';
import { Venue } from './venue.entity.js';

@Entity({ name: 'users' })
@Check('users_role_chk', '"role" IN (\'PARTICIPANT\', \'ORGANIZER\')')
export class User {
  @PrimaryGeneratedColumn('identity', { type: 'bigint' })
  id!: string;

  @Column({ type: 'varchar', length: 254, unique: true })
  email!: string;

  @Column({ name: 'password_hash', type: 'text', select: false })
  passwordHash!: string;

  @Column({ name: 'full_name', type: 'varchar', length: 150 })
  fullName!: string;

  @Column({ type: 'varchar', length: 20, default: UserRole.PARTICIPANT })
  role!: UserRole;

  @Column({ name: 'created_at', type: 'timestamptz', default: () => 'CURRENT_TIMESTAMP' })
  createdAt!: Date;

  @OneToMany(() => Venue, (venue) => venue.createdBy)
  venues!: Relation<Venue[]>;

  @OneToMany(() => Event, (event) => event.organizer)
  organizedEvents!: Relation<Event[]>;

  @OneToMany(() => Registration, (registration) => registration.user)
  registrations!: Relation<Registration[]>;

  @OneToMany(() => EventFile, (eventFile) => eventFile.uploadedBy)
  uploadedFiles!: Relation<EventFile[]>;
}
