const BUIDES = new Set('que per amb una uns unes els les del dels als com mes molt aixo aquest aquesta diu diuen veritat por con los las del una este esta dice dicen para pero hay han son ser fan fer fa video reel tot cal sol solar'.split(' '))
const SINONIMS: Record<string, string> = {
  aceite: 'oli', crema: 'crema', cremas: 'crema', cremes: 'crema', protector: 'crema', pastilles: 'capsula', pastillas: 'capsula',
  capsules: 'capsula', capsulas: 'capsula', piel: 'pell', morena: 'fosca', oscura: 'fosca', negra: 'fosca', callo: 'call',
  nublado: 'nuvol', ennuvolat: 'nuvol', nuvols: 'nuvol', nubes: 'nuvol', nuvolat: 'nuvol', nuvol: 'nuvol',
  protegir: 'protegeix', protege: 'protegeix', proteger: 'protegeix', proteccio: 'protegeix', proteccion: 'protegeix', dia: 'dia',
}
function paraules(s: string) {
  const nets = s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').split(/[^a-z]+/)
  return new Set(nets.filter((p) => p.length > 2 && !BUIDES.has(p)).map((p) => SINONIMS[p] ?? p))
}
/** 0–1: part de les paraules significatives compartides, sobre el text més curt. */
export function semblanca(a: string, b: string) {
  const A = paraules(a), B = paraules(b)
  const comuns = [...A].filter((p) => B.has(p)).length
  return comuns < 2 && Math.min(A.size, B.size) > 1 ? comuns * 0.15 : comuns / Math.max(1, Math.min(A.size, B.size))
}
