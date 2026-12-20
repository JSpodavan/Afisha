import {
  Check,
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  Unique,
  type Relation,
} from 'typeorm';
import { Index } from 'typeorm';
import { RegistrationStatus } from './domain.types.js';
import { Event } from './event.entity.js';
import { User } from './user.entity.js';

@Entity({ name: 'registrations' })
@Index('registrations_event_status_queue_idx', ['event', 'status', 'registeredAt', 'id'])
@Index('registrations_user_id_idx', ['user'])
@Unique('registrations_one_per_user_event', ['event', 'user'])
@Check(
  'registrations_status_chk',
  '"status" IN (\'CONFIRMED\', \'WAITLISTED\', \'CANCELLED\')',
)
export class Registration {
  @PrimaryGeneratedColumn('identity', { type: 'bigint' })
  id!: string;

  @ManyToOne(() => Event, (event) => event.registrations, {
    nullable: false,
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'event_id' })
  event!: Relation<Event>;

  @ManyToOne(() => User, (user) => user.registrations, {
    nullable: false,
    onDelete: 'RESTRICT',
  })
  @JoinColumn({ name: 'user_id' })
  user!: Relation<User>;

  @Column({ type: 'varchar', length: 20 })
  status!: RegistrationStatus;

  @Column({ name: 'registered_at', type: 'timestamptz', default: () => 'CURRENT_TIMESTAMP' })
  registeredAt!: Date;

  @Column({ name: 'status_updated_at', type: 'timestamptz', default: () => 'CURRENT_TIMESTAMP' })
  statusUpdatedAt!: Date;
}
