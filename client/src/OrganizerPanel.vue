<script setup lang="ts">
import { onMounted, ref } from 'vue';
import { apiRequest } from './api';
import type { EventItem, RegistrationSummary, Venue } from './types';

type EventForm = {
  title: string;
  description: string;
  startsAt: string;
  endsAt: string;
  participantLimit: number;
  venueId: string;
};

const props = defineProps<{ token: string }>();
const emit = defineEmits<{ eventsChanged: [] }>();
const venues = ref<Venue[]>([]);
const events = ref<EventItem[]>([]);
const registrationSummaries = ref<Record<string, RegistrationSummary>>({});
const expandedRegistrations = ref<Record<string, boolean>>({});
const registrationPages = ref<Record<string, number>>({});
const loadingRegistrations = ref('');
const busy = ref(false);
const savingVenue = ref(false);
const editingVenueId = ref('');
const editingId = ref('');
const message = ref('');
const error = ref('');
const venueForm = ref({ name: '', address: '', capacity: 50, description: '' });
const emptyEventForm = (): EventForm => ({ title: '', description: '', startsAt: '', endsAt: '', participantLimit: 20, venueId: '' });
const eventForm = ref<EventForm>(emptyEventForm());

function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  return apiRequest<T>(path, init, props.token);
}

function setError(reason: unknown) {
  error.value = reason instanceof Error ? reason.message : 'Произошла ошибка';
  message.value = '';
}

async function load() {
  busy.value = true;
  try {
    const [venueList, eventList] = await Promise.all([
      request<Venue[]>('/venues/mine'),
      request<EventItem[]>('/events/mine'),
    ]);
    venues.value = venueList;
    events.value = eventList;
  } catch (reason) { setError(reason); }
  finally { busy.value = false; }
}

async function saveVenue() {
  error.value = ''; message.value = ''; savingVenue.value = true;
  try {
    const isEditing = Boolean(editingVenueId.value);
    const incompatibleEvent = events.value.find(
      (event) => event.venue.id === editingVenueId.value && event.participantLimit > venueForm.value.capacity,
    );
    if (incompatibleEvent) {
      error.value = `Вместимость должна быть не меньше лимита события «${incompatibleEvent.title}»`;
      message.value = '';
      return;
    }
    const path = isEditing ? `/venues/${editingVenueId.value}` : '/venues';
    await request<Venue>(path, {
      method: isEditing ? 'PATCH' : 'POST',
      body: JSON.stringify(venueForm.value),
    });
    editingVenueId.value = '';
    venueForm.value = { name: '', address: '', capacity: 50, description: '' };
    message.value = isEditing ? 'Изменения площадки сохранены' : 'Площадка создана';
    await load();
    emit('eventsChanged');
  } catch (reason) { setError(reason); }
  finally { savingVenue.value = false; }
}

function editVenue(venue: Venue) {
  editingVenueId.value = venue.id;
  venueForm.value = {
    name: venue.name,
    address: venue.address,
    capacity: venue.capacity,
    description: venue.description ?? '',
  };
  message.value = ''; error.value = '';
  document.getElementById('organizer-venue-form')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
}

function resetVenueForm() {
  editingVenueId.value = '';
  venueForm.value = { name: '', address: '', capacity: 50, description: '' };
}

async function deleteVenue(venue: Venue) {
  if (!window.confirm(`Удалить площадку «${venue.name}»? Площадки с событиями удалить нельзя.`)) return;
  error.value = ''; message.value = '';
  try {
    await request<{ message: string }>(`/venues/${venue.id}`, { method: 'DELETE' });
    message.value = 'Площадка удалена';
    await load();
    emit('eventsChanged');
  } catch (reason) { setError(reason); }
}

function toLocalInput(value: string) {
  const date = new Date(value);
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
}

