import { randomUUID } from 'node:crypto'
import { analitzaEnllac } from './enllac.ts'
import type { Enviament, EstatEnviament, NouEnviament, Post, PostDesat, PostDetall, Veredicte } from './models.ts'
import type { EnviamentDesat, RepositoriEnviaments, RepositoriPosts } from './repositories.ts'

export class ErrorPeticio extends Error {
  readonly estat: number
  readonly codi: string
  constructor(estat: number, codi: string) {
    super(codi)
    this.estat = estat
    this.codi = codi
  }
}

const veredicte = (p: PostDesat): Veredicte =>
  Object.values(p.compleix).every(Boolean) ? 'certificat' : 'no-certificat'
const resum = ({ id, plataforma, miniatura, text, afirmacio, data, ...p }: PostDesat): Post => ({
  id,
  plataforma,
  miniatura,
  text,
  afirmacio,
  data,
  veredicte: veredicte({ id, plataforma, miniatura, text, afirmacio, data, ...p }),
})

export interface Opcions {
  /** Segons que passa un enviament a cada estat abans de canviar. */
  segonsPerEstat: number
  ara?: () => number
}

export class Servei {
  private readonly posts: RepositoriPosts
  private readonly enviaments: RepositoriEnviaments
  private readonly pas: number
  private readonly ara: () => number

  constructor(posts: RepositoriPosts, enviaments: RepositoriEnviaments, { segonsPerEstat, ara = Date.now }: Opcions) {
    this.posts = posts
    this.enviaments = enviaments
    this.pas = segonsPerEstat * 1000
    this.ara = ara
  }

  private estat(e: EnviamentDesat): EstatEnviament {
    const t = this.ara() - e.creat
    return t < this.pas ? 'enviat' : t < this.pas * 2 ? 'en-revisio' : 'revisat'
  }
  private async publicats(): Promise<PostDesat[]> {
    const revisats = (await this.enviaments.tots()).filter((e) => this.estat(e) === 'revisat')
    return [...revisats.map((e) => e.cas), ...(await this.posts.tots())]
  }
  private presenta(e: EnviamentDesat): Enviament {
    const estat = this.estat(e)
    return {
      id: e.id,
      conversa: e.conversa,
      plataforma: e.plataforma,
      enllac: e.enllac,
      comentari: e.comentari,
      creat: new Date(e.creat).toISOString(),
      estat,
      resposta:
        estat === 'revisat'
          ? { postId: e.cas.id, afirmacio: e.cas.afirmacio, veredicte: veredicte(e.cas), explicacio: e.cas.explicacio }
          : null,
    }
  }

  async llistaRutes() {
    return this.posts.rutes()
  }
  async llistaPosts(): Promise<Post[]> {
    return (await this.publicats()).map(resum)
  }
  async detallPost(id: string): Promise<PostDetall> {
    const p = (await this.publicats()).find((x) => x.id === id)
    if (!p) throw new ErrorPeticio(404, 'post-no-trobat')
    const { avis, criteris } = await this.posts.criteris()
    const { compleix, ...resta } = p
    return {
      ...resta,
      veredicte: veredicte(p),
      avisCriteris: avis,
      criteris: criteris.map((c) => ({ ...c, compleix: compleix[c.id]! })),
    }
  }

  async llistaEnviaments(): Promise<Enviament[]> {
    return (await this.enviaments.tots()).map((e) => this.presenta(e))
  }
  async detallEnviament(id: string): Promise<Enviament> {
    const e = await this.enviaments.perId(id)
    if (!e) throw new ErrorPeticio(404, 'enviament-no-trobat')
    return this.presenta(e)
  }
  async envia({ enllac, comentari = '', conversa }: NouEnviament): Promise<Enviament> {
    const a = analitzaEnllac(enllac)
    if (!a) throw new ErrorPeticio(400, 'enllac-no-valid')
    // El contingut de l'enllaç no es mira mai. La resposta és sempre un cas fictici, per no
    // emetre un veredicte inventat sobre una publicació real.
    const casos = await this.posts.casos()
    const n = (await this.enviaments.tots()).length
    const id = randomUUID()
    if (conversa && !(await this.enviaments.tots()).some((x) => x.conversa === conversa))
      throw new ErrorPeticio(404, 'conversa-no-trobada')
    const cas = {
      ...casos[n % casos.length]!,
      id: `enviament-${id}`,
      plataforma: a.plataforma,
      data: new Date(this.ara()).toISOString().slice(0, 10),
    }
    const e: EnviamentDesat = { id, conversa: conversa ?? id, ...a, comentari, creat: this.ara(), cas }
    await this.enviaments.afegeix(e)
    return this.presenta(e)
  }
  async reinicia() {
    await this.enviaments.buida()
  }
}
