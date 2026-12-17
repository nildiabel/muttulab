const RAD = Math.PI / 180

/** Converteix data (AAAA-MM-DD) i minuts del dia a Barcelona en un instant UTC. */
export function instant(data: string, minuts: number): Date {
  const base = new Date(`${data}T00:00:00Z`).getTime() + minuts * 60000
  const part = new Intl.DateTimeFormat('en-US', { timeZone: 'Europe/Madrid', timeZoneName: 'shortOffset' })
    .formatToParts(new Date(base)).find((p) => p.type === 'timeZoneName')?.value ?? 'GMT+1'
  return new Date(base - (parseInt(part.replace('GMT', '')) || 0) * 3600000)
}

/** Posició del sol en radians. Azimut des del nord, en sentit horari. */
export function posicioSol(t: Date, lat = 41.395, lon = 2.169) {
  const n = t.getTime() / 86400000 + 2440587.5 - 2451545
  const L = (280.46 + 0.9856474 * n) % 360
  const g = ((357.528 + 0.9856003 * n) % 360) * RAD
  const lam = (L + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g)) * RAD
  const eps = 23.439 * RAD
  const ar = Math.atan2(Math.cos(eps) * Math.sin(lam), Math.cos(lam))
  const dec = Math.asin(Math.sin(eps) * Math.sin(lam))
  const gmst = (280.46062 + 360.98564737 * n) % 360
  const ha = (gmst + lon) * RAD - ar
  const f = lat * RAD
  const alt = Math.asin(Math.sin(f) * Math.sin(dec) + Math.cos(f) * Math.cos(dec) * Math.cos(ha))
  const az = Math.atan2(-Math.sin(ha) * Math.cos(dec), Math.cos(f) * Math.sin(dec) - Math.sin(f) * Math.cos(dec) * Math.cos(ha))
  return { alt, az: (az + 2 * Math.PI) % (2 * Math.PI) }
}

/** Índex UV SIMULAT: aproximació segons l'alçada del sol. No és una previsió. */
export const uvSimulat = (alt: number, ennuvolat: boolean) => (alt <= 0 ? 0 : 11 * Math.sin(alt) ** 2.42 * (ennuvolat ? 0.6 : 1))

const format = (o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat('ca', { timeZone: 'Europe/Madrid', ...o })
const fHora = format({ hour: 'numeric', minute: '2-digit' }), fDia = format({ day: 'numeric', month: 'long' }), fMes = format({ month: 'numeric' })
export const horaBcn = (t: Date) => fHora.format(t)
export const diaBcn = (t: Date) => fDia.format(t)
export const ambFulla = (t: Date) => { const m = parseInt(fMes.format(t)); return m >= 4 && m <= 11 }
