import { t } from '../../i18n'

export type Id = keyof typeof t.preguntes
export type Resposta = string | string[]
export type Respostes = Partial<Record<Id, Resposta>>
export const NO_DIR = 'no-dir'

const MULTIPLES: Id[] = ['afeccions', 'proteccio']
const LLIURES: Id[] = ['nom', 'productes']
export const PREGUNTES = (Object.keys(t.preguntes) as Id[]).map((id) => ({
  id,
  tipus: LLIURES.includes(id) ? ('text' as const) : MULTIPLES.includes(id) ? ('multiple' as const) : ('una' as const),
  obligatoria: id === 'nom',
}))
export type Pregunta = (typeof PREGUNTES)[number]

/** "Cap", "Res més" i "Prefereixo no dir-ho" no es poden combinar amb altres opcions. */
export function alterna(actual: string[], valor: string): string[] {
  const exclusius = ['cap', NO_DIR]
  if (actual.includes(valor)) return actual.filter((v) => v !== valor)
  if (exclusius.includes(valor)) return [valor]
  return [...actual.filter((v) => !exclusius.includes(v)), valor]
}

export function text(id: Id, r: Resposta | undefined): string {
  if (r === undefined || r === '' || (Array.isArray(r) && !r.length)) return t.perfil.sense
  const opcions = t.preguntes[id].opcions as Record<string, string>
  return (Array.isArray(r) ? r : [r]).map((v) => (v === NO_DIR ? t.test.noDir : (opcions[v] ?? v))).join(', ')
}

/** Estimació orientativa del fototip a partir de com es crema i es bronzeja la pell. */
export function fototip({ crema, bronzeja }: Respostes): string | null {
  const c = ['sempre', 'sovint', 'vegades', 'mai'].indexOf(crema as string)
  if (c < 0) return null
  const b = ['gens', 'poc', 'gradual', 'facil'].indexOf(bronzeja as string)
  const base = [1, 2, 3, 4][c]!
  const ajust = b < 0 ? 0 : c === 3 ? (b === 3 ? 1 : 0) : b > c ? 1 : 0
  return ['I', 'II', 'III', 'IV', 'V', 'VI'][base - 1 + ajust]!
}
