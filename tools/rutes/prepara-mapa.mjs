// Converteix un extracte d'OpenStreetMap (Overpass, "out geom") en els fitxers del mapa.
// Ús: node tools/rutes/prepara-mapa.mjs extracte.json [carpeta]; després node tools/rutes/genera.ts [carpeta]
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'

const BBOX = { o: 2.15, s: 41.395, e: 2.167, n: 41.409 } // Gràcia
const SORTIDA = process.argv[3] ?? 'tools/rutes/.data'
mkdirSync(SORTIDA, { recursive: true })
const CEL = 2 // metres per cel·la
const KY = 110574
const KX = 111320 * Math.cos((((BBOX.s + BBOX.n) / 2) * Math.PI) / 180)
const W = Math.round(((BBOX.e - BBOX.o) * KX) / CEL)
const H = Math.round(((BBOX.n - BBOX.s) * KY) / CEL)
const x = (lon) => (lon - BBOX.o) * KX
const y = (lat) => (BBOX.n - lat) * KY // cap avall, com les files de la graella
const r6 = (v) => Math.round(v * 1e6) / 1e6
const dins = (p) => p.lon > BBOX.o && p.lon < BBOX.e && p.lat > BBOX.s && p.lat < BBOX.n

const els = JSON.parse(readFileSync(process.argv[2], 'utf8')).elements
const t = (e, k) => e.tags?.[k]

// ---------- edificis ----------
function anells(e) {
  if (e.type === 'way') return e.geometry?.length > 3 ? { ext: [e.geometry], int: [] } : null
  const uneix = (rol) => {
    const trossos = (e.members ?? []).filter((m) => m.geometry && (m.role || 'outer') === rol).map((m) => [...m.geometry])
    const fets = []
    const k = (p) => p.lat + ',' + p.lon
    while (trossos.length) {
      const a = trossos.pop()
      while (k(a[0]) !== k(a.at(-1))) {
        const i = trossos.findIndex((b) => k(b[0]) === k(a.at(-1)) || k(b.at(-1)) === k(a.at(-1)))
        if (i < 0) break
        const b = trossos.splice(i, 1)[0]
        if (k(b[0]) !== k(a.at(-1))) b.reverse()
        a.push(...b.slice(1))
      }
      if (a.length > 3 && k(a[0]) === k(a.at(-1))) fets.push(a)
    }
    return fets
  }
  return { ext: uneix('outer'), int: uneix('inner') }
}
let senseAlcada = 0
function alcada(e) {
  const h = parseFloat(t(e, 'height'))
  if (h > 0) return h
  const n = parseFloat(t(e, 'building:levels'))
  if (n > 0) return n * 3.3 + 1
  if (n === 0) return 0
  senseAlcada++
  return 18
}
const edif = new Uint8Array(W * H)
const deParts = new Uint8Array(W * H)
function pinta(pol, fn) {
  const rs = [...pol.ext, ...pol.int].map((r) => r.map((p) => [x(p.lon) / CEL, y(p.lat) / CEL]))
  let y0 = Infinity, y1 = -Infinity
  for (const r of rs) for (const p of r) { y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]) }
  for (let j = Math.max(0, Math.floor(y0)); j <= Math.min(H - 1, Math.ceil(y1)); j++) {
    const xs = []
    for (const r of rs) for (let i = 1; i < r.length; i++) {
      const [a, b] = [r[i - 1], r[i]], c = j + 0.5
      if (a[1] <= c !== b[1] <= c) xs.push(a[0] + ((c - a[1]) / (b[1] - a[1])) * (b[0] - a[0]))
    }
    xs.sort((a, b) => a - b)
    for (let i = 0; i + 1 < xs.length; i += 2)
      for (let c = Math.max(0, Math.ceil(xs[i] - 0.5)); c <= Math.min(W - 1, Math.floor(xs[i + 1] - 0.5)); c++) fn(j * W + c)
  }
}
const subterrani = (e) => parseFloat(t(e, 'layer')) < 0 || t(e, 'location') === 'underground'
const parts = els.filter((e) => t(e, 'building:part') && t(e, 'building:part') !== 'no' && !subterrani(e))
const cossos = els.filter((e) => t(e, 'building') && t(e, 'building') !== 'no' && !subterrani(e))
const features = []
const afegeix = (pol, h) => {
  if (h < 1) return
  for (const ext of pol.ext) features.push({ type: 'Feature', properties: { h: Math.round(h) }, geometry: { type: 'Polygon', coordinates: [ext, ...(pol.ext.length === 1 ? pol.int : [])].map((r) => r.map((p) => [r6(p.lon), r6(p.lat)])) } })
}
for (const e of parts) {
  const pol = anells(e); if (!pol) continue
  const h = alcada(e)
  pinta(pol, (c) => { deParts[c] = 1; edif[c] = Math.max(edif[c], h) })
  afegeix(pol, h)
}
for (const e of cossos) {
  const pol = anells(e); if (!pol) continue
  let total = 0, coberts = 0
  pinta(pol, (c) => { total++; coberts += deParts[c] })
  const h = alcada(e)
  pinta(pol, (c) => { if (!deParts[c]) edif[c] = Math.max(edif[c], h) })
  if (coberts < total * 0.5) afegeix(pol, h)
}

