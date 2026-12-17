// Forma de les dades que envia el backend (còpia de backend/src/tipus.ts)
export type Veredicte = 'avalat' | 'dubtos' | 'sense-evidencia'
export type EstatFitxa = 'esborrany' | 'revisio' | 'publicada'
export interface Font { titol: string; url: string }
export interface Fitxa {
  id: string; afirmacio: string; estat: EstatFitxa; veredicte: Veredicte | null; explicacio: string
  fonts: Font[]; revisor: string; conflictes: string; vincles: string; data: string | null
  accio: 'ombra' | 'uv' | 'consulta'; context: string[]; paraules: string
}
export interface Consulta {
  id: string; codi: string; enllac: string; frase: string; data: string; grup: string
  fitxaId: string | null; resposta: string; simulada: boolean
}
