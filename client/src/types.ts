export type UserRole = 'PARTICIPANT' | 'ORGANIZER';
export type User = { id: string; email: string; fullName: string; role: UserRole };
export type AuthResult = { accessToken: string; user: User };

export type RegistrationStatus = 'CONFIRMED' | 'WAITLISTED' | 'CANCELLED';
export type Registration = {
  id: string;
  eventId: string;
  status: RegistrationStatus;
  registeredAt: string;
};

export type Venue = {
  id: string;
  name: string;
  address: string;
  capacity: number;
  description?: string | null;
};

export type EventStatus = 'DRAFT' | 'PUBLISHED' | 'CANCELLED' | 'COMPLETED';
export type EventFile = { storageKey: string };
export type EventItem = {
  id: string;
  title: string;
  description: string;
  startsAt: string;
  endsAt: string;
  participantLimit: number;
  status: EventStatus;
  venue: Venue;
  files?: EventFile[];
};
export type EventPage = {
  items: EventItem[];
  total: number;
  page: number;
  pages: number;
};
export type RegistrationSummary = {
  eventId: string;
  participantLimit: number;
  confirmedCount: number;
  waitingCount: number;
  total: number;
  page: number;
  limit: number;
  pages: number;
  registrations: { id: string; fullName: string; email: string; status: RegistrationStatus; registeredAt: string }[];
};

