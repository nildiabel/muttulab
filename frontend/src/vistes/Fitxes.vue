<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'
import { t } from '../i18n'
import { fitxes, pagina, ves } from '../estat'
const q = ref(''), cap = ref<HTMLElement>()
const net = (s: string) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
const llista = computed(() => fitxes.value.filter((f) => net(q.value).split(/\s+/).every((p) => net(f.afirmacio + ' ' + f.explicacio).includes(p))))
const f = computed(() => fitxes.value.find((x) => x.id === pagina.value.id))
watch(() => pagina.value.id, () => nextTick(() => cap.value?.focus()))
</script>

<template>
  <article v-if="f">
    <button class="enllac" @click="ves('fitxes')">← {{ t.fitxes.torna }}</button>
    <h1 ref="cap" tabindex="-1">«{{ f.afirmacio }}»</h1>
    <template v-if="f.estat === 'publicada' && f.veredicte">
      <p class="segell gran" :class="f.veredicte">{{ t.fitxes.veredictes[f.veredicte] }}</p>
      <p class="avis">{{ t.fitxes.prova }}</p>
      <p>{{ f.explicacio }}</p>
      <h2>{{ t.fitxes.fonts }}</h2>
      <ul><li v-for="x in f.fonts" :key="x.url"><a :href="x.url" target="_blank" rel="noopener noreferrer">{{ x.titol }}</a></li></ul>
      <dl><dt>{{ t.fitxes.revisor }}</dt><dd>{{ f.revisor }}</dd><dt>{{ t.fitxes.conflictes }}</dt><dd>{{ f.conflictes }}</dd><dt>{{ t.fitxes.vincles }}</dt><dd>{{ f.vincles }}</dd><dt>{{ t.fitxes.data }}</dt><dd>{{ f.data }}</dd></dl>
    </template>
    <template v-else>
      <p class="segell gran pendent">{{ t.fitxes.pendent }}</p>
      <p>{{ t.fitxes.pendentText }}</p>
    </template>
    <div class="accio"><h2>{{ t.fitxes.fesHo }}</h2><button class="boto" @click="ves(f.accio === 'consulta' ? 'consulta' : 'ruta')">{{ t.fitxes.accions[f.accio] }}</button></div>
    <p class="nota">{{ t.fitxes.metge }}</p>
  </article>
  <template v-else>
    <h1 ref="cap" tabindex="-1">{{ t.fitxes.titol }}</h1>
    <p>{{ t.fitxes.intro }}</p>
    <label for="cerca">{{ t.fitxes.cerca }}</label>
    <input id="cerca" v-model="q" type="search" />
    <ul class="llista">
      <li v-for="x in llista" :key="x.id"><a :href="`#fitxes/${x.id}`"><span class="afirmacio">«{{ x.afirmacio }}»</span>
        <span class="segell" :class="x.estat === 'publicada' ? x.veredicte : 'pendent'">{{ x.estat === 'publicada' && x.veredicte ? t.fitxes.veredictes[x.veredicte] : t.fitxes.pendent }}</span></a></li>
    </ul>
    <p v-if="!llista.length">{{ t.fitxes.cap }}</p>
    <button class="boto secundari" @click="ves('consulta')">{{ t.fitxes.pregunta }}</button>
  </template>
</template>
