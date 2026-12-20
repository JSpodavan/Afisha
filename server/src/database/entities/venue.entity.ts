import {
  Check,
  Column,
  Entity,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
  JoinColumn,
  type Relation,
} from 'typeorm';
import { Event } from './event.entity.js';
import { User } from './user.entity.js';

@Entity({ name: 'venues' })
@Check('venues_capacity_positive', '"capacity" > 0')
export class Venue {
  @PrimaryGeneratedColumn('identity', { type: 'bigint' })
  id!: string;

  @Column({ type: 'varchar', length: 160 })
  name!: string;

  @Column({ type: 'varchar', length: 300 })
  address!: string;

  @Column({ type: 'integer' })
  capacity!: number;

  @Column({ type: 'text', nullable: true })
  description!: string | null;

  @ManyToOne(() => User, (user) => user.venues, { nullable: false, onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'created_by' })
  createdBy!: Relation<User>;

  @Column({ name: 'created_at', type: 'timestamptz', default: () => 'CURRENT_TIMESTAMP' })
  createdAt!: Date;

  @OneToMany(() => Event, (event) => event.venue)
  events!: Relation<Event[]>;
}
