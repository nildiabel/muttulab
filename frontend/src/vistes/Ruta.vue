<script setup lang="ts">
import { computed, ref } from 'vue'
import { t } from '../i18n'
import { diaBcn, horaBcn } from '../lib/sol.ts'
import type { Ruta } from '../lib/rutes.ts'
import { ara, errorDades, esNit, fitxaDeRuta, fitxaTancada, horaSimulada, LLOCS, posaLloc, rutes, triada, triant, uv, ves, viatge, xarxa } from '../estat'

const avis = ref('')
const nivell = computed(() => (uv.value < 3 ? 0 : uv.value < 6 ? 1 : uv.value < 8 ? 2 : uv.value < 11 ? 3 : 4))
const opcions = computed(() => {
  const r = rutes.value
  if (!r) return []
  return r.iguals ? [{ id: 'curta' as const, r: r.curta }] : [{ id: 'fresca' as const, r: r.fresca }, { id: 'curta' as const, r: r.curta }]
})
const estalvi = computed(() => { const r = rutes.value; return r && r.curta.metresSol ? Math.round((1 - r.fresca.metresSol / r.curta.metresSol) * 100) : 0 })
const extra = computed(() => { const r = rutes.value; return r ? Math.round(r.fresca.minuts) - Math.round(r.curta.minuts) : 0 })
const pct = (r: Ruta) => Math.round(r.ombra * 100)
function intercanvia() {
  const { origen, puntOrigen, desti, puntDesti } = viatge
  posaLloc('origen', desti, puntDesti); posaLloc('desti', origen, puntOrigen)
}
function ubicacio() {
  avis.value = ''
  if (!navigator.geolocation) { avis.value = t.ruta.senseUbicacio; return }
  navigator.geolocation.getCurrentPosition(({ coords: c }) => {
    if (xarxa.value && xarxa.value.mesProper(c.longitude, c.latitude).metres < 150) posaLloc('origen', 'mapa', [c.longitude, c.latitude])
    else avis.value = t.ruta.foraZona
  }, () => { avis.value = t.ruta.senseUbicacio }, { timeout: 10000 })
}
</script>

