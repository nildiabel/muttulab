export interface Graf {
  bbox: { o: number; s: number; e: number; n: number }
  cel: number; w: number; h: number; kx: number; ky: number
  noms: string[]; nodes: [number, number][]; trams: [number, number, number][]
}
export interface Ruta {
  coords: [number, number][]; metres: number; metresSol: number; minuts: number; ombra: number
  perfil: { sol: boolean; metres: number }[]; carrers: string[]
}
const METRES_PER_MINUT = 78
const AVERSIONS = [0.5, 1, 2, 4, 8, 16, 40]

export class Xarxa {
  readonly graf: Graf
  private llarg: Float64Array
  private mostres: Int32Array[]
  private veins: [number, number][][]
  private sol: Float64Array

  constructor(graf: Graf) {
    this.graf = graf
    const { bbox, cel, w, h, kx, ky } = graf
    this.llarg = new Float64Array(graf.trams.length)
    this.sol = new Float64Array(graf.trams.length)
    this.veins = graf.nodes.map(() => [])
    this.mostres = graf.trams.map(([a, b], i) => {
      const p = graf.nodes[a], q = graf.nodes[b]
      const x0 = (p[0] - bbox.o) * kx, y0 = (bbox.n - p[1]) * ky
      const dx = (q[0] - p[0]) * kx, dy = (p[1] - q[1]) * ky
      const L = (this.llarg[i] = Math.max(0.1, Math.hypot(dx, dy)))
      this.veins[a].push([b, i]); this.veins[b].push([a, i])
      const n = Math.max(1, Math.round(L / 2))
      return Int32Array.from({ length: n }, (_, k) => {
        const u = (k + 0.5) / n
        const cx = Math.min(w - 1, Math.max(0, Math.floor((x0 + dx * u) / cel)))
        const cy = Math.min(h - 1, Math.max(0, Math.floor((y0 + dy * u) / cel)))
        return cy * w + cx
      })
    })
  }

  aplicaOmbra(mascara: Uint8Array) {
    this.mostres.forEach((m, i) => {
      let s = 0
      for (const c of m) s += 1 - mascara[c]
      this.sol[i] = s / m.length
    })
  }

  mesProper(lon: number, lat: number) {
    const { kx, ky, nodes } = this.graf
    let m = Infinity, r = 0
    nodes.forEach((p, i) => { const d = Math.hypot((p[0] - lon) * kx, (p[1] - lat) * ky); if (d < m) { m = d; r = i } })
    return { node: r, metres: m }
  }

  /** Dijkstra amb cost = distància × (1 + aversió × fracció al sol). */
  private cami(a: number, b: number, aversio: number): [number, number][] | null {
    const n = this.veins.length
    const dist = new Float64Array(n).fill(Infinity), ve = new Int32Array(n).fill(-1), per = new Int32Array(n)
    const cua: [number, number][] = [[0, a]]
    dist[a] = 0
    while (cua.length) {
      const cim = cua[0], ult = cua.pop()!
      if (cua.length) {
        let i = 0
        for (;;) {
          let f = 2 * i + 1
          if (f >= cua.length) break
          if (f + 1 < cua.length && cua[f + 1][0] < cua[f][0]) f++
          if (cua[f][0] >= ult[0]) break
          cua[i] = cua[f]; i = f
        }
        cua[i] = ult
      }
      const [d, u] = cim
      if (u === b) break
      if (d > dist[u]) continue
      for (const [v, t] of this.veins[u]) {
        const nd = d + this.llarg[t] * (1 + aversio * this.sol[t])
        if (nd < dist[v]) {
          dist[v] = nd; ve[v] = u; per[v] = t
          let i = cua.length
          cua.push([nd, v])
          while (i > 0) { const p = (i - 1) >> 1; if (cua[p][0] <= nd) break; cua[i] = cua[p]; i = p }
          cua[i] = [nd, v]
        }
      }
    }
    if (dist[b] === Infinity) return null
    const passos: [number, number][] = []
    for (let v = b; v !== a; v = ve[v]) passos.push([ve[v], per[v]])
    return passos.reverse()
  }

  private mesura(passos: [number, number][], fi: number, mascara: Uint8Array): Ruta {
    const { nodes, trams, noms } = this.graf
    let metres = 0, metresSol = 0
    const perfil: Ruta['perfil'] = [], perCarrer = new Map<string, number>()
    for (const [des, t] of passos) {
      const L = this.llarg[t], m = this.mostres[t]
      metres += L; metresSol += L * this.sol[t]
      const ordre = trams[t][0] === des ? m : [...m].reverse()
      for (const c of ordre) {
        const sol = !mascara[c], u = perfil.at(-1)
        if (u && u.sol === sol) u.metres += L / m.length
        else perfil.push({ sol, metres: L / m.length })
      }
      const nom = noms[trams[t][2]]
      if (nom) perCarrer.set(nom, (perCarrer.get(nom) ?? 0) + L)
    }
    return {
      coords: [...passos.map(([n]) => nodes[n]), nodes[fi]], metres, metresSol,
      minuts: metres / METRES_PER_MINUT, ombra: metres ? 1 - metresSol / metres : 1, perfil,
      carrers: [...perCarrer].filter(([, d]) => d > 60).map(([n]) => n),
    }
  }

  /** La ruta amb menys sol dins del marge de minuts extra. Si res no millora la curta, retorna la curta. */
  compara(a: number, b: number, minutsExtra: number, mascara: Uint8Array) {
    const p0 = a === b ? null : this.cami(a, b, 0)
    if (!p0) return null
    const curta = this.mesura(p0, b, mascara)
    let fresca = curta
    for (const av of AVERSIONS) {
      const p = this.cami(a, b, av)
      if (!p) continue
      const r = this.mesura(p, b, mascara)
      if (r.minuts - curta.minuts <= minutsExtra + 1e-6 && r.metresSol < fresca.metresSol - 1) fresca = r
    }
    return { curta, fresca, iguals: fresca === curta }
  }
}
