import type { MigrationInterface, QueryRunner } from 'typeorm';

export class InitialSchema1765630000000 implements MigrationInterface {
  name = 'InitialSchema1765630000000';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE "users" (
        "id" BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
        "email" VARCHAR(254) NOT NULL,
        "password_hash" TEXT NOT NULL,
        "full_name" VARCHAR(150) NOT NULL,
        "role" VARCHAR(20) NOT NULL DEFAULT 'PARTICIPANT',
        "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
        CONSTRAINT "users_email_uq" UNIQUE ("email"),
        CONSTRAINT "users_role_chk" CHECK ("role" IN ('PARTICIPANT', 'ORGANIZER'))
      )
    `);

    await queryRunner.query(`
      CREATE TABLE "venues" (
        "id" BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
        "name" VARCHAR(160) NOT NULL,
        "address" VARCHAR(300) NOT NULL,
        "capacity" INTEGER NOT NULL,
        "description" TEXT,
        "created_by" BIGINT NOT NULL,
        "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
        CONSTRAINT "venues_capacity_positive" CHECK ("capacity" > 0),
        CONSTRAINT "venues_created_by_fk" FOREIGN KEY ("created_by") REFERENCES "users"("id") ON DELETE RESTRICT
      )
    `);

    await queryRunner.query(`
      CREATE TABLE "events" (
        "id" BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
        "title" VARCHAR(200) NOT NULL,
        "description" TEXT NOT NULL,
        "starts_at" TIMESTAMPTZ NOT NULL,
        "ends_at" TIMESTAMPTZ NOT NULL,
        "participant_limit" INTEGER NOT NULL,
        "status" VARCHAR(20) NOT NULL DEFAULT 'DRAFT',
        "venue_id" BIGINT NOT NULL,
        "organizer_id" BIGINT NOT NULL,
        "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
        "updated_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
        CONSTRAINT "events_valid_time" CHECK ("ends_at" > "starts_at"),
        CONSTRAINT "events_participant_limit_positive" CHECK ("participant_limit" > 0),
        CONSTRAINT "events_status_chk" CHECK ("status" IN ('DRAFT', 'PUBLISHED', 'CANCELLED', 'COMPLETED')),
        CONSTRAINT "events_venue_fk" FOREIGN KEY ("venue_id") REFERENCES "venues"("id") ON DELETE RESTRICT,
        CONSTRAINT "events_organizer_fk" FOREIGN KEY ("organizer_id") REFERENCES "users"("id") ON DELETE RESTRICT
      )
    `);

    await queryRunner.query(`
      CREATE TABLE "registrations" (
        "id" BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
        "event_id" BIGINT NOT NULL,
        "user_id" BIGINT NOT NULL,
        "status" VARCHAR(20) NOT NULL,
        "registered_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
        "status_updated_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
        CONSTRAINT "registrations_one_per_user_event" UNIQUE ("event_id", "user_id"),
        CONSTRAINT "registrations_status_chk" CHECK ("status" IN ('CONFIRMED', 'WAITLISTED', 'CANCELLED')),
        CONSTRAINT "registrations_event_fk" FOREIGN KEY ("event_id") REFERENCES "events"("id") ON DELETE CASCADE,
        CONSTRAINT "registrations_user_fk" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT
      )
    `);

    await queryRunner.query(`
      CREATE TABLE "event_files" (
        "id" BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
        "event_id" BIGINT NOT NULL,
        "uploaded_by" BIGINT NOT NULL,
        "storage_key" TEXT NOT NULL,
        "original_name" VARCHAR(255) NOT NULL,
        "mime_type" VARCHAR(100) NOT NULL,
        "size_bytes" INTEGER NOT NULL,
        "uploaded_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
        CONSTRAINT "event_files_storage_key_uq" UNIQUE ("storage_key"),
        CONSTRAINT "event_files_mime_type_chk" CHECK ("mime_type" IN ('image/jpeg', 'image/png', 'image/webp')),
        CONSTRAINT "event_files_size_chk" CHECK ("size_bytes" > 0 AND "size_bytes" <= 5242880),
        CONSTRAINT "event_files_event_fk" FOREIGN KEY ("event_id") REFERENCES "events"("id") ON DELETE CASCADE,
        CONSTRAINT "event_files_uploader_fk" FOREIGN KEY ("uploaded_by") REFERENCES "users"("id") ON DELETE RESTRICT
      )
    `);

    await queryRunner.query('CREATE INDEX "events_status_starts_at_idx" ON "events" ("status", "starts_at")');
    await queryRunner.query('CREATE INDEX "events_venue_id_idx" ON "events" ("venue_id")');
    await queryRunner.query('CREATE INDEX "events_organizer_id_idx" ON "events" ("organizer_id")');
    await queryRunner.query(
      'CREATE INDEX "registrations_event_status_queue_idx" ON "registrations" ("event_id", "status", "registered_at", "id")',
    );
    await queryRunner.query('CREATE INDEX "registrations_user_id_idx" ON "registrations" ("user_id")');
    await queryRunner.query('CREATE INDEX "event_files_event_id_idx" ON "event_files" ("event_id")');
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('DROP TABLE "event_files"');
    await queryRunner.query('DROP TABLE "registrations"');
    await queryRunner.query('DROP TABLE "events"');
    await queryRunner.query('DROP TABLE "venues"');
    await queryRunner.query('DROP TABLE "users"');
  }
}
