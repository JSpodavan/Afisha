<script setup lang="ts">
import { onMounted, ref } from 'vue';
import OrganizerPanel from './OrganizerPanel.vue';
import { API_BASE_URL, apiRequest } from './api';
import type { AuthResult, EventItem, EventPage, Registration, RegistrationStatus, User, UserRole, Venue } from './types';

const token = ref(localStorage.getItem('afisha_token') ?? '');
const savedUser = localStorage.getItem('afisha_user');
const user = ref<User | null>(savedUser ? JSON.parse(savedUser) as User : null);
const apiStatus = ref<'loading' | 'online' | 'offline'>('loading');
const mode = ref<'login' | 'register'>('login');
const fullName = ref('');
const email = ref('');
const password = ref('');
const events = ref<EventItem[]>([]);
const venues = ref<Venue[]>([]);
const registrations = ref<Record<string, Registration | null>>({});
const search = ref('');
const venueId = ref('');
const fromDate = ref('');
const toDate = ref('');
const catalogView = ref<'upcoming' | 'archive'>('upcoming');
const page = ref(1);
const pages = ref(0);
const total = ref(0);
const loading = ref(false);
const busy = ref(false);
const pending = ref('');
const message = ref('');
const error = ref('');

function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  return apiRequest<T>(path, init, token.value);
}

function clearMessage() { message.value = ''; error.value = ''; }
function showError(reason: unknown) { error.value = reason instanceof Error ? reason.message : 'Произошла ошибка'; message.value = ''; }

async function loadEvents(nextPage = 1) {
  clearMessage();
  if (fromDate.value && toDate.value && fromDate.value > toDate.value) {
    error.value = 'Начальная дата не может быть позже конечной';
    return;
  }
  loading.value = true;
  try {
    const query = new URLSearchParams({ page: String(nextPage), limit: '6' });
    if (search.value.trim()) query.set('search', search.value.trim());
    if (venueId.value) query.set('venueId', venueId.value);
    if (fromDate.value) query.set('from', new Date(`${fromDate.value}T00:00:00`).toISOString());
    if (toDate.value) query.set('to', new Date(`${toDate.value}T23:59:59.999`).toISOString());
    const endpoint = catalogView.value === 'archive' ? '/events/archive' : '/events';
    const result = await request<EventPage>(`${endpoint}?${query}`);
    events.value = result.items;
    page.value = result.page;
    pages.value = result.pages;
    total.value = result.total;
    if (catalogView.value === 'upcoming' && user.value?.role === 'PARTICIPANT' && token.value) {
      const entries = await Promise.all(result.items.map(async (event) => {
        try {
          return [event.id, await request<Registration>(`/events/${event.id}/registrations/me`)] as const;
        } catch (reason) {
          if (reason instanceof Error && reason.message.includes('не найдена')) return [event.id, null] as const;
          return [event.id, null] as const;
        }
      }));
      registrations.value = Object.fromEntries(entries);
    } else registrations.value = {};
  } catch (reason) { showError(reason); }
  finally { loading.value = false; }
}

async function setCatalogView(view: 'upcoming' | 'archive') {
  if (catalogView.value === view) return;
  catalogView.value = view;
  registrations.value = {};
  await loadEvents(1);
}

async function refreshCatalog() {
  try { venues.value = await request<Venue[]>('/venues'); }
  catch { venues.value = []; }
  await loadEvents(page.value);
}
async function submitAuth() {
  clearMessage(); busy.value = true;
  try {
    const endpoint = mode.value === 'login' ? '/auth/login' : '/auth/register';
    const body = mode.value === 'login'
      ? { email: email.value, password: password.value }
      : { fullName: fullName.value, email: email.value, password: password.value };
    const result = await request<AuthResult>(endpoint, { method: 'POST', body: JSON.stringify(body) });
    token.value = result.accessToken; user.value = result.user;
    localStorage.setItem('afisha_token', result.accessToken);
    localStorage.setItem('afisha_user', JSON.stringify(result.user));
    password.value = ''; message.value = mode.value === 'login' ? 'Вы вошли в аккаунт' : 'Аккаунт создан';
    await loadEvents(page.value);
  } catch (reason) { showError(reason); }
  finally { busy.value = false; }
}

function signOut() {
  token.value = ''; user.value = null; registrations.value = {};
  localStorage.removeItem('afisha_token'); localStorage.removeItem('afisha_user');
  message.value = 'Вы вышли из аккаунта'; error.value = '';
}

