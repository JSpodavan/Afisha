import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthModule } from '../auth/auth.module.js';
import { Event, EventFile, Registration, Venue } from '../database/entities/index.js';
import { EventsController } from './events.controller.js';
import { EventsService } from './events.service.js';

@Module({
  imports: [TypeOrmModule.forFeature([Event, EventFile, Registration, Venue]), AuthModule],
  controllers: [EventsController],
  providers: [EventsService],
})
export class EventsModule {}