function editEvent(event: EventItem) {
  editingId.value = event.id;
  eventForm.value = {
    title: event.title,
    description: event.description,
    startsAt: toLocalInput(event.startsAt),
    endsAt: toLocalInput(event.endsAt),
    participantLimit: event.participantLimit,
    venueId: event.venue.id,
  };
  message.value = '';
  error.value = '';
  document.getElementById('organizer-event-form')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
}

function resetEventForm() {
  editingId.value = '';
  eventForm.value = emptyEventForm();
}

async function saveEvent() {
  error.value = ''; message.value = '';
  const selectedVenue = venues.value.find((venue) => venue.id === eventForm.value.venueId);
  if (selectedVenue && eventForm.value.participantLimit > selectedVenue.capacity) {
    error.value = 'Лимит участников не может превышать вместимость площадки';
    return;
  }
  if (new Date(eventForm.value.endsAt) <= new Date(eventForm.value.startsAt)) {
    error.value = 'Время окончания должно быть позже времени начала';
    return;
  }
  const body = {
    ...eventForm.value,
    startsAt: new Date(eventForm.value.startsAt).toISOString(),
    endsAt: new Date(eventForm.value.endsAt).toISOString(),
  };
  try {
    if (editingId.value) {
      await request<EventItem>(`/events/${editingId.value}`, { method: 'PATCH', body: JSON.stringify(body) });
      message.value = 'Изменения сохранены';
    } else {
      await request<EventItem>('/events', { method: 'POST', body: JSON.stringify(body) });
      message.value = 'Событие создано как черновик';
    }
    resetEventForm();
    await load();
    emit('eventsChanged');
  } catch (reason) { setError(reason); }
}

async function publishEvent(event: EventItem) {
  error.value = ''; message.value = '';
  try {
    await request<EventItem>(`/events/${event.id}/publish`, { method: 'PATCH' });
    message.value = 'Событие опубликовано';
    await load();
    emit('eventsChanged');
  } catch (reason) { setError(reason); }
}

async function deleteEvent(event: EventItem) {
  if (!window.confirm(`Удалить событие «${event.title}»? Все регистрации на него также будут удалены.`)) return;
  error.value = ''; message.value = '';
  try {
    await request<{ message: string }>(`/events/${event.id}`, { method: 'DELETE' });
    message.value = 'Событие удалено';
    await load();
    emit('eventsChanged');
  } catch (reason) { setError(reason); }
}

async function loadRegistrationPage(event: EventItem, page: number) {
  loadingRegistrations.value = event.id;
  try {
    const summary = await request<RegistrationSummary>(`/events/${event.id}/registrations?page=${page}&limit=25`);
    registrationSummaries.value = { ...registrationSummaries.value, [event.id]: summary };
    registrationPages.value = { ...registrationPages.value, [event.id]: summary.page };
    expandedRegistrations.value = { ...expandedRegistrations.value, [event.id]: true };
  } catch (reason) { setError(reason); }
  finally { loadingRegistrations.value = ''; }
}

async function toggleRegistrations(event: EventItem) {
  if (registrationSummaries.value[event.id]) {
    expandedRegistrations.value = { ...expandedRegistrations.value, [event.id]: !expandedRegistrations.value[event.id] };
    return;
  }
  await loadRegistrationPage(event, 1);
}
function registrationStatusLabel(status: RegistrationSummary['registrations'][number]['status']) {
  return status === 'CONFIRMED' ? 'Место подтверждено' : status === 'WAITLISTED' ? 'Лист ожидания' : 'Отменена';
}

function registrationDate(value: string) {
  return new Intl.DateTimeFormat('ru-RU', { dateStyle: 'short', timeStyle: 'short' }).format(new Date(value));
}
async function uploadImage(event: EventItem, input: HTMLInputElement) {
  const file = input.files?.[0];
  if (!file) return;
  input.value = '';
  error.value = ''; message.value = '';
  const allowed = ['image/jpeg', 'image/png', 'image/webp'];
  if (!allowed.includes(file.type)) { error.value = 'Выберите JPEG, PNG или WebP'; return; }
  if (file.size > 5 * 1024 * 1024) { error.value = 'Размер изображения не должен превышать 5 МБ'; return; }
  const form = new FormData();
  form.append('file', file);
  try {
    await request(`/events/${event.id}/image`, { method: 'POST', body: form });
    message.value = `Обложка события «${event.title}» загружена`;
    await load();
    emit('eventsChanged');
  } catch (reason) { setError(reason); }
}

