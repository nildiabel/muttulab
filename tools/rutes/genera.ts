// Genera les rutes simulades de l'API (apps/api/fixtures/routes.json) a partir de les dades de prepara-mapa.mjs.
import { readFileSync, writeFileSync } from 'node:fs'
import { mascaraOmbra } from './ombra.ts'
import { Xarxa, type Graf, type Ruta } from './rutes.ts'
import { instant, posicioSol, uvSimulat } from './sol.ts'

const DIR = process.argv[2] ?? 'tools/rutes/.data'
const graf = JSON.parse(readFileSync(`${DIR}/graf.json`, 'utf8')) as Graf
const bin = new Uint8Array(readFileSync(`${DIR}/alcades.bin`))
const n = graf.w * graf.h
const graella = { w: graf.w, h: graf.h, cel: graf.cel, edif: bin.subarray(0, n), arbres: bin.subarray(n) }
const xarxa = new Xarxa(graf)

const DATA = '2026-06-21'
const FRANGES = { mati: 9, migdia: 13, tarda: 17 }
const PARELLS = [
  { id: 'fontana-virreina', origen: { nom: 'Metro Fontana', p: [2.1526, 41.4022] }, desti: { nom: 'Plaça de la Virreina', p: [2.1574, 41.4044] } },
  { id: 'sol-joanic', origen: { nom: 'Plaça del Sol', p: [2.1572, 41.4015] }, desti: { nom: 'Metro Joanic', p: [2.1628, 41.4058] } },
  { id: 'diagonal-diamant', origen: { nom: 'Metro Diagonal', p: [2.1587, 41.3967] }, desti: { nom: 'Plaça del Diamant', p: [2.1564, 41.4033] } },
] as const

type Punt = [number, number]
/** Parteix la línia en trams de sol i d'ombra segons el perfil. */
function trams(r: Ruta) {
  const m = (a: Punt, b: Punt) => Math.hypot((b[0] - a[0]) * graf.kx, (b[1] - a[1]) * graf.ky)
  const red = (p: Punt): Punt => [Math.round(p[0] * 1e6) / 1e6, Math.round(p[1] * 1e6) / 1e6]
  const out: { sol: boolean; punts: Punt[] }[] = []
  let i = 1
  let actual = r.coords[0]!
  for (const seg of r.perfil) {
    let falta = seg.metres
    const punts = [red(actual)]
    while (i < r.coords.length && falta > 0.01) {
      const seguent = r.coords[i]!
      const d = m(actual, seguent)
      if (d <= falta + 0.01) {
        falta -= d
        actual = seguent
        i++
      } else {
        const u = falta / d
        actual = [actual[0] + (seguent[0] - actual[0]) * u, actual[1] + (seguent[1] - actual[1]) * u]
        falta = 0
      }
      punts.push(red(actual))
    }
    out.push({ sol: seg.sol, punts })
  }
  return out
}
const resum = (r: Ruta) => ({ minuts: Math.round(r.minuts), metres: Math.round(r.metres), ombra: Math.round(r.ombra * 100), trams: trams(r) })

const rutes = PARELLS.map((par) => {
  const franges = Object.fromEntries(
    Object.entries(FRANGES).map(([nom, h]) => {
      const sol = posicioSol(instant(DATA, h * 60), 41.402, 2.157)
      const mascara = mascaraOmbra(graella, sol.alt, sol.az, true)
      xarxa.aplicaOmbra(mascara)
      const a = xarxa.mesProper(par.origen.p[0], par.origen.p[1])
      const b = xarxa.mesProper(par.desti.p[0], par.desti.p[1])
      const r = xarxa.compara(a.node, b.node, 6, mascara)
      if (!r || a.metres > 80 || b.metres > 80) throw new Error(`No hi ha ruta: ${par.id}`)
      console.log(par.id, nom, `curta ${Math.round(r.curta.minuts)}′ ${Math.round(r.curta.ombra * 100)}%`, `ombra ${Math.round(r.fresca.minuts)}′ ${Math.round(r.fresca.ombra * 100)}%`)
      return [nom, { hora: `${h}:00`, uv: Math.round(uvSimulat(sol.alt, false)), curta: resum(r.curta), ombra: resum(r.fresca) }]
    }),
  )
  return { id: par.id, origen: par.origen.nom, desti: par.desti.nom, franges }
})
writeFileSync('apps/api/fixtures/routes.json', JSON.stringify(rutes) + '\n')
