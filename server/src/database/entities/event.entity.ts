import {
  Check,
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
  type Relation,
} from 'typeorm';
import { Index } from 'typeorm';
import { EventStatus } from './domain.types.js';
import { EventFile } from './event-file.entity.js';
import { Registration } from './registration.entity.js';
import { User } from './user.entity.js';
import { Venue } from './venue.entity.js';

@Entity({ name: 'events' })
@Index('events_status_starts_at_idx', ['status', 'startsAt'])
@Index('events_venue_id_idx', ['venue'])
@Index('events_organizer_id_idx', ['organizer'])
@Check('events_valid_time', '"ends_at" > "starts_at"')
@Check('events_participant_limit_positive', '"participant_limit" > 0')
@Check(
  'events_status_chk',
  '"status" IN (\'DRAFT\', \'PUBLISHED\', \'CANCELLED\', \'COMPLETED\')',
)
export class Event {
  @PrimaryGeneratedColumn('identity', { type: 'bigint' })
  id!: string;

  @Column({ type: 'varchar', length: 200 })
  title!: string;

  @Column({ type: 'text' })
  description!: string;

  @Column({ name: 'starts_at', type: 'timestamptz' })
  startsAt!: Date;

  @Column({ name: 'ends_at', type: 'timestamptz' })
  endsAt!: Date;

  @Column({ name: 'participant_limit', type: 'integer' })
  participantLimit!: number;

  @Column({ type: 'varchar', length: 20, default: EventStatus.DRAFT })
  status!: EventStatus;

  @ManyToOne(() => Venue, (venue) => venue.events, { nullable: false, onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'venue_id' })
  venue!: Relation<Venue>;

  @ManyToOne(() => User, (user) => user.organizedEvents, {
    nullable: false,
    onDelete: 'RESTRICT',
  })
  @JoinColumn({ name: 'organizer_id' })
  organizer!: Relation<User>;

  @Column({ name: 'created_at', type: 'timestamptz', default: () => 'CURRENT_TIMESTAMP' })
  createdAt!: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz', default: () => 'CURRENT_TIMESTAMP' })
  updatedAt!: Date;

  @OneToMany(() => Registration, (registration) => registration.event)
  registrations!: Relation<Registration[]>;

  @OneToMany(() => EventFile, (eventFile) => eventFile.event)
  files!: Relation<EventFile[]>;
}
