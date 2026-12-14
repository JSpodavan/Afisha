import { EventFile } from './event-file.entity.js';
import { Event } from './event.entity.js';
import { Registration } from './registration.entity.js';
import { User } from './user.entity.js';
import { Venue } from './venue.entity.js';

export { EventFile, Event, Registration, User, Venue };
export {
  ALLOWED_EVENT_IMAGE_TYPES,
  EventStatus,
  MAX_EVENT_IMAGE_SIZE_BYTES,
  RegistrationStatus,
  UserRole,
} from './domain.types.js';

export const databaseEntities = [User, Venue, Event, Registration, EventFile] as const;
