import {
  Check,
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  type Relation,
} from 'typeorm';
import { Index } from 'typeorm';
import { Event } from './event.entity.js';
import { User } from './user.entity.js';

@Entity({ name: 'event_files' })
@Index('event_files_event_id_idx', ['event'])
@Check(
  'event_files_mime_type_chk',
  '"mime_type" IN (\'image/jpeg\', \'image/png\', \'image/webp\')',
)
@Check('event_files_size_chk', '"size_bytes" > 0 AND "size_bytes" <= 5242880')
export class EventFile {
  @PrimaryGeneratedColumn('identity', { type: 'bigint' })
  id!: string;

  @ManyToOne(() => Event, (event) => event.files, { nullable: false, onDelete: 'CASCADE' })
  @JoinColumn({ name: 'event_id' })
  event!: Relation<Event>;

  @ManyToOne(() => User, (user) => user.uploadedFiles, {
    nullable: false,
    onDelete: 'RESTRICT',
  })
  @JoinColumn({ name: 'uploaded_by' })
  uploadedBy!: Relation<User>;

  @Column({ name: 'storage_key', type: 'text', unique: true })
  storageKey!: string;

  @Column({ name: 'original_name', type: 'varchar', length: 255 })
  originalName!: string;

  @Column({ name: 'mime_type', type: 'varchar', length: 100 })
  mimeType!: string;

  @Column({ name: 'size_bytes', type: 'integer' })
  sizeBytes!: number;

  @Column({ name: 'uploaded_at', type: 'timestamptz', default: () => 'CURRENT_TIMESTAMP' })
  uploadedAt!: Date;
}