function dateLabel(value: string) {
  return new Intl.DateTimeFormat('ru-RU', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value));
}
function statusLabel(status: EventItem['status']) {
  return status === 'DRAFT' ? 'Черновик' : status === 'PUBLISHED' ? 'Опубликовано' : status === 'CANCELLED' ? 'Отменено' : 'Завершено';
}

onMounted(load);
</script>

<template>
  <section class="organizer-panel" aria-labelledby="organizer-title">
    <div class="organizer-heading">
      <div><p class="eyebrow">Панель организатора</p><h2 id="organizer-title">Управление афишей</h2></div>
      <button class="button button-light" type="button" :disabled="busy" @click="load">Обновить</button>
    </div>
    <div v-if="message || error" class="organizer-message" :class="{ 'organizer-error': error }" role="status">{{ error || message }}</div>

    <div class="organizer-forms">
      <form id="organizer-venue-form" class="organizer-form" @submit.prevent="saveVenue">
        <h3>{{ editingVenueId ? 'Изменить площадку' : 'Добавить площадку' }}</h3>
        <label class="form-field"><span>Название</span><input v-model.trim="venueForm.name" maxlength="160" required /></label>
        <label class="form-field"><span>Адрес</span><input v-model.trim="venueForm.address" maxlength="300" required /></label>
        <label class="form-field"><span>Вместимость, человек</span><input v-model.number="venueForm.capacity" type="number" min="1" max="100000" required /></label>
        <label class="form-field"><span>Описание</span><textarea v-model.trim="venueForm.description" rows="3" maxlength="2000"></textarea></label>
        <div class="organizer-form-actions"><button class="button button-dark" type="submit" :disabled="savingVenue">{{ savingVenue ? 'Сохраняем…' : editingVenueId ? 'Сохранить площадку' : 'Создать площадку' }}</button><button v-if="editingVenueId" class="button button-light" type="button" @click="resetVenueForm">Отмена</button></div>
        <p class="organizer-hint">Доступно площадок: {{ venues.length }}</p>
      </form>

      <form id="organizer-event-form" class="organizer-form" @submit.prevent="saveEvent">
        <h3>{{ editingId ? 'Изменить событие' : 'Создать событие' }}</h3>
        <label class="form-field"><span>Название</span><input v-model.trim="eventForm.title" maxlength="200" required /></label>
        <label class="form-field"><span>Описание</span><textarea v-model.trim="eventForm.description" rows="3" maxlength="10000" required></textarea></label>
        <div class="organizer-date-fields">
          <label class="form-field"><span>Начало</span><input v-model="eventForm.startsAt" type="datetime-local" required /></label>
          <label class="form-field"><span>Окончание</span><input v-model="eventForm.endsAt" type="datetime-local" required /></label>
        </div>
        <div class="organizer-date-fields">
          <label class="form-field"><span>Лимит участников</span><input v-model.number="eventForm.participantLimit" type="number" min="1" max="100000" required /></label>
          <label class="form-field"><span>Площадка</span><select v-model="eventForm.venueId" required><option disabled value="">Выберите площадку</option><option v-for="venue in venues" :key="venue.id" :value="venue.id">{{ venue.name }} · {{ venue.capacity }} мест</option></select></label>
        </div>
        <div class="organizer-form-actions"><button class="button button-dark" type="submit">{{ editingId ? 'Сохранить' : 'Создать черновик' }}</button><button v-if="editingId" class="button button-light" type="button" @click="resetEventForm">Отмена</button></div>
        <p v-if="!venues.length" class="organizer-hint">Сначала добавьте площадку, чтобы создать событие.</p>
      </form>
    </div>

    <div class="managed-venues">
      <div class="managed-heading"><h3>Мои площадки</h3><span>{{ venues.length }}</span></div>
      <article v-for="venue in venues" :key="venue.id" class="managed-venue">
        <div><h4>{{ venue.name }}</h4><p>{{ venue.address }} · вместимость {{ venue.capacity }}</p></div>
        <div class="managed-event-actions"><button class="button button-light" type="button" @click="editVenue(venue)">Изменить</button><button class="button button-danger" type="button" @click="deleteVenue(venue)">Удалить</button></div>
      </article>
      <p v-if="!venues.length" class="organizer-hint">Пока нет созданных площадок.</p>
    </div>
    <div class="managed-events">
      <div class="managed-heading"><h3>Мои события</h3><span>{{ events.length }}</span></div>
      <article v-for="event in events" :key="event.id" class="managed-event">
        <div class="managed-event-info"><div class="managed-event-title"><h4>{{ event.title }}</h4><span class="event-status" :class="'status-' + event.status.toLowerCase()">{{ statusLabel(event.status) }}</span></div><p>{{ dateLabel(event.startsAt) }} · {{ event.venue.name }} · лимит {{ event.participantLimit }}</p></div>
        <label class="button button-light image-upload">{{ event.files?.length ? 'Заменить обложку' : 'Добавить обложку' }}<input type="file" accept="image/jpeg,image/png,image/webp" @change="uploadImage(event, $event.target as HTMLInputElement)" /></label>
        <div class="managed-event-actions"><button class="button button-light" type="button" @click="editEvent(event)">Изменить</button><button class="button button-light" type="button" :disabled="loadingRegistrations === event.id" @click="toggleRegistrations(event)">{{ loadingRegistrations === event.id ? 'Загружаем…' : expandedRegistrations[event.id] ? 'Скрыть посетителей' : 'Посетители' }}</button><button v-if="event.status === 'DRAFT'" class="button button-dark" type="button" @click="publishEvent(event)">Опубликовать</button><button class="button button-danger" type="button" @click="deleteEvent(event)">Удалить</button></div><div v-if="expandedRegistrations[event.id] && registrationSummaries[event.id]" class="registration-summary"><p class="registration-counts">Подтверждено: {{ registrationSummaries[event.id]!.confirmedCount }} / {{ registrationSummaries[event.id]!.participantLimit }} · в ожидании: {{ registrationSummaries[event.id]!.waitingCount }}</p><div v-for="registration in registrationSummaries[event.id]!.registrations" :key="registration.id" class="registration-row"><div><strong>{{ registration.fullName }}</strong><span>{{ registration.email }}</span></div><div><span>{{ registrationStatusLabel(registration.status) }}</span><small>{{ registrationDate(registration.registeredAt) }}</small></div></div><p v-if="registrationSummaries[event.id]!.total === 0" class="organizer-hint">Пока никто не записался.</p><div v-if="registrationSummaries[event.id]!.pages > 1" class="registration-pagination"><button class="button button-light" type="button" :disabled="loadingRegistrations === event.id || (registrationPages[event.id] ?? 1) <= 1" @click="loadRegistrationPage(event, (registrationPages[event.id] ?? 1) - 1)">Назад</button><span>Страница {{ registrationPages[event.id] ?? 1 }} из {{ registrationSummaries[event.id]!.pages }}</span><button class="button button-light" type="button" :disabled="loadingRegistrations === event.id || (registrationPages[event.id] ?? 1) >= registrationSummaries[event.id]!.pages" @click="loadRegistrationPage(event, (registrationPages[event.id] ?? 1) + 1)">Дальше</button></div></div>
      </article>
      <p v-if="!events.length" class="organizer-hint">Пока нет созданных событий.</p>
    </div>
  </section>