// ---------- arbres ----------
const arbres = new Uint8Array(W * H)
const copes = []
for (const e of els) if (t(e, 'natural') === 'tree' && dins(e)) {
  copes.push([r6(e.lon), r6(e.lat)])
  const cx = x(e.lon) / CEL, cy = y(e.lat) / CEL, R = 3 / CEL
  for (let j = Math.floor(cy - R); j <= cy + R; j++) for (let i = Math.floor(cx - R); i <= cx + R; i++)
    if (i >= 0 && j >= 0 && i < W && j < H && Math.hypot(i + 0.5 - cx, j + 0.5 - cy) <= R && !edif[j * W + i]) arbres[j * W + i] = 8
}

// ---------- carrers ----------
const calcada = ['primary', 'secondary', 'tertiary', 'residential', 'living_street', 'pedestrian', 'primary_link', 'secondary_link', 'tertiary_link', 'unclassified']
const aPeu = ['footway', 'pedestrian', 'living_street', 'steps', 'path']
const vies = els.filter((e) => e.type === 'way' && t(e, 'highway') && e.geometry)
const obert = (e) => !(parseFloat(t(e, 'layer')) < 0) && !t(e, 'tunnel') && t(e, 'indoor') !== 'yes' && !['private', 'no'].includes(t(e, 'access')) && t(e, 'area') !== 'yes' && t(e, 'foot') !== 'no'
const carrers = vies.filter((e) => calcada.includes(t(e, 'highway')) && t(e, 'area') !== 'yes' && !t(e, 'tunnel')).map((e) => ({
  type: 'Feature', properties: { nom: t(e, 'name') ?? '', c: t(e, 'highway').replace('_link', '') },
  geometry: { type: 'LineString', coordinates: e.geometry.map((p) => [r6(p.lon), r6(p.lat)]) } }))
const verds = els.filter((e) => e.type === 'way' && t(e, 'leisure') && e.geometry?.length > 3).map((e) => ({
  type: 'Feature', properties: {}, geometry: { type: 'Polygon', coordinates: [e.geometry.map((p) => [r6(p.lon), r6(p.lat)])] } }))

