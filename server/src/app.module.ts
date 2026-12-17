import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AppController } from './app.controller.js';
import { AuthModule } from './auth/auth.module.js';
import { EventsModule } from './events/events.module.js';
import { databaseEntities } from './database/entities/index.js';
import { InitialSchema1765630000000 } from './database/migrations/1765630000000-initial-schema.js';
import { RegistrationsModule } from './registrations/registrations.module.js';
import { VenuesModule } from './venues/venues.module.js';

@Module({
  imports: [
    AuthModule,
    VenuesModule,
    EventsModule,
    RegistrationsModule,
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: ['../.env', '.env'],
    }),
    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        type: 'postgres' as const,
        host: config.get<string>('DB_HOST', 'localhost'),
        port: Number(config.get<string>('DB_PORT', '5432')),
        username: config.get<string>('DB_USERNAME', 'afisha'),
        password: config.get<string>('DB_PASSWORD', 'afisha_local_password'),
        database: config.get<string>('DB_NAME', 'afisha'),
        entities: [...databaseEntities],
        migrations: [InitialSchema1765630000000],
        migrationsRun: true,
        synchronize: false,
        logging: config.get<string>('DB_LOGGING', 'false') === 'true',
      }),
    }),
  ],
  controllers: [AppController],
})
export class AppModule {}
