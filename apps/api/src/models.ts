import { z } from 'zod'

/** Contracte de l'API. L'app mòbil n'importa els tipus, així que no cal duplicar-los. */

export const Plataforma = z.enum(['instagram', 'tiktok', 'x'])
export const Veredicte = z.enum(['certificat', 'no-certificat'])

export const Criteri = z.object({ id: z.string(), titol: z.string(), descripcio: z.string() })
export const FitxerCriteris = z.object({ avis: z.string(), criteris: z.array(Criteri).min(1) })

/** Com es desa una publicació a fixtures/posts.json. El veredicte no s'hi escriu: surt dels criteris. */
export const PostDesat = z.object({
  id: z.string(),
  plataforma: Plataforma,
  miniatura: z.enum(['crema', 'sol', 'gota', 'fulla', 'capsula', 'nuvol', 'gorra', 'ulleres', 'mirall', 'rellotge']),
  text: z.string(),
  afirmacio: z.string(),
  explicacio: z.string(),
  compleix: z.record(z.string(), z.boolean()),
  fonts: z.array(z.string()).min(1),
  revisor: z.string(),
  data: z.iso.date(),
})

export const Post = PostDesat.omit({ compleix: true, explicacio: true, fonts: true, revisor: true }).extend({
  veredicte: Veredicte,
})
export const PostDetall = PostDesat.omit({ compleix: true }).extend({
  veredicte: Veredicte,
  avisCriteris: z.string(),
  criteris: z.array(Criteri.extend({ compleix: z.boolean() })),
})

export const EstatEnviament = z.enum(['enviat', 'en-revisio', 'revisat'])
export const NouEnviament = z.object({
  enllac: z.string().trim().max(500),
  comentari: z.string().trim().max(500).default(''),
  /** Per afegir l'enllaç a una conversa ja oberta. */
  conversa: z.string().max(100).optional(),
})
export const Enviament = z.object({
  id: z.string(),
  conversa: z.string(),
  plataforma: Plataforma,
  enllac: z.string(),
  comentari: z.string(),
  creat: z.iso.datetime(),
  estat: EstatEnviament,
  /** Només quan està revisat. */
  resposta: z
    .object({ postId: z.string(), afirmacio: z.string(), veredicte: Veredicte, explicacio: z.string() })
    .nullable(),
})

export type Plataforma = z.infer<typeof Plataforma>
export type Veredicte = z.infer<typeof Veredicte>
export type FitxerCriteris = z.infer<typeof FitxerCriteris>
export type PostDesat = z.infer<typeof PostDesat>
export type Post = z.infer<typeof Post>
export type PostDetall = z.infer<typeof PostDetall>
export type EstatEnviament = z.infer<typeof EstatEnviament>
export type NouEnviament = z.input<typeof NouEnviament>
export type Enviament = z.infer<typeof Enviament>

const Punt = z.tuple([z.number(), z.number()])
export const RutaSimulada = z.object({
  minuts: z.number(),
  metres: z.number(),
  /** Percentatge d'ombra, 0-100. */
  ombra: z.number(),
  trams: z.array(z.object({ sol: z.boolean(), punts: z.array(Punt).min(2) })),
})
export const Franja = z.object({ hora: z.string(), uv: z.number(), curta: RutaSimulada, ombra: RutaSimulada })
export const Trajecte = z.object({
  id: z.string(),
  origen: z.string(),
  desti: z.string(),
  franges: z.object({ mati: Franja, migdia: Franja, tarda: Franja }),
})
export type RutaSimulada = z.infer<typeof RutaSimulada>
export type Franja = z.infer<typeof Franja>
export type Trajecte = z.infer<typeof Trajecte>
