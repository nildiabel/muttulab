import ca from './ca'
// Per afegir el castellà: crea es.ts amb la mateixa forma (tipus Textos) i tria'l aquí.
export type Textos = typeof ca
const idiomes = { ca } satisfies Record<string, Textos>
export const t: Textos = idiomes.ca
