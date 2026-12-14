<script setup lang="ts">
import { onMounted, ref } from 'vue';

type HealthResponse = {
  status: string;
  service: string;
  timestamp: string;
};

const apiStatus = ref<'loading' | 'online' | 'offline'>('loading');
const apiBaseUrl = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:3000/api';

onMounted(async () => {
  try {
    const response = await fetch(`${apiBaseUrl}/health`);
    if (!response.ok) throw new Error('API is unavailable');
    const health = (await response.json()) as HealthResponse;
    apiStatus.value = health.status === 'ok' ? 'online' : 'offline';
  } catch {
    apiStatus.value = 'offline';
  }
});
</script>

<template>
  <main class="page-shell">
    <header class="topbar">
      <a class="brand" href="#top" aria-label="Афиша — на главную">
        <span class="brand-mark">А</span>
        <span>афиша<span class="brand-dot">.</span></span>
      </a>
      <nav class="navigation" aria-label="Основная навигация">
        <a href="#events">События</a>
        <a href="#about">О проекте</a>
      </nav>
      <a class="organizer-link" href="#about">Организаторам <span aria-hidden="true">↗</span></a>
    </header>

    <section id="top" class="hero">
      <div class="hero-copy">
        <p class="eyebrow"><span class="live-dot"></span> Городская афиша</p>
        <h1>Найди событие.<br /><span>Займи своё место.</span></h1>
        <p class="hero-description">
          Концерты, встречи и события рядом. Если мест не осталось — встань в лист ожидания.
        </p>
        <a class="primary-button" href="#events">Смотреть события <span aria-hidden="true">↓</span></a>
      </div>

      <div class="hero-art" aria-label="Карточка события">
        <div class="art-orbit orbit-one"></div>
        <div class="art-orbit orbit-two"></div>
        <div class="art-star">✳</div>
        <div class="ticket-card">
          <div class="ticket-topline"><span>СОБЫТИЕ · 001</span><span>18:30</span></div>
          <div class="ticket-illustration"><span>ВСТРЕЧА</span><strong>идей</strong></div>
          <div class="ticket-footer"><span>Свободные места</span><strong>12 / 40</strong></div>
        </div>
        <div class="waitlist-note"><span class="note-icon">↗</span><span>Лист ожидания<br /><strong>место найдётся</strong></span></div>
      </div>
    </section>

    <section id="events" class="events-section">
      <div class="section-heading">
        <div>
          <p class="eyebrow">Выбирай, куда пойти</p>
          <h2>Ближайшие события</h2>
        </div>
        <span class="section-count">Каталог скоро откроется</span>
      </div>
      <div class="empty-state">
        <span class="empty-icon">✳</span>
        <div>
          <h3>Готовим афишу</h3>
          <p>Здесь появятся события, фильтры и поиск по мероприятиям.</p>
        </div>
      </div>
    </section>

    <footer id="about" class="footer">
      <span>Афиша мероприятий · Курсовой проект</span>
      <span class="api-indicator" :class="`api-${apiStatus}`">
        <span class="indicator-dot"></span>
        API {{ apiStatus === 'loading' ? 'проверяется' : apiStatus === 'online' ? 'подключено' : 'не подключено' }}
      </span>
    </footer>
  </main>
</template>
