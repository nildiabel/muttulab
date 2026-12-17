<script setup lang="ts">
import { ref } from 'vue'
import { t } from '../i18n'
import { fototip } from '../estat'
const consent = ref(fototip.value > 0), avis = ref(false), tria = ref(fototip.value)
const ROMANS = ['I', 'II', 'III', 'IV', 'V', 'VI']
const TONS = ['#f8dcc6', '#efc6a2', '#dba778', '#b67c4c', '#7d4e2d', '#452a1b']
function actualitza() { avis.value = !consent.value && tria.value > 0; fototip.value = consent.value ? tria.value : 0 }
function esborra() { tria.value = 0; consent.value = false; actualitza() }
</script>
<template>
  <h1>{{ t.perfil.titol }}</h1>
  <p>{{ t.perfil.intro }}</p>
  <label class="casella"><input v-model="consent" type="checkbox" @change="actualitza" />{{ t.perfil.consent }}</label>
  <fieldset><legend>{{ t.perfil.q1 }}</legend>
    <label v-for="(o, i) in t.perfil.opcions" :key="i" class="opcio"><input v-model="tria" type="radio" name="f" :value="i + 1" @change="actualitza" /><i :style="{ background: TONS[i] }" aria-hidden="true" /><span>{{ o }}</span></label>
  </fieldset>
  <p v-if="avis" class="avis" role="alert">{{ t.perfil.calConsent }}</p>
  <div v-if="tria" class="targeta" aria-live="polite"><p class="afirmacio">{{ t.perfil.resultat(ROMANS[tria - 1]) }}</p><p>{{ t.perfil.tots }}</p></div>
  <button v-if="tria" class="enllac" @click="esborra">{{ t.perfil.esborra }}</button>
</template>
