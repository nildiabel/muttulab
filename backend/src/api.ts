import { randomBytes, randomInt, timingSafeEqual } from 'node:crypto'
import type { IncomingMessage, ServerResponse } from 'node:http'
import { consultes, fitxes } from './dades.ts'
import { semblanca } from './semblanca.ts'
import type { Consulta, Fitxa, Veredicte } from './tipus.ts'

// Dades de prova EN MEMÒRIA: es perden en reiniciar. En mode demo, els esborranys es veuen amb avís.
const MODE_DEMO = process.env.MODE_DEMO !== '0'
const CODI = process.env.CODI_PROFESSIONAL || String(randomInt(100000, 1000000))
if (!process.env.CODI_PROFESSIONAL) console.log(`\n  Codi d'accés per al tauler de professionals: ${CODI}\n`)

const sessions = new Set<string>()
const LLETRES = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'
const atzar = (n: number) => Array.from({ length: n }, () => LLETRES[randomInt(LLETRES.length)]).join('')
const avui = () => new Date().toISOString().slice(0, 10)
const text = (v: unknown, max: number) => (typeof v === 'string' ? v.trim().slice(0, max) : '')
class Error400 extends Error { estat = 400 }
class Error401 extends Error { estat = 401 }

function netejaEnllac(v: unknown) {
  try {
    const u = new URL(text(v, 500))
    if (!/^https?:$/.test(u.protocol)) throw 0
    return u.origin + u.pathname // sense paràmetres de seguiment
  } catch { throw new Error400('enllac') }
}
const publica = ({ paraules, ...f }: Fitxa) => f
const visibles = () => fitxes.filter((f) => MODE_DEMO || f.estat === 'publicada')
const semblants = (frase: string) => visibles()
  .map((f) => ({ f, s: Math.max(semblanca(frase, f.afirmacio), semblanca(frase, f.afirmacio + ' ' + f.paraules) * 0.9) }))
  .filter((x) => x.s >= 0.4).sort((a, b) => b.s - a.s).slice(0, 2).map((x) => publica(x.f))

function tauler() {
  const grups = new Map<string, Consulta[]>()
  for (const c of consultes) grups.set(c.grup, [...(grups.get(c.grup) ?? []), c])
  const caps = [...grups.values()]
  return {
    grups: caps.map((g) => {
      const semblant = g[0].resposta ? null : caps.find((o) => o !== g && !o[0].resposta && semblanca(o[0].frase, g[0].frase) >= 0.4)
      return { id: g[0].grup, consultes: g.map(({ codi, ...c }) => c), resposta: g[0].resposta, fitxaId: g[0].fitxaId,
        semblant: semblant ? { id: semblant[0].grup, frase: semblant[0].frase } : null }
    }),
    fitxes,
  }
}
const delGrup = (id: unknown) => {
  const g = consultes.filter((c) => c.grup === id)
  if (!g.length) throw new Error400('consulta')
  return g
}