async function register(event: EventItem) {
  if (!user.value) { error.value = 'Войдите в аккаунт, чтобы записаться'; return; }
  if (user.value.role !== 'PARTICIPANT') { error.value = 'Запись доступна участникам'; return; }
  clearMessage(); pending.value = event.id;
  try {
    const result = await request<Registration & { message: string }>(
      `/events/${event.id}/registrations`, { method: 'POST' },
    );
    registrations.value = { ...registrations.value, [event.id]: result };
    message.value = result.message;
  } catch (reason) { showError(reason); }
  finally { pending.value = ''; }
}

async function cancel(event: EventItem) {
  clearMessage(); pending.value = event.id;
  try {
    const result = await request<{ message: string; promotedFromWaitlist: boolean }>(
      `/events/${event.id}/registrations/me`, { method: 'DELETE' },
    );
    await loadEvents(page.value);
    message.value = result.promotedFromWaitlist
      ? 'Запись отменена, место передано следующему участнику'
      : result.message;
  } catch (reason) { showError(reason); }
  finally { pending.value = ''; }
}

function dateLabel(value: string) {
  return new Intl.DateTimeFormat('ru-RU', { dateStyle: 'long', timeStyle: 'short' }).format(new Date(value));
}
function statusLabel(value: RegistrationStatus) {
  return value === 'CONFIRMED' ? 'Место подтверждено' : value === 'WAITLISTED' ? 'Вы в листе ожидания' : 'Запись отменена';
}

onMounted(async () => {
  try { const health = await request<{ status: string }>('/health'); apiStatus.value = health.status === 'ok' ? 'online' : 'offline'; }
  catch { apiStatus.value = 'offline'; }
  if (token.value) {
    try {
      const profile = await request<{ sub: string; email: string; role: UserRole }>('/auth/me');
      user.value = { id: profile.sub, email: profile.email, fullName: user.value?.fullName ?? profile.email, role: profile.role };
      localStorage.setItem('afisha_user', JSON.stringify(user.value));
    } catch { signOut(); }
  }
  try { venues.value = await request<Venue[]>('/venues'); } catch { venues.value = []; }
  await loadEvents();
});
</script>

