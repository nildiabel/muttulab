export interface Graella { w: number; h: number; cel: number; edif: Uint8Array; arbres: Uint8Array }

const ALCADA_PERSONA = 1.5

/**
 * Marca amb 1 les cel·les a l'ombra. Recorre la graella allunyant-se del sol i va
 * arrossegant l'alçada de l'ombra, que baixa tan(alçada solar) per cada metre.
 */
export function mascaraOmbra(g: Graella, alt: number, az: number, fulles: boolean): Uint8Array {
  const { w, h, cel, edif, arbres } = g
  const out = new Uint8Array(w * h)
  if (alt <= 0.02) return out.fill(1)
  // direcció cap al sol, en columnes (est) i files (sud)
  const dx = Math.sin(az), dy = -Math.cos(az)
  const perX = Math.abs(dx) > Math.abs(dy)
  const pas = perX ? Math.sign(dx) : Math.sign(dy)
  const lateral = perX ? dy / Math.abs(dx) : dx / Math.abs(dy)
  const baixa = cel * Math.hypot(1, lateral) * Math.tan(alt)
  const N = perX ? w : h, M = perX ? h : w
  let prev = new Float32Array(M), act = new Float32Array(M)
  const k = Math.floor(lateral), f = lateral - k
  for (let s = 0; s < N; s++) {
    const i = pas > 0 ? N - 1 - s : s
    for (let j = 0; j < M; j++) {
      const a = prev[j + k] ?? 0, b = prev[j + k + 1] ?? 0
      const ve = Math.max(0, a * (1 - f) + b * f - baixa)
      const c = perX ? j * w + i : i * w + j
      const copa = fulles ? arbres[c] : 0
      if (ve > ALCADA_PERSONA || copa > 0) out[c] = 1
      act[j] = Math.max(ve, edif[c], copa)
    }
    ;[prev, act] = [act, prev]
  }
  return out
}