function desaFitxa(b: Record<string, any>) {
  const f = fitxes.find((f) => f.id === b.id)
  if (!f) throw new Error400('fitxa')
  const fonts = (Array.isArray(b.fonts) ? b.fonts : []).slice(0, 10)
    .map((x: any) => ({ titol: text(x?.titol, 200), url: text(x?.url, 500) })).filter((x: any) => x.titol || x.url)
  const veredicte = (['avalat', 'dubtos', 'sense-evidencia'].includes(b.veredicte) ? b.veredicte : null) as Veredicte | null
  const nou = { afirmacio: text(b.afirmacio, 200) || f.afirmacio, veredicte, explicacio: text(b.explicacio, 600), fonts,
    revisor: text(b.revisor, 120), conflictes: text(b.conflictes, 300), vincles: text(b.vincles, 300) }
  if (b.estat === 'publicada') {
    const falta = [!veredicte && 'veredicte', !nou.explicacio && 'explicacio', !nou.revisor && 'revisor', !nou.conflictes && 'conflictes', !nou.vincles && 'vincles',
      !fonts.some((x: any) => x.titol && /^https?:\/\/\S+$/.test(x.url)) && 'fonts'].filter(Boolean)
    if (falta.length) throw new Error400('falta:' + falta.join(','))
  }
  // una font sense enllaç web vàlid no es desa mai com a enllaç
  nou.fonts = fonts.filter((x: any) => /^https?:\/\//.test(x.url))
  Object.assign(f, nou, { estat: ['esborrany', 'revisio', 'publicada'].includes(b.estat) ? b.estat : f.estat, data: avui() })
}

async function resol(metode: string, cami: string, b: Record<string, any>, testimoni: string): Promise<unknown> {
  if (metode === 'GET' && cami === '/fitxes') return visibles().map(publica)
  if (metode === 'POST' && cami === '/semblants') return semblants(text(b.frase, 500))
  if (metode === 'POST' && cami === '/consultes') {
    const frase = text(b.frase, 500)
    if (frase.length < 8) throw new Error400('frase')
    const id = randomBytes(6).toString('hex')
    const c: Consulta = { id, codi: `${atzar(4)}-${atzar(4)}`, enllac: netejaEnllac(b.enllac), frase, data: avui(), grup: id,
      fitxaId: fitxes.some((f) => f.id === b.fitxaId) ? b.fitxaId : null, resposta: '', simulada: false }
    consultes.unshift(c)
    return { codi: c.codi }
  }
  if (metode === 'POST' && cami === '/seguiment') {
    const c = consultes.find((c) => c.codi === text(b.codi, 20).toUpperCase())
    if (!c) throw new Error400('codi')
    return { frase: c.frase, data: c.data, resposta: c.resposta }
  }
  if (metode === 'POST' && cami === '/sessio') {
    const a = Buffer.from(text(b.codi, 100)), k = Buffer.from(CODI)
    await new Promise((r) => setTimeout(r, 400)) // frena els intents repetits
    if (a.length !== k.length || !timingSafeEqual(a, k)) throw new Error401('codi')
    const s = randomBytes(24).toString('hex'); sessions.add(s)
    return { testimoni: s }
  }
  if (cami.startsWith('/tauler')) {
    if (!sessions.has(testimoni)) throw new Error401('sessio')
    if (metode === 'POST') {
      if (cami === '/tauler/respon') {
        const r = text(b.resposta, 1500); if (!r) throw new Error400('resposta')
        for (const c of delGrup(b.id)) c.resposta = r
      } else if (cami === '/tauler/agrupa') {
        delGrup(b.amb); for (const c of delGrup(b.id)) c.grup = b.amb
      } else if (cami === '/tauler/esborrany') {
        const g = delGrup(b.id), id = 'f-' + randomBytes(4).toString('hex')
        fitxes.push({ id, afirmacio: g[0].frase, estat: 'esborrany', veredicte: null, explicacio: '', fonts: [], revisor: '', conflictes: '', vincles: '', data: avui(), accio: 'consulta', context: [], paraules: '' })
        for (const c of g) c.fitxaId = id
      } else if (cami === '/tauler/fitxa') desaFitxa(b)
      else throw new Error400('cami')
    }
    return tauler()
  }
  throw new Error400('cami')
}

/** Gestiona /api/*. Retorna false si la petició no és de l'API. */
export async function api(req: IncomingMessage, res: ServerResponse): Promise<boolean> {
  const cami = (req.url ?? '').split('?')[0]
  if (!cami.startsWith('/api/')) return false
  const envia = (estat: number, cos: unknown) => {
    res.writeHead(estat, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' }); res.end(JSON.stringify(cos))
  }
  try {
    let cos = ''
    for await (const tros of req) { cos += tros; if (cos.length > 20000) throw new Error400('mida') }
    let b = {}
    try { b = cos ? JSON.parse(cos) : {} } catch { throw new Error400('json') }
    envia(200, await resol(req.method ?? 'GET', cami.slice(4), b ?? {}, (req.headers.authorization ?? '').replace('Bearer ', '')))
  } catch (e: any) { envia(e.estat ?? 500, { error: e.estat ? e.message : 'intern' }) }
  return true
}