<template>
  <h1>{{ t.ruta.titol }}</h1>
  <div class="punts">
    <div v-for="q in (['origen', 'desti'] as const)" :key="q" class="punt">
      <span class="pin" :class="q === 'origen' ? 'pin-a' : 'pin-b'" aria-hidden="true">{{ q === 'origen' ? 'A' : 'B' }}</span>
      <label :for="q">{{ t.ruta[q] }}</label>
      <select :id="q" :value="viatge[q]" @change="posaLloc(q, ($event.target as HTMLSelectElement).value)">
        <option v-if="viatge[q] === 'mapa'" value="mapa" disabled>{{ t.ruta.triat }}</option>
        <option v-for="l in LLOCS" :key="l.id" :value="l.id">{{ l.nom }}</option>
      </select>
      <button class="icona" :aria-label="q === 'origen' ? t.ruta.mapaOrigen : t.ruta.mapaDesti" :title="q === 'origen' ? t.ruta.mapaOrigen : t.ruta.mapaDesti" :aria-pressed="triant === q" @click="triant = triant === q ? '' : q">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2v5M12 17v5M2 12h5M17 12h5" /><circle cx="12" cy="12" r="5" /></svg>
      </button>
    </div>
  </div>
  <div class="fila">
    <button class="enllac" @click="ubicacio">{{ t.ruta.ubicacio }}</button>
    <button class="enllac" @click="intercanvia">{{ t.ruta.intercanvia }}</button>
  </div>
  <p class="nota">{{ t.ruta.ubicacioNota }}</p>
  <p v-if="avis" class="avis" role="alert">{{ avis }}</p>

  <section class="bloc">
    <div class="ara">
      <div><h2>{{ t.ruta.ara }}</h2><time class="hora" :datetime="ara.toISOString()">{{ horaBcn(ara) }}<small>{{ diaBcn(ara) }}</small></time></div>
      <div><label for="cel">{{ t.ruta.cel }}</label>
        <select id="cel" v-model="viatge.ennuvolat"><option :value="false">{{ t.ruta.clar }}</option><option :value="true">{{ t.ruta.ennuvolat }}</option></select></div>
    </div>
    <p v-if="horaSimulada" class="avis">{{ t.ruta.horaSimulada }}</p>
  </section>

  <section class="bloc">
    <div class="fila"><h2><label for="desvio">{{ t.ruta.desvio }}</label></h2><output for="desvio">{{ viatge.desvio ? t.ruta.desvioFins(viatge.desvio) : t.ruta.desvioRes }}</output></div>
    <input id="desvio" v-model.number="viatge.desvio" type="range" min="0" max="12" step="1" />
    <p v-if="errorDades" class="avis" role="alert">{{ t.error }}</p>
    <p v-else-if="xarxa && !rutes" class="avis">{{ t.ruta.mateix }}</p>
    <p v-else-if="rutes?.iguals" class="avis">{{ esNit ? t.ruta.nit : t.ruta.iguals }}</p>
    <div class="rutes">
      <button v-for="o in opcions" :key="o.id" class="ruta" :class="o.id" :aria-pressed="opcions.length === 1 || triada === o.id" @click="triada = o.id">
        <span class="ruta-nom"><i class="traç" />{{ t.ruta[o.id] }}</span>
        <span class="ruta-xifres"><b>{{ Math.round(o.r.minuts) }}</b> {{ t.ruta.min }}<span class="sep" /><b>{{ (o.r.metres / 1000).toFixed(1).replace('.', ',') }}</b> km<span class="sep" /><b>{{ pct(o.r) }}%</b> {{ t.ruta.ombra }}</span>
        <span class="perfil" role="img" :aria-label="t.ruta.perfilAria(pct(o.r))"><i v-for="(p, i) in o.r.perfil" :key="i" :class="p.sol ? 'sol' : 'ombra'" :style="{ flexGrow: p.metres }" /></span>
        <span class="perfil-peu"><span>{{ t.ruta.surt }}</span><span>{{ Math.round(o.r.metresSol) }} {{ t.ruta.alSol }}</span><span>{{ t.ruta.arriba }}</span></span>
        <span v-if="o.id === 'fresca'" class="ruta-extra">{{ t.ruta.mes(extra) }}. {{ t.ruta.menysSol(estalvi) }}.</span>
        <span v-if="o.r.carrers.length" class="ruta-carrers">{{ t.ruta.perCarrers }}: {{ o.r.carrers.join(', ') }}</span>
      </button>
    </div>
    <p class="nota">{{ t.ruta.nota }}</p>
  </section>

  <section class="bloc">
    <div class="uv" :class="{ calProteccio: uv >= 3 }" aria-live="polite">
      <p class="uv-cap"><strong class="uv-num">{{ uv }}</strong><span>{{ t.uv.titol }}<br /><b>{{ t.uv.nivells[nivell] }}</b></span><span class="etiqueta">{{ t.uv.simulat }}</span></p>
      <template v-if="uv >= 3">
        <ul class="mesures"><li v-for="(m, k) in t.uv.mesures" :key="k">{{ m }}</li></ul>
        <p>{{ t.uv.protegeix }}</p>
      </template>
      <p v-else>{{ t.uv.baix }}</p>
      <a :href="t.uv.enllac" target="_blank" rel="noopener">{{ t.uv.font }}</a>
    </div>
  </section>

  <aside v-if="rutes && fitxaDeRuta && !fitxaTancada" class="targeta">
    <button class="icona tanca" :aria-label="t.tanca" @click="fitxaTancada = true"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5l14 14M19 5L5 19" /></svg></button>
    <h2>{{ t.fitxes.relacionada }}</h2>
    <p class="afirmacio">«{{ fitxaDeRuta.afirmacio }}»</p>
    <p class="segell" :class="fitxaDeRuta.veredicte ?? 'pendent'">{{ fitxaDeRuta.estat === 'publicada' && fitxaDeRuta.veredicte ? t.fitxes.veredictes[fitxaDeRuta.veredicte] : t.fitxes.pendent }}</p>
    <button class="boto" @click="ves('fitxes', fitxaDeRuta.id)">{{ t.fitxes.llegeix }}</button>
  </aside>
</template>
