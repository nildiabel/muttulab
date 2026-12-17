import Fastify from 'fastify'
import { NouEnviament } from './models.ts'
import { EnviamentsMemoria, PostsJson } from './repositories.ts'
import { ErrorPeticio, Servei, type Opcions } from './services.ts'

export function creaApp({
  desenvolupament = false,
  ...opcions
}: Partial<Opcions> & { desenvolupament?: boolean } = {}) {
  const app = Fastify({ bodyLimit: 10_000 })
  const servei = new Servei(new PostsJson(), new EnviamentsMemoria(), { segonsPerEstat: 4, ...opcions })

  app.setErrorHandler((e: Error & { statusCode?: number }, _req, res) => {
    if (e instanceof ErrorPeticio) return res.status(e.estat).send({ error: e.codi })
    const estat = e.statusCode ?? 500
    if (estat >= 500) console.error(e)
    return res.status(estat).send({ error: estat >= 500 ? 'intern' : 'peticio-no-valida' })
  })
  app.setNotFoundHandler((_req, res) => res.status(404).send({ error: 'no-trobat' }))

  app.get('/health', () => ({ estat: 'ok', dades: 'simulades' }))
  app.get('/routes', () => servei.llistaRutes())
  app.get('/posts', () => servei.llistaPosts())
  app.get<{ Params: { id: string } }>('/posts/:id', (req) => servei.detallPost(req.params.id))
  app.get('/submissions', () => servei.llistaEnviaments())
  app.get<{ Params: { id: string } }>('/submissions/:id', (req) => servei.detallEnviament(req.params.id))
  app.post('/submissions', async (req, res) => {
    const cos = NouEnviament.safeParse(req.body)
    if (!cos.success) throw new ErrorPeticio(400, 'peticio-no-valida')
    return res.status(201).send(await servei.envia(cos.data))
  })
  if (desenvolupament)
    app.post('/dev/reset', async () => {
      await servei.reinicia()
      return { estat: 'reiniciat' }
    })
  return app
}
