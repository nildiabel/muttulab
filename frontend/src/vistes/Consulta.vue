<script setup lang="ts">
import { computed, reactive, ref } from 'vue'
import type { Fitxa } from '../tipus.ts'
import { t } from '../i18n'
import { crida, ves } from '../estat'
const pas = ref<'formulari' | 'semblants' | 'enviada'>('formulari')
const c = reactive({ enllac: '', frase: '', consent: false })
const errors = reactive({ enllac: '', frase: '', consent: '', general: '' })
const semblants = ref<Fitxa[]>([]), codi = ref(''), copiat = ref(false), ocupat = ref(false)
const seguiment = reactive({ codi: '', error: '', r: null as null | { frase: string; resposta: string } })
const simptoma = computed(() => /\b(taca|taques|piga|pigues|lunar|ferida|sagna|butllof|picor|em pica|fa mal|dolor|mancha|herida|sangra|duele)/i.test(c.frase))

function valida() {
  let ok = false
  try { ok = /^https?:$/.test(new URL(c.enllac.trim()).protocol) } catch { /* no és un enllaç */ }
  errors.enllac = ok ? '' : t.consulta.enllacError
  errors.frase = c.frase.trim().length >= 8 ? '' : t.consulta.fraseError
  errors.consent = c.consent ? '' : t.consulta.consentError
  return !errors.enllac && !errors.frase && !errors.consent
}
async function fes(f: () => Promise<void>) {
  ocupat.value = true; errors.general = ''
  try { await f() } catch { errors.general = t.error } finally { ocupat.value = false }
}
const continua = () => valida() && fes(async () => {
  semblants.value = await crida<Fitxa[]>('/semblants', { frase: c.frase })
  if (semblants.value.length) pas.value = 'semblants'; else await envia()
})
async function envia(fitxaId?: string) {
  codi.value = (await crida<{ codi: string }>('/consultes', { enllac: c.enllac, frase: c.frase, fitxaId })).codi
  pas.value = 'enviada'; copiat.value = false
}
// Si la fitxa ja està publicada, respon el dubte. Si és un esborrany, la consulta va igualment a la cua.
const encaixa = (f: Fitxa) => (f.estat === 'publicada' ? ves('fitxes', f.id) : fes(() => envia(f.id)))
function reinicia() { Object.assign(c, { enllac: '', frase: '', consent: false }); pas.value = 'formulari' }
async function copia() { try { await navigator.clipboard.writeText(codi.value); copiat.value = true } catch { /* el codi es pot seleccionar a mà */ } }
async function mira() {
  seguiment.error = ''; seguiment.r = null
  try { seguiment.r = await crida('/seguiment', { codi: seguiment.codi.trim() }) } catch (e) { seguiment.error = (e as Error).message === 'codi' ? t.consulta.codiError : t.error }
}
</script>

<template>
  <form v-if="pas === 'formulari'" novalidate @submit.prevent="continua">
    <h1>{{ t.consulta.titol }}</h1>
    <p>{{ t.consulta.intro }}</p>
    <label for="enllac">{{ t.consulta.enllac }}</label>
    <input id="enllac" v-model="c.enllac" type="url" inputmode="url" placeholder="https://" :aria-invalid="!!errors.enllac" aria-describedby="enllac-a" />
    <p id="enllac-a" :class="errors.enllac ? 'error' : 'nota'">{{ errors.enllac || t.consulta.enllacAjuda }}</p>
    <label for="frase">{{ t.consulta.frase }}</label>
    <textarea id="frase" v-model="c.frase" rows="4" maxlength="500" :placeholder="t.consulta.fraseExemple" :aria-invalid="!!errors.frase" aria-describedby="frase-a" />
    <p id="frase-a" :class="errors.frase ? 'error' : 'nota'">{{ errors.frase || t.consulta.fraseAjuda }}</p>
    <p v-if="simptoma" class="avis" role="alert">{{ t.consulta.simptoma }}</p>
    <label class="casella"><input v-model="c.consent" type="checkbox" :aria-invalid="!!errors.consent" />{{ t.consulta.consent }}</label>
    <p v-if="errors.consent" class="error">{{ errors.consent }}</p>
    <button class="boto" :disabled="ocupat">{{ t.consulta.continua }}</button>
  </form>

  <section v-else-if="pas === 'semblants'">
    <h1>{{ t.consulta.semblants }}</h1>
    <p>{{ t.consulta.semblantsText }}</p>
    <div v-for="f in semblants" :key="f.id" class="targeta">
      <p class="afirmacio">«{{ f.afirmacio }}»</p>
      <p class="segell" :class="f.estat === 'publicada' ? f.veredicte : 'pendent'">{{ f.estat === 'publicada' && f.veredicte ? t.fitxes.veredictes[f.veredicte] : t.fitxes.pendent }}</p>
      <button class="boto" :disabled="ocupat" @click="encaixa(f)">{{ t.consulta.si }}</button>
    </div>
    <div class="fila"><button class="boto secundari" :disabled="ocupat" @click="fes(() => envia())">{{ t.consulta.cap }}</button><button class="enllac" @click="pas = 'formulari'">{{ t.consulta.enrere }}</button></div>
  </section>

  <section v-else aria-live="polite">
    <h1>{{ t.consulta.enviada }}</h1>
    <div class="codi"><span>{{ t.consulta.codi }}</span><strong>{{ codi }}</strong><button class="boto petit" @click="copia">{{ copiat ? t.consulta.copiat : t.consulta.copia }}</button></div>
    <p>{{ t.consulta.codiText }}</p>
    <button class="enllac" @click="reinicia">{{ t.consulta.altra }}</button>
  </section>
  <p v-if="errors.general" class="error" role="alert">{{ errors.general }}</p>

  <form class="bloc" @submit.prevent="mira">
    <h2><label for="seg">{{ t.consulta.seguiment }}</label></h2>
    <div class="junts"><input id="seg" v-model="seguiment.codi" autocomplete="off" placeholder="ABCD-2345" /><button class="boto secundari" :disabled="!seguiment.codi.trim()">{{ t.consulta.seguimentBoto }}</button></div>
    <p v-if="seguiment.error" class="error" role="alert">{{ seguiment.error }}</p>
    <div v-if="seguiment.r" class="targeta" aria-live="polite">
      <p class="afirmacio">«{{ seguiment.r.frase }}»</p>
      <template v-if="seguiment.r.resposta"><p><b>{{ t.consulta.respon }}</b> <span class="etiqueta">{{ t.consulta.prova }}</span></p><p class="multilinia">{{ seguiment.r.resposta }}</p><p class="nota">{{ t.fitxes.metge }}</p></template>
      <p v-else>{{ t.consulta.pendent }}</p>
    </div>
  </form>
</template>