// ---------- graf de vianants ----------
const nus = new Map(), arestes = []
for (const e of vies.filter((e) => aPeu.includes(t(e, 'highway')) && obert(e))) {
  for (let i = 1; i < e.nodes.length; i++) {
    const [p, q] = [e.geometry[i - 1], e.geometry[i]]
    if (!p || !q || !dins(p) || !dins(q)) continue
    nus.set(e.nodes[i - 1], p); nus.set(e.nodes[i], q)
    arestes.push([e.nodes[i - 1], e.nodes[i]])
  }
}
const vei = new Map([...nus.keys()].map((k) => [k, []]))
for (const [a, b] of arestes) { vei.get(a).push(b); vei.get(b).push(a) }
let millor = new Set(); const vist = new Set()
for (const k of nus.keys()) if (!vist.has(k)) {
  const comp = new Set([k]), pila = [k]; vist.add(k)
  while (pila.length) for (const v of vei.get(pila.pop())) if (!vist.has(v)) { vist.add(v); comp.add(v); pila.push(v) }
  if (comp.size > millor.size) millor = comp
}
const ids = [...millor], idx = new Map(ids.map((k, i) => [k, i]))
// nom del carrer més proper a cada tram, per poder dir per on passa la ruta
const trossos = carrers.filter((c) => c.properties.nom).flatMap((c) => c.geometry.coordinates.slice(1).map((q, i) => {
  const p = c.geometry.coordinates[i]; return [c.properties.nom, x(p[0]), y(p[1]), x(q[0]), y(q[1])] }))
const noms = []
function carrerDe(p, q) {
  const [ax, ay, bx, by] = [x(p.lon), y(p.lat), x(q.lon), y(q.lat)], mx = (ax + bx) / 2, my = (ay + by) / 2, L = Math.hypot(bx - ax, by - ay) || 1
  let m = 22, nom = ''
  for (const [n, x1, y1, x2, y2] of trossos) {
    const dx = x2 - x1, dy = y2 - y1, l = Math.hypot(dx, dy) || 1
    if (Math.abs((dx * (bx - ax) + dy * (by - ay)) / (l * L)) < 0.85) continue // només carrers paral·lels
    const u = Math.max(0, Math.min(1, ((mx - x1) * dx + (my - y1) * dy) / (l * l)))
    const d = Math.hypot(mx - x1 - u * dx, my - y1 - u * dy)
    if (d < m) { m = d; nom = n }
  }
  if (!nom) return -1
  if (!noms.includes(nom)) noms.push(nom)
  return noms.indexOf(nom)
}
const trams = arestes.filter(([a, b]) => millor.has(a) && a !== b).map(([a, b]) => [idx.get(a), idx.get(b), carrerDe(nus.get(a), nus.get(b))])

const desa = (f, o) => writeFileSync(SORTIDA + '/' + f, typeof o === 'string' || o instanceof Uint8Array ? o : JSON.stringify(o))
const fc = (f) => ({ type: 'FeatureCollection', features: f })
desa('edificis.json', fc(features)); desa('carrers.json', fc(carrers)); desa('verds.json', fc(verds))
desa('arbres.json', fc(copes.map((c) => ({ type: 'Feature', properties: {}, geometry: { type: 'Point', coordinates: c } }))))
desa('graf.json', { bbox: BBOX, cel: CEL, w: W, h: H, kx: KX, ky: KY, noms, nodes: ids.map((k) => [r6(nus.get(k).lon), r6(nus.get(k).lat)]), trams })
const g = new Uint8Array(W * H * 2); g.set(edif); g.set(arbres, W * H); desa('alcades.bin', g)
console.log({ graella: [W, H], edificis: features.length, senseAlcada, arbres: copes.length, nodes: ids.length, descartats: nus.size - ids.length, trams: trams.length, noms: noms.length })
for (const n of ['Casa Batlló', 'Casa Milà', 'Mercat de la Concepció', 'Girona', 'Verdaguer', 'Tetuan', 'Urquinaona', 'Casa de les Punxes', 'Museu Egipci', 'Biblioteca Sofia Barat', 'Palau del Baró de Quadras', 'Biblioteca Arús']) {
  const e = els.find((e) => t(e, 'name') === n && !t(e, 'highway')); const p = e?.lat ? e : e?.geometry?.[0] ?? e?.members?.[0]?.geometry?.[0]
  if (p) console.log(n, r6(p.lon), r6(p.lat), t(e,'station') ?? t(e,'railway') ?? '')
}
