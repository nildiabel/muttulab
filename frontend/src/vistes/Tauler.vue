<script setup lang="ts">
import { computed, reactive, ref } from 'vue'
import type { Fitxa } from '../tipus.ts'
import { t } from '../i18n'
import { carregaFitxes, crida, testimoni, type Tauler } from '../estat'
const codi = ref(''), error = ref(''), missatge = ref(''), dades = ref<Tauler>()
const respostes = reactive<Record<string, string>>({})
const ed = ref<Fitxa>()
const pendents = computed(() => dades.value?.grups.filter((g) => !g.resposta).length ?? 0)
const perId = (id: string | null) => dades.value?.fitxes.find((f) => f.id === id)

async function fa(cami: string, cos?: unknown) {
  error.value = ''; missatge.value = ''
  try { dades.value = await crida<Tauler>('/tauler' + cami, cos); await carregaFitxes(); return true }
  catch (e) {
    const m = (e as Error).message
    if (m === 'sessio') testimoni.value = ''
    error.value = m.startsWith('falta:') ? t.tauler.falta + m.slice(6).split(',').map((k) => t.tauler.camps[k]).join(', ') + '.' : t.error
    return false
  }
}
async function entra() {
  error.value = ''
  try { testimoni.value = (await crida<{ testimoni: string }>('/sessio', { codi: codi.value.trim() })).testimoni; codi.value = ''; await fa('') }
  catch (e) { error.value = (e as Error).message === 'codi' ? t.tauler.codiError : t.error }
}
function edita(f?: Fitxa) {
  if (!f) return
  ed.value = JSON.parse(JSON.stringify(f)); if (!ed.value!.fonts.length) ed.value!.fonts.push({ titol: '', url: '' })
  error.value = missatge.value = ''
}
async function crea(id: string) { if (await fa('/esborrany', { id })) edita(perId(dades.value!.grups.find((g) => g.id === id)!.fitxaId)) }
async function desa(estat: Fitxa['estat']) {
  if (await fa('/fitxa', { ...ed.value, estat })) { missatge.value = estat === 'publicada' ? t.tauler.publicada : t.tauler.desada; ed.value = undefined }
}
if (testimoni.value) fa('')
</script>
<template>
  <form v-if="!testimoni" class="entrada" @submit.prevent="entra">
    <h1>{{ t.tauler.titol }}</h1>
    <label for="codi">{{ t.tauler.codi }}</label><input id="codi" v-model="codi" type="password" autocomplete="off" />
    <p class="nota">{{ t.tauler.codiAjuda }}</p><p v-if="error" class="error" role="alert">{{ error }}</p>
    <button class="boto" :disabled="!codi">{{ t.tauler.entra }}</button>
  </form>
  <template v-else-if="dades">
    <div class="fila"><h1>{{ t.tauler.titol }}</h1><button class="enllac" @click="testimoni = ''">{{ t.tauler.surt }}</button></div>
    <p v-if="missatge" class="avis" role="status">{{ missatge }}</p>
    <p v-if="error && !ed" class="error" role="alert">{{ error }}</p>
    <div class="columnes">
      <section>
        <div class="fila"><h2>{{ t.tauler.cua }}</h2><span>{{ t.tauler.pendents(pendents) }}</span></div>
        <p v-if="!dades.grups.length">{{ t.tauler.buida }}</p>
        <article v-for="g in dades.grups" :key="g.id" class="targeta">
          <p class="etiquetes"><span v-if="g.consultes.every((c) => c.simulada)" class="etiqueta">{{ t.tauler.simulada }}</span><span v-if="g.consultes.length > 1" class="etiqueta">{{ t.tauler.vegades(g.consultes.length) }}</span><span v-if="g.resposta" class="etiqueta">{{ t.tauler.resposa }}</span></p>
          <div v-for="c in g.consultes" :key="c.id"><p class="afirmacio">«{{ c.frase }}»</p><p class="nota"><a :href="c.enllac" target="_blank" rel="noopener noreferrer nofollow">{{ c.enllac }}</a></p></div>
          <p v-if="g.semblant" class="avis">{{ t.tauler.sAssembla }} «{{ g.semblant.frase }}» <button class="enllac" @click="fa('/agrupa', { id: g.id, amb: g.semblant.id })">{{ t.tauler.agrupa }}</button></p>
          <p v-if="g.resposta" class="multilinia">{{ g.resposta }}</p>
          <form v-else @submit.prevent="fa('/respon', { id: g.id, resposta: respostes[g.id] })">
            <label :for="'r' + g.id">{{ t.tauler.resposta }}</label><textarea :id="'r' + g.id" v-model="respostes[g.id]" rows="3" maxlength="1500" /><p class="nota">{{ t.tauler.respostaAjuda }}</p>
            <button class="boto" :disabled="!respostes[g.id]?.trim()">{{ t.tauler.respon }}</button>
          </form>
          <p v-if="g.fitxaId">{{ t.tauler.fitxa }}: <button class="enllac" @click="edita(perId(g.fitxaId))">{{ perId(g.fitxaId)?.afirmacio }}</button></p>
          <button v-else class="enllac" @click="crea(g.id)">{{ t.tauler.crea }}</button>
        </article>
      </section>
      <section>
        <h2>{{ t.nav.fitxes }}</h2>
        <form v-if="ed" class="targeta" @submit.prevent>
          <label for="e1">{{ t.tauler.afirmacio }}</label><input id="e1" v-model="ed.afirmacio" />
          <label for="e2">{{ t.tauler.veredicte }}</label><select id="e2" v-model="ed.veredicte"><option :value="null">{{ t.tauler.tria }}</option><option v-for="(v, k) in t.fitxes.veredictes" :key="k" :value="k">{{ v }}</option></select>
          <label for="e3">{{ t.tauler.explicacio }}</label><textarea id="e3" v-model="ed.explicacio" rows="4" maxlength="600" />
          <div v-for="(f, i) in ed.fonts" :key="i" class="doble"><div><label :for="'ft' + i">{{ t.tauler.fontTitol }}</label><input :id="'ft' + i" v-model="f.titol" /></div><div><label :for="'fu' + i">{{ t.tauler.fontUrl }}</label><input :id="'fu' + i" v-model="f.url" type="url" placeholder="https://" /></div></div>
          <button type="button" class="enllac" @click="ed.fonts.push({ titol: '', url: '' })">{{ t.tauler.mesFont }}</button>
          <label for="e4">{{ t.tauler.revisor }}</label><input id="e4" v-model="ed.revisor" />
          <label for="e5">{{ t.tauler.conflictes }}</label><input id="e5" v-model="ed.conflictes" /><p class="nota">{{ t.tauler.cap }}</p>
          <label for="e6">{{ t.tauler.vincles }}</label><input id="e6" v-model="ed.vincles" /><p class="nota">{{ t.tauler.cap }}</p>
          <p v-if="error" class="error" role="alert">{{ error }}</p>
          <div class="fila esquerra"><button type="button" class="boto" @click="desa('publicada')">{{ t.tauler.publica }}</button><button type="button" class="boto secundari" @click="desa('revisio')">{{ t.tauler.revisio }}</button><button type="button" class="boto secundari" @click="desa('esborrany')">{{ t.tauler.desa }}</button><button type="button" class="enllac" @click="ed = undefined">{{ t.tanca }}</button></div>
        </form>
        <ul v-else class="llista"><li v-for="f in dades.fitxes" :key="f.id"><button @click="edita(f)"><span class="afirmacio">«{{ f.afirmacio }}»</span><span class="etiqueta">{{ t.fitxes.estats[f.estat] }}</span></button></li></ul>
      </section>
    </div>
  </template>
</template>
