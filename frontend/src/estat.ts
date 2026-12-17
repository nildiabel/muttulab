import { computed, reactive, ref, shallowRef, watch } from 'vue'
import type { Consulta, Fitxa } from './tipus.ts'
import { mascaraOmbra, type Graella } from './lib/ombra.ts'
import { Xarxa, type Graf } from './lib/rutes.ts'
import { ambFulla, instant, posicioSol, uvSimulat } from './lib/sol.ts'

export type Vista = 'ruta' | 'fitxes' | 'consulta' | 'perfil' | 'tauler'
const VISTES: Vista[] = ['ruta', 'fitxes', 'consulta', 'perfil', 'tauler']
const delHash = () => { const [v, id] = location.hash.slice(1).split('/'); return { v: (VISTES.includes(v as Vista) ? v : 'ruta') as Vista, id: id ?? '' } }
export const pagina = ref(delHash())
addEventListener('hashchange', () => { pagina.value = delHash() })
export const ves = (v: Vista, id = '') => { location.hash = id ? `${v}/${id}` : v }

export const LLOCS = [
  { id: 'batllo', nom: 'Casa Batlló', p: [2.164815, 41.391623] }, { id: 'mila', nom: 'Casa Milà (La Pedrera)', p: [2.161765, 41.395265] },
  { id: 'punxes', nom: 'Casa de les Punxes', p: [2.16378, 41.398048] }, { id: 'concepcio', nom: 'Mercat de la Concepció', p: [2.16833, 41.396335] },
  { id: 'girona', nom: 'Metro Girona', p: [2.17096, 41.395024] }, { id: 'verdaguer', nom: 'Metro Verdaguer', p: [2.168428, 41.400091] },
  { id: 'tetuan', nom: 'Metro Tetuan', p: [2.175521, 41.394822] }, { id: 'urquinaona', nom: 'Metro Urquinaona', p: [2.174561, 41.389637] },
  { id: 'egipci', nom: 'Museu Egipci', p: [2.16474, 41.393623] }, { id: 'arus', nom: 'Biblioteca Arús', p: [2.17878, 41.392828] },
] as { id: string; nom: string; p: [number, number] }[]

// ---- rellotge en temps real ----
// Per a presentacions: ?ara=2026-06-21T14:00 fa arrencar el rellotge en aquell moment (hora de Barcelona) i la pantalla ho avisa.
const demanada = /^(\d{4}-\d\d-\d\d)T(\d\d):(\d\d)$/.exec(new URLSearchParams(location.search).get('ara') ?? '')
const inici = demanada ? instant(demanada[1], +demanada[2] * 60 + +demanada[3]).getTime() : NaN
export const horaSimulada = !Number.isNaN(inici)
const desfas = horaSimulada ? inici - Date.now() : 0
const minutActual = () => Math.floor((Date.now() + desfas) / 60000) * 60000
const minut = ref(minutActual())
const actualitza = () => { minut.value = minutActual() }
setInterval(actualitza, 1000)
document.addEventListener('visibilitychange', actualitza)
export const ara = computed(() => new Date(minut.value))

export const viatge = reactive({
  origen: 'batllo', desti: 'verdaguer', puntOrigen: LLOCS[0].p, puntDesti: LLOCS[5].p,
  ennuvolat: false, desvio: 5,
})
export const triant = ref<'' | 'origen' | 'desti'>('')
export const triada = ref<'curta' | 'fresca'>('fresca')
export function posaLloc(quin: 'origen' | 'desti', id: string, p?: [number, number]) {
  const punt = p ?? LLOCS.find((l) => l.id === id)!.p
  viatge[quin] = id
  if (quin === 'origen') viatge.puntOrigen = punt; else viatge.puntDesti = punt
}

export const xarxa = shallowRef<Xarxa>()
const graella = shallowRef<Graella>()
export const errorDades = ref(false)
export async function carregaMapa() {
  try {
    const [graf, bin] = await Promise.all([
      fetch('/data/graf.json').then((r) => r.json() as Promise<Graf>), fetch('/data/alcades.bin').then((r) => r.arrayBuffer())])
    const n = graf.w * graf.h, b = new Uint8Array(bin)
    graella.value = { w: graf.w, h: graf.h, cel: graf.cel, edif: b.subarray(0, n), arbres: b.subarray(n) }
    xarxa.value = new Xarxa(graf)
  } catch { errorDades.value = true }
}

export const sol = computed(() => posicioSol(ara.value))
export const esNit = computed(() => sol.value.alt <= 0.02)
export const mascara = computed(() => graella.value && mascaraOmbra(graella.value, sol.value.alt, sol.value.az, ambFulla(ara.value)))
export const uv = computed(() => Math.round(uvSimulat(sol.value.alt, viatge.ennuvolat)))
export const rutes = computed(() => {
  const x = xarxa.value, m = mascara.value
  if (!x || !m) return null
  x.aplicaOmbra(m)
  return x.compara(x.mesProper(...viatge.puntOrigen).node, x.mesProper(...viatge.puntDesti).node, viatge.desvio, m)
})

// ---- perfil: només en aquest dispositiu ----
const CLAU = 'marca.fototip'
export const fototip = ref(Number(localStorage.getItem(CLAU)) || 0)
watch(fototip, (f) => (f ? localStorage.setItem(CLAU, String(f)) : localStorage.removeItem(CLAU)))

// ---- fitxes ----
export const fitxes = ref<Omit<Fitxa, 'paraules'>[]>([])
export const fitxaTancada = ref(false)
/** Una sola fitxa per ruta. Es tria aquí mateix perquè el fototip no surti del dispositiu. */
export const fitxaDeRuta = computed(() => {
  const r = rutes.value
  if (!r) return null
  const context = [viatge.ennuvolat && 'ennuvolat', fototip.value >= 5 && 'pell-fosca', r.fresca.minuts >= 20 && 'ruta-llarga', uv.value >= 6 && 'uv-alt'].filter(Boolean) as string[]
  for (const c of context) { const f = fitxes.value.find((f) => f.context.includes(c)); if (f) return f }
  return fitxes.value[0] ?? null
})
watch(() => [viatge.puntOrigen, viatge.puntDesti], () => { fitxaTancada.value = false })

// ---- servidor ----
export const testimoni = ref('')
export async function crida<T>(cami: string, cos?: unknown): Promise<T> {
  const r = await fetch('/api' + cami, {
    method: cos ? 'POST' : 'GET', body: cos ? JSON.stringify(cos) : undefined,
    headers: { 'content-type': 'application/json', ...(testimoni.value && { authorization: 'Bearer ' + testimoni.value }) },
  })
  const j = await r.json()
  if (!r.ok) throw new Error(j.error)
  return j
}
export const carregaFitxes = async () => { try { fitxes.value = await crida('/fitxes') } catch { /* sense servidor: les rutes continuen funcionant */ } }
export interface Grup { id: string; consultes: Omit<Consulta, 'codi'>[]; resposta: string; fitxaId: string | null; semblant: { id: string; frase: string } | null }
export interface Tauler { grups: Grup[]; fitxes: Fitxa[] }
