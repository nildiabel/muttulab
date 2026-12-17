import type { Plataforma } from './models.ts'

const DOMINIS: Record<string, Plataforma> = {
  'instagram.com': 'instagram',
  'tiktok.com': 'tiktok',
  'x.com': 'x',
  'twitter.com': 'x',
}

/** Valida un enllaç i en treu els paràmetres de seguiment. No visita mai l'adreça. */
export function analitzaEnllac(text: string): { plataforma: Plataforma; enllac: string } | null {
  let u: URL
  try {
    u = new URL(text.trim())
  } catch {
    return null
  }
  if (u.protocol !== 'https:' || u.username || u.port || u.pathname.length < 2) return null
  const domini = Object.keys(DOMINIS).find((d) => u.hostname === d || u.hostname.endsWith(`.${d}`))
  return domini ? { plataforma: DOMINIS[domini]!, enllac: u.origin + u.pathname } : null
}