</template>

<style scoped>
.organizer-panel { margin: 0 0 46px; padding: 25px; border: 1px solid #dfe5d5; border-radius: 15px; background: #f0f3e9; }
.organizer-heading, .managed-heading, .managed-event-title { display: flex; align-items: center; justify-content: space-between; gap: 14px; }
.organizer-heading { margin-bottom: 20px; }
.organizer-heading .eyebrow { margin-bottom: 8px; }
.organizer-forms { display: grid; grid-template-columns: 1fr 1.3fr; gap: 15px; }
.organizer-form { display: grid; align-content: start; gap: 13px; padding: 19px; border: 1px solid #e1e4d9; border-radius: 11px; background: #fffefa; }
.organizer-form h3, .managed-heading h3 { margin: 0; font: 700 16px 'Segoe UI', Arial, sans-serif; }
.organizer-form textarea { width: 100%; resize: vertical; padding: 10px 12px; border: 1px solid #dedfd7; border-radius: 7px; font: inherit; font-size: 13px; }
.organizer-date-fields { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
.organizer-form-actions, .managed-event-actions { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }
.organizer-hint { margin: 0; color: #85897e; font-size: 11px; }
.managed-venues, .managed-events { margin-top: 22px; padding: 19px; border: 1px solid #e1e4d9; border-radius: 11px; background: #fffefa; }
.managed-heading { margin-bottom: 12px; }
.managed-venue { display:flex; align-items:center; justify-content:space-between; gap:15px; padding:12px 0; border-top:1px solid #eeefe9; }
.managed-venue h4 { margin:0; font-size:13px; }
.managed-venue p { margin:6px 0 0; color:#81857b; font-size:11px; }
.managed-heading span { color: #85897e; font-size: 11px; }
.registration-summary { width: 100%; padding: 12px; border-top: 1px solid #eeefe9; background: #fafbf7; }
.registration-pagination { display: flex; align-items: center; justify-content: space-between; gap: 10px; margin-top: 12px; padding-top: 10px; border-top: 1px solid #eeefe9; color: #74786e; font-size: 11px; }
.registration-counts { margin: 0 0 8px; color: #69715f; font-size: 11px; font-weight: 650; }
.registration-row { display: flex; justify-content: space-between; gap: 12px; padding: 8px 0; border-top: 1px solid #eeefe9; font-size: 11px; }
.registration-row div { display: grid; gap: 4px; }
.registration-row span, .registration-row small { color: #81857b; font-size: 10px; }
.managed-event { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 15px; padding: 14px 0; border-top: 1px solid #eeefe9; }
.managed-event-title { justify-content: flex-start; flex-wrap: wrap; }
.managed-event-title h4 { margin: 0; font-size: 13px; }
.managed-event-info p { margin: 7px 0 0; color: #81857b; font-size: 11px; }
.event-status { padding: 4px 7px; border-radius: 20px; background: #f0f1ec; color: #72776b; font-size: 9px; }
.status-published { background: #eaf3dc; color: #52762a; }
.status-cancelled { background: #faece6; color: #9a5d42; }
.button-danger { border-color: #efd0c3; background: #fff3ed; color: #9a4f35; }
.organizer-message { margin: 0 0 16px; padding: 10px 12px; border-radius: 8px; background: #e7f1da; color: #476624; font-size: 12px; }
.image-upload { position: relative; overflow: hidden; cursor: pointer; white-space: nowrap; }
.image-upload input { position: absolute; inset: 0; width: 100%; opacity: 0; cursor: pointer; }
.organizer-error { background: #fff0e9; color: #9a4f35; }
@media (max-width: 850px) { .organizer-forms { grid-template-columns: 1fr; } }
@media (max-width: 600px) { .organizer-panel { padding: 15px; } .organizer-date-fields { grid-template-columns: 1fr; } .managed-event, .managed-venue { align-items: flex-start; flex-direction: column; } .managed-event-actions { width: 100%; } }
</style>












