<script setup>
import { ref, computed, onMounted } from 'vue';
import { api, session } from '../api';
const tab = ref('lessons'), lessons = ref([]), schedule = ref([]), rooms = ref([]);
const loading = ref(false), busy = ref(false), error = ref(''), message = ref('');
const search = ref(''), deleting = ref(null);
const admin = computed(() => session.user?.role?.toLowerCase() === 'admin');
const emptyForm = () => ({ subject: '', teacher: '', classroomId: '', start: '', end: '', capacity: 30 });
const form = ref(emptyForm());
const visibleLessons = computed(() => (tab.value === 'schedule' ? schedule.value : lessons.value).filter(l => `${l.subject} ${l.teacher} ${l.classroom}`.toLocaleLowerCase('hu').includes(search.value.toLocaleLowerCase('hu'))));
const joined = id => schedule.value.some(l => l.lessonId === id);
const started = lesson => new Date(lesson.start) <= new Date();
const date = value => new Intl.DateTimeFormat('hu-HU', { month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit' }).format(new Date(value));
async function load() {
  loading.value = true; error.value = '';
  try {
    const result = await Promise.all([api('/auth/openClasses'), api('/auth/my-schedule'), admin.value ? api('/admin/classrooms') : Promise.resolve([])]);
    [lessons.value, schedule.value, rooms.value] = result;
  } catch (e) { error.value = e.message; }
  finally { loading.value = false; }
}
async function act(path, method, body) {
  busy.value = true; error.value = ''; message.value = '';
  try { const result = await api(path, { method, ...(body ? { body: JSON.stringify(body) } : {}) }); message.value = result.message; deleting.value = null; await load(); return true; }
  catch (e) { error.value = e.message; return false; }
  finally { busy.value = false; }
}
async function create() {
  if (await act('/admin/lessons', 'POST', { ...form.value, start: new Date(form.value.start).toISOString(), end: new Date(form.value.end).toISOString() })) { form.value = emptyForm(); tab.value = 'lessons'; }
}
onMounted(load);
</script>
<template>
  <section class="dashboard p-5 md:p-10">
    <div class="flex flex-wrap items-start justify-between gap-4 mb-8"><div><span class="eyebrow">MATHIÁSZ · NYÍLT NAP</span><h1 class="!text-4xl !tracking-tight !my-4">{{ admin ? 'Nyílt nap kezelése' : 'Fedezd fel a nyílt órákat!' }}</h1><p class="text-purple-200">Üdv, {{ session.user.name }}! {{ admin ? 'Hirdess meg órákat és kezeld a teremfoglalásokat.' : 'Válassz órát, foglalj helyet, és állítsd össze a menetrended.' }}</p></div><button class="secondary-button" @click="load" :disabled="loading || busy">Frissítés</button></div>
    <nav class="mb-6 flex flex-wrap" aria-label="Órák nézetei"><button :class="{ active: tab === 'lessons' }" @click="tab = 'lessons'">Nyílt órák</button><button :class="{ active: tab === 'schedule' }" @click="tab = 'schedule'">Órarendem ({{ schedule.length }})</button><button v-if="admin" :class="{ active: tab === 'create' }" @click="tab = 'create'">+ Új óra</button></nav>
    <p v-if="error" class="error mb-5" role="alert">{{ error }}</p><p v-if="message" class="success mb-5" role="status">{{ message }}</p>
    <p v-if="loading" role="status" class="py-8 text-purple-200">Órák betöltése…</p>
    <form v-else-if="tab === 'create'" class="account-form max-w-2xl" @submit.prevent="create">
      <div class="field"><label for="subject">Tantárgy</label><input id="subject" v-model.trim="form.subject" maxlength="50" required></div>
      <div class="field"><label for="teacher">Tanár neve</label><input id="teacher" v-model.trim="form.teacher" maxlength="255" required></div>
      <div class="field"><label for="room">Terem</label><select id="room" v-model="form.classroomId" required><option disabled value="">Válassz termet</option><option v-for="room in rooms" :key="room.id" :value="room.id">{{ room.name }} · {{ room.capacity }} férőhely</option></select></div>
      <div class="grid gap-4 sm:grid-cols-2"><div class="field"><label for="start">Kezdés</label><input id="start" v-model="form.start" type="datetime-local" required></div><div class="field"><label for="end">Befejezés</label><input id="end" v-model="form.end" type="datetime-local" :min="form.start" required></div></div>
      <div class="field"><label for="capacity">Maximális látogatószám</label><input id="capacity" v-model.number="form.capacity" type="number" min="1" :max="rooms.find(r => r.id === form.classroomId)?.capacity || 65535" required></div>
      <p v-if="!rooms.length" class="error">Nincs elérhető terem. Az adatbázis kezdeti feltöltése szükséges.</p><button class="primary-button" :disabled="busy || !rooms.length">{{ busy ? 'Mentés…' : 'Óra meghirdetése' }}</button>
    </form>
    <template v-else>
      <div class="field mb-6 max-w-lg"><label for="search">Keresés tantárgy, tanár vagy terem szerint</label><input id="search" v-model="search" type="search" placeholder="Pl. matematika vagy A1"></div>
      <div class="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
        <article v-for="lesson in visibleLessons" :key="lesson.lessonId" class="lesson-card flex flex-col gap-4 p-6">
          <div class="flex items-start justify-between gap-3"><h2 class="text-xl font-semibold text-white">{{ lesson.subject }}</h2><span class="lesson-badge">{{ lesson.classroom }}</span></div>
          <p class="text-purple-200">{{ lesson.teacher }}</p><p class="text-sm text-purple-100">{{ date(lesson.start) }}<br>– {{ date(lesson.end) }}</p>
          <p v-if="tab !== 'schedule'" class="text-sm text-purple-200">{{ lesson.freeSpots }} / {{ lesson.capacity }} szabad hely</p>
          <button v-if="tab === 'schedule'" class="secondary-button mt-auto" :disabled="busy || started(lesson)" @click="act('/auth/lessons/join/' + lesson.lessonId, 'DELETE')">{{ started(lesson) ? 'Az óra már elkezdődött' : 'Jelentkezés visszamondása' }}</button>
          <button v-else class="primary-button mt-auto" :disabled="busy || joined(lesson.lessonId) || lesson.freeSpots <= 0 || started(lesson)" @click="act('/auth/lessons/join/' + lesson.lessonId, 'POST')">{{ joined(lesson.lessonId) ? 'Már jelentkeztél' : started(lesson) ? 'Az óra már elkezdődött' : lesson.freeSpots <= 0 ? 'Betelt' : 'Jelentkezem →' }}</button>
          <template v-if="admin"><button v-if="deleting !== lesson.lessonId" class="text-sm text-rose-300 underline" @click="deleting = lesson.lessonId">Óra törlése</button><div v-else class="error"><p>Az órával minden jelentkezés is törlődik. Biztosan törlöd?</p><button :disabled="busy" @click="act('/admin/lessons/' + lesson.lessonId, 'DELETE')">Igen, törlöm</button><button class="ml-4" :disabled="busy" @click="deleting = null">Mégsem</button></div></template>
        </article>
      </div>
      <p v-if="!visibleLessons.length" class="py-12 text-center text-purple-200">{{ search ? 'Nincs találat a keresésre.' : tab === 'schedule' ? 'Még nem jelentkeztél órára. Válassz a nyílt órák közül!' : 'Jelenleg nincs meghirdetett óra.' }}</p>
    </template>
  </section>
</template>
