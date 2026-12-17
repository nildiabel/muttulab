import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { z } from 'zod'
import { FitxerCriteris, PostDesat, Trajecte, type Plataforma } from './models.ts'

/** Un enviament tal com es guarda. L'estat no es desa: es calcula pel temps transcorregut. */
export interface EnviamentDesat {
  id: string
  conversa: string
  plataforma: Plataforma
  enllac: string
  comentari: string
  creat: number
  cas: PostDesat
}

// Per afegir una base de dades n'hi ha prou d'implementar aquestes interfícies.
export interface RepositoriPosts {
  tots(): Promise<PostDesat[]>
  casos(): Promise<PostDesat[]>
  criteris(): Promise<FitxerCriteris>
  rutes(): Promise<Trajecte[]>
}
export interface RepositoriEnviaments {
  tots(): Promise<EnviamentDesat[]>
  perId(id: string): Promise<EnviamentDesat | undefined>
  afegeix(e: EnviamentDesat): Promise<void>
  buida(): Promise<void>
}

const FIXTURES = join(import.meta.dirname, '..', 'fixtures')
const llegeix = <T extends z.ZodType>(nom: string, esquema: T, dir: string): z.infer<T> => {
  const r = esquema.safeParse(JSON.parse(readFileSync(join(dir, nom), 'utf8')))
  if (!r.success) throw new Error(`fixtures/${nom} no és vàlid:\n${z.prettifyError(r.error)}`)
  return r.data
}

export class PostsJson implements RepositoriPosts {
  private readonly _posts: PostDesat[]
  private readonly _casos: PostDesat[]
  private readonly _criteris: FitxerCriteris
  private readonly _rutes: Trajecte[]

  constructor(dir = FIXTURES) {
    this._criteris = llegeix('criteria.json', FitxerCriteris, dir)
    this._posts = llegeix('posts.json', z.array(PostDesat), dir)
    this._casos = llegeix('casos.json', z.array(PostDesat).min(1), dir)
    this._rutes = llegeix('routes.json', z.array(Trajecte).min(1), dir)
    const ids = this._criteris.criteris.map((c) => c.id)
    const vistos = new Set<string>()
    for (const p of [...this._posts, ...this._casos]) {
      if (vistos.has(p.id)) throw new Error(`Identificador repetit: ${p.id}`)
      vistos.add(p.id)
      const claus = Object.keys(p.compleix)
      if (claus.length !== ids.length || ids.some((id) => !(id in p.compleix)))
        throw new Error(`${p.id}: "compleix" ha de tenir exactament aquests criteris: ${ids.join(', ')}`)
    }
  }
  async tots() {
    return this._posts
  }
  async casos() {
    return this._casos
  }
  async rutes() {
    return this._rutes
  }
  async criteris() {
    return this._criteris
  }
}

export class EnviamentsMemoria implements RepositoriEnviaments {
  private readonly dades = new Map<string, EnviamentDesat>()
  async tots() {
    return [...this.dades.values()].reverse()
  }
  async perId(id: string) {
    return this.dades.get(id)
  }
  async afegeix(e: EnviamentDesat) {
    this.dades.set(e.id, e)
  }
  async buida() {
    this.dades.clear()
  }
}