<template>
  <main class="page-shell">
    <header class="topbar">
      <a class="brand" href="#top" aria-label="Афиша — на главную"><span class="brand-mark">А</span><span>афиша<span class="brand-dot">.</span></span></a>
      <nav class="navigation"><a href="#events">События</a><a href="#account">Аккаунт</a></nav>
      <a class="organizer-link" href="#events">Организаторам <span>↗</span></a>
    </header>

    <section id="top" class="hero">
      <div class="hero-copy">
        
        <h1>Найди событие.<br /><span>Займи своё место.</span></h1>
        <p class="hero-description">Концерты, встречи и события рядом.</p>
        <a class="primary-button" href="#events">Смотреть события <span>↓</span></a>
      </div>
      <div class="hero-art"><div class="art-orbit orbit-one"></div><div class="art-orbit orbit-two"></div><div class="art-star">✳</div>
        <div class="ticket-card"><div class="ticket-topline"><span>АФИША СОБЫТИЙ</span><span>2026</span></div><div class="ticket-illustration"><span>ВСТРЕЧА</span><strong>идей</strong></div><div class="ticket-footer"><span>Выбери событие</span><strong>и приходи</strong></div></div>
        <div class="waitlist-note"><span class="note-icon">↗</span><span>Нет мест?<br /><strong>Есть лист ожидания</strong></span></div>
      </div>
    </section>

    <section id="account" class="account-section">
      <div v-if="user" class="account-card"><div><p class="eyebrow">Ваш аккаунт</p><h2>{{ user.fullName }}</h2><p class="account-email">{{ user.email }} · {{ user.role === 'PARTICIPANT' ? 'Участник' : 'Организатор' }}</p></div><button class="button button-light" type="button" @click="signOut">Выйти</button></div>
      <form v-else class="auth-card" @submit.prevent="submitAuth">
        <div class="auth-heading"><div><p class="eyebrow">{{ mode === 'login' ? 'С возвращением' : 'Новый аккаунт' }}</p><h2>{{ mode === 'login' ? 'Войти в аккаунт' : 'Создать аккаунт' }}</h2></div>
          <div class="auth-tabs"><button type="button" :class="{ active: mode === 'login' }" @click="mode = 'login'; clearMessage()">Вход</button><button type="button" :class="{ active: mode === 'register' }" @click="mode = 'register'; clearMessage()">Регистрация</button></div></div>
        <label v-if="mode === 'register'" class="form-field"><span>Имя и фамилия</span><input v-model.trim="fullName" autocomplete="name" minlength="2" maxlength="150" required /></label>
        <div class="auth-fields"><label class="form-field"><span>Email</span><input v-model.trim="email" type="email" autocomplete="email" maxlength="254" required /></label><label class="form-field"><span>Пароль</span><input v-model="password" type="password" :autocomplete="mode === 'login' ? 'current-password' : 'new-password'" minlength="8" maxlength="72" required /></label><button class="button button-dark auth-submit" type="submit" :disabled="busy">{{ busy ? 'Подождите…' : mode === 'login' ? 'Войти' : 'Зарегистрироваться' }}</button></div>
      </form>
    </section>

    <div v-if="message || error" class="message-banner" :class="{ 'message-error': error }" role="status">{{ error || message }}</div>

    <section id="events" class="events-section">
      <div class="section-heading"><div><p class="eyebrow">Выбирай, куда пойти</p><h2>{{ catalogView === 'upcoming' ? 'Ближайшие события' : 'Архив событий' }}</h2></div><div class="section-tools"><span class="section-count">{{ total }} событий</span><button class="button button-light" type="button" :disabled="loading" @click="loadEvents(page)">Обновить</button><button class="button button-light" type="button" :disabled="loading" @click="setCatalogView(catalogView === 'upcoming' ? 'archive' : 'upcoming')">{{ catalogView === 'upcoming' ? 'Архив событий' : 'Ближайшие события' }}</button></div></div>
      <form class="filters" @submit.prevent="loadEvents(1)">
        <label class="form-field search-field"><span>Поиск</span><input v-model="search" placeholder="Название или описание" maxlength="100" /></label>
        <label class="form-field"><span>Площадка</span><select v-model="venueId"><option value="">Все площадки</option><option v-for="venue in venues" :key="venue.id" :value="venue.id">{{ venue.name }}</option></select></label>
        <label class="form-field"><span>С даты</span><input v-model="fromDate" type="date" /></label>
        <label class="form-field"><span>По дату</span><input v-model="toDate" type="date" /></label>
        <button class="button button-dark filter-submit" type="submit" :disabled="loading">Найти</button>
      </form>
      <div v-if="loading" class="empty-state"><span class="empty-icon">…</span><p>Загружаем события</p></div>
      <div v-else-if="events.length" class="event-grid">
        <article v-for="event in events" :key="event.id" class="event-card">
          <img v-if="event.files?.length" class="event-cover" :src="`${API_BASE_URL}/events/files/${encodeURIComponent(event.files[0]!.storageKey)}`" :alt="`Обложка события «${event.title}»`" />
          <div class="event-card-top"><span class="event-tag">{{ catalogView === 'archive' ? 'АРХИВ' : 'СОБЫТИЕ' }}</span><span class="event-place-count">Лимит {{ event.participantLimit }} мест</span></div>
          <h3>{{ event.title }}</h3><p class="event-description">{{ event.description }}</p>
          <div class="event-details"><span><strong>Когда</strong>{{ dateLabel(event.startsAt) }}</span><span><strong>Где</strong>{{ event.venue.name }}, {{ event.venue.address }}</span></div>
          <div v-if="catalogView === 'upcoming' && user?.role === 'PARTICIPANT'" class="event-actions">
            <span v-if="registrations[event.id] && registrations[event.id]?.status !== 'CANCELLED'" class="registration-badge">{{ statusLabel(registrations[event.id]!.status) }}</span>
            <span v-else-if="registrations[event.id]?.status === 'CANCELLED'" class="registration-cancelled">Запись отменена</span>
            <button v-if="!registrations[event.id] || registrations[event.id]?.status === 'CANCELLED'" class="button button-dark" type="button" :disabled="pending === event.id" @click="register(event)">{{ pending === event.id ? 'Подождите…' : 'Записаться' }}</button>
            <button v-else class="button button-light" type="button" :disabled="pending === event.id" @click="cancel(event)">Отменить запись</button>
          </div>
          <p v-else-if="catalogView === 'archive'" class="event-login-hint">Мероприятие завершилось</p>
          <p v-else-if="!user" class="event-login-hint">Войдите, чтобы записаться</p>
        </article>
      </div>
      <div v-else class="empty-state"><span class="empty-icon">✳</span><div><h3>{{ catalogView === 'archive' ? 'В архиве пока нет событий' : 'Событий пока нет' }}</h3><p>Измените фильтры или загляните позже.</p></div></div>
      <div v-if="pages > 1" class="pagination"><button class="button button-light" :disabled="page <= 1 || loading" @click="loadEvents(page - 1)">Назад</button><span>Страница {{ page }} из {{ pages }}</span><button class="button button-light" :disabled="page >= pages || loading" @click="loadEvents(page + 1)">Дальше</button></div>
    </section>

    <OrganizerPanel v-if="user?.role === 'ORGANIZER'" :token="token" @events-changed="refreshCatalog" />

    <footer id="about" class="footer"><span>Афиша мероприятий</span></footer>
  </main>
</template>
