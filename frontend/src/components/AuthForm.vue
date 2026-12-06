<script setup>
  import { ref } from 'vue';
  import { api, signIn } from '../api';

  const props = defineProps({ registration: Boolean });
  const name = ref(''), email = ref(''), password = ref(''), again = ref('');
  const visible = ref(false), busy = ref(false), error = ref('');

  async function submit() {
    error.value = '';
    if (props.registration && password.value !== again.value) { error.value = 'Nem egyezik a két jelszó.'; return; }
    busy.value = true;
    try { signIn(await api(props.registration ? '/auth/register' : '/auth/login', { method: 'POST', body: JSON.stringify({ name: name.value, email: email.value, password: password.value }) })); }
    catch (e) { error.value = e.message; }
    finally { busy.value = false; }
  }

</script>

<template>
  <div>
    <h2 class="form-heading">{{ registration ? 'Találkozzunk a nyílt napon!' : 'Jó újra itt látni.' }}</h2>
    <p class="form-description">{{ registration ? 'Hozz létre látogatói fiókot, és foglald le a helyed a nyílt órákon.' : 'Jelentkezz be az órák böngészéséhez és a saját menetrendedhez.' }}</p>
    <form class="account-form" @submit.prevent="submit">
      <div v-if="registration" class="field"><label for="name">Teljes név</label><input id="name" v-model.trim="name" autocomplete="name" maxlength="255" required></div>
      <div class="field"><label for="email">E-mail cím</label><input id="email" v-model.trim="email" type="email" autocomplete="email" maxlength="255" required></div>
      <div class="field"><label for="password">Jelszó</label><input id="password" v-model="password" :type="visible ? 'text' : 'password'" :autocomplete="registration ? 'new-password' : 'current-password'" :minlength="registration ? 8 : undefined" required></div>
      <p v-if="registration" class="help-text">Legalább 8 karakter, legfeljebb 72 bájt.</p>
      <div v-if="registration" class="field"><label for="again">Jelszó megerősítése</label><input id="again" v-model="again" :type="visible ? 'text' : 'password'" autocomplete="new-password" required></div>
      <label class="checkbox-label"><input type="checkbox" v-model="visible">Jelszó megjelenítése</label>
      <p v-if="error" class="error" role="alert">{{ error }}</p>
      <button class="primary-button" :disabled="busy">{{ busy ? 'Folyamatban…' : registration ? 'Látogatói fiók létrehozása' : 'Bejelentkezés' }} <span>→</span></button>
    </form>
  </div>
</template>
