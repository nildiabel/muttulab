import { beforeEach, describe, expect, it } from 'vitest'
import { creaApp } from '../src/app.ts'
import type { Enviament, Post, PostDetall, Trajecte } from '../src/models.ts'

let ara = Date.parse('2026-12-17T10:00:00Z')
let app: ReturnType<typeof creaApp>
beforeEach(() => {
  app = creaApp({ desenvolupament: true, segonsPerEstat: 4, ara: () => ara })
})
const get = async <T>(url: string) => (await app.inject(url)).json() as T
const envia = (enllac: unknown, comentari = 'És veritat?') =>
  app.inject({ method: 'POST', url: '/submissions', payload: { enllac, comentari } as object })

describe('publicacions', () => {
  it('n’hi ha almenys 12, amb els dos veredictes i les tres plataformes', async () => {
    const posts = await get<Post[]>('/posts')
    expect(posts.length).toBeGreaterThanOrEqual(12)
    expect(new Set(posts.map((p) => p.veredicte)).size).toBe(2)
    expect(new Set(posts.map((p) => p.plataforma)).size).toBe(3)
  })
  it('el detall inclou els criteris provisionals i cap enllaç inventat', async () => {
    const p = await get<PostDetall>('/posts/oli-coco')
    expect(p.veredicte).toBe('no-certificat')
    expect(p.avisCriteris).toMatch(/Provisional/)
    expect(p.criteris.some((c) => !c.compleix)).toBe(true)
    expect(p.fonts.every((f) => f.startsWith('Font d’exemple'))).toBe(true)
    expect(JSON.stringify(p)).not.toMatch(/https?:/)
  })
  it('una que no existeix dona 404', async () => {
    expect((await app.inject('/posts/res')).statusCode).toBe(404)
  })
})

describe('enviaments', () => {
  it.each([
    'hola',
    '',
    'http://instagram.com/reel/a',
    'https://example.com/reel',
    'https://instagram.com.dolent.cat/a',
    'https://instagram.com/',
    42,
  ])('rebutja %s', async (e) => {
    expect((await envia(e)).statusCode).toBe(400)
  })
  it('passa per tots els estats i acaba al Menú, sense l’enllaç ni el comentari', async () => {
    const r = await envia('https://www.instagram.com/reel/prova/?igsh=seguiment', 'comentari privat')
    expect(r.statusCode).toBe(201)
    const { id, enllac, estat } = r.json<Enviament>()
    expect(estat).toBe('enviat')
    expect(enllac).toBe('https://www.instagram.com/reel/prova/')
    const abans = (await get<Post[]>('/posts')).length

    ara += 5000
    expect((await get<Enviament>(`/submissions/${id}`)).estat).toBe('en-revisio')
    expect(await get<Post[]>('/posts')).toHaveLength(abans)

    ara += 5000
    const fet = await get<Enviament>(`/submissions/${id}`)
    expect(fet.estat).toBe('revisat')
    const posts = await get<Post[]>('/posts')
    expect(posts).toHaveLength(abans + 1)
    expect(posts[0]!.id).toBe(fet.resposta!.postId)
    expect(JSON.stringify(await get(`/posts/${fet.resposta!.postId}`))).not.toMatch(/reel\/prova|comentari privat/)
  })
  it('es pot continuar una conversa, però no una que no existeix', async () => {
    const primer = (await envia('https://x.com/prova/status/1')).json<Enviament>()
    const enviaA = (conversa: string) =>
      app.inject({ method: 'POST', url: '/submissions', payload: { enllac: 'https://x.com/prova/status/2', conversa } })
    expect((await enviaA(primer.conversa)).json<Enviament>().conversa).toBe(primer.conversa)
    expect((await enviaA('res')).statusCode).toBe(404)
  })
  it('reiniciar torna a l’estat inicial, només en desenvolupament', async () => {
    await envia('https://x.com/prova/status/1')
    expect((await app.inject({ method: 'POST', url: '/dev/reset' })).statusCode).toBe(200)
    expect(await get('/submissions')).toEqual([])
    expect((await creaApp().inject({ method: 'POST', url: '/dev/reset' })).statusCode).toBe(404)
  })
})

describe('rutes', () => {
  it('3 trajectes; la ruta amb ombra mai no en té menys que la curta i l’hora canvia les dades', async () => {
    const rutes = await get<Trajecte[]>('/routes')
    expect(rutes).toHaveLength(3)
    for (const t of rutes) {
      const { mati, migdia, tarda } = t.franges
      for (const f of [mati, migdia, tarda]) expect(f.ombra.ombra).toBeGreaterThanOrEqual(f.curta.ombra)
      expect(new Set([mati, migdia, tarda].map((f) => JSON.stringify(f.ombra.trams))).size).toBeGreaterThan(1)
    }
  })
})
