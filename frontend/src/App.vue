<script setup lang="ts">
import { computed, defineAsyncComponent, nextTick, ref, watch } from 'vue'
import { t } from './i18n'
import { MARCA } from './marca'
import { carregaFitxes, carregaMapa, pagina, triant, type Vista } from './estat'
import Ruta from './vistes/Ruta.vue'
import Fitxes from './vistes/Fitxes.vue'
import Consulta from './vistes/Consulta.vue'
import Perfil from './vistes/Perfil.vue'
import Tauler from './vistes/Tauler.vue'
const Mapa = defineAsyncComponent(() => import('./Mapa.vue'))
const vistes = { ruta: Ruta, fitxes: Fitxes, consulta: Consulta, perfil: Perfil, tauler: Tauler }
const principals: Vista[] = ['ruta', 'fitxes', 'consulta', 'perfil']
const v = computed(() => pagina.value.v), panell = ref<HTMLElement>()
watch(pagina, () => { triant.value = ''; nextTick(() => panell.value?.scrollTo(0, 0)) })
carregaMapa(); carregaFitxes()
</script>
<template>
  <div class="app" :class="'v-' + v">
    <header>
      <a href="#ruta" class="marca">{{ MARCA }}</a>
      <p class="eslogan" role="img" aria-label="El sol envelleix"><span>EL SOL</span><span class="joc"><s>EMB</s><mark>ENV</mark></span><span>ELLEIX</span></p>
      <span class="etiqueta">{{ t.etiqueta }}</span>
      <a href="#tauler" class="pro" :aria-current="v === 'tauler' ? 'page' : undefined">{{ t.nav.tauler }}</a>
    </header>
    <nav :aria-label="MARCA"><a v-for="k in principals" :key="k" :href="'#' + k" :aria-current="v === k ? 'page' : undefined">{{ t.nav[k] }}</a></nav>
    <main ref="panell"><KeepAlive exclude="Tauler"><component :is="vistes[v]" /></KeepAlive><p class="prototip">{{ t.prototip }}</p></main>
    <Mapa v-show="v !== 'tauler'" />
  </div>
</template>
