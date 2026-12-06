<script setup>
import { ref } from 'vue';
import AuthForm from './components/AuthForm.vue';
import Dashboard from './components/Dashboard.vue';
import { session, signOut } from './api.js';


const activeView = ref('login');
const views = [{ id: 'login', label: 'Belépés' }, { id: 'registration', label: 'Regisztráció' }];
</script>

<template>
  <div class="app-shell">
    <header class="site-header">
      <a class="brand" href="#" @click.prevent="activeView = 'login'" aria-label="Mathiász kezdőlap">
        <span class="brand-mark">m<span>.</span></span>
        <span>mathiász<span class="brand-caption">NYÍLT NAP · ÓRALÁTOGATÁS</span></span>
      </a>
      <nav v-if="!session.user" aria-label="Fő navigáció">
        <button v-for="view in views" :key="view.id" :class="{ active: activeView === view.id }" :aria-current="activeView === view.id ? 'page' : undefined" @click="activeView = view.id">{{ view.label }}</button>
      </nav><button v-else class="secondary-button" @click="signOut(); activeView = 'login'">Kijelentkezés</button>
    </header>
    <main v-if="session.user"><Dashboard /></main><main v-else class="main-layout">
      <section class="intro-panel">
        <span class="eyebrow"><span class="status-dot"></span> FEDEZD FEL A MATHIÁSZT!</span>
        <h1>Nyílt órák.<br>Új élmények.<br><span>A te jövőd.</span></h1>

        <div class="illustration" aria-hidden="true">
          <div class="orbit orbit-one"></div><div class="orbit orbit-two"></div>
          <div class="visual-card"><span class="mini-label">A TUDÁS ÚJ TÁVLATOKAT NYIT</span><div class="steps"><i></i><i></i><i></i><i></i></div><span class="visual-caption">Építsd a jövődet. <b>↗</b></span></div>
          <span class="spark">✳</span><span class="floating-tag">Együtt előre ↗</span>
        </div>
        <div class="intro-bottom"><span class="small-mark">M</span><p><strong>A közösségünk. A te lehetőséged.</strong><br>Mathiász János Technikum, Gimnázium és Kollégium</p></div>
      </section>
      <section class="content-panel" aria-label="Fiókkezelés">
        <div class="section-meta"><span>ÜDVÖZLÜNK A MATHIÁSZBAN</span><span>↗</span></div>
        <AuthForm :key="activeView" :registration="activeView === 'registration'" />
        
        
        <p v-if="activeView !== 'admin'" class="switch-prompt">{{ activeView === 'login' ? 'Még nincs fiókod?' : 'Már van fiókod?' }} <button @click="activeView = activeView === 'login' ? 'registration' : 'login'">{{ activeView === 'login' ? 'Regisztrálj most' : 'Jelentkezz be' }} <span aria-hidden="true">↗</span></button></p>
      </section>
    </main>
    <footer class="site-footer"><span>&copy; Takacs Soma | Toth Soma</span></footer>
  </div>
</template>



