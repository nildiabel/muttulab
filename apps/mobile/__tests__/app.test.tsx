import AsyncStorage from '@react-native-async-storage/async-storage'
import type { Enviament, Post } from '@muttulab/api/models'
import { act, userEvent, waitFor } from '@testing-library/react-native'
import { renderRouter, screen } from 'expo-router/testing-library'
import { usePerfil } from '../src/features/profile/store'
import routes from '../../api/fixtures/routes.json'

const post = (id: string, plataforma: Post['plataforma'], veredicte: Post['veredicte']): Post => ({
  id,
  plataforma,
  veredicte,
  miniatura: 'sol',
  text: `Text ${id}`,
  afirmacio: `Afirmació ${id}`,
  data: '2026-12-01',
})
let posts: Post[]
let enviaments: Enviament[]
let apagada: boolean

/** API falsa: els estats avancen quan la prova ho diu. */
function avanca() {
  enviaments = enviaments.map((e) => {
    if (e.estat === 'enviat') return { ...e, estat: 'en-revisio' as const }
    if (e.estat === 'revisat') return e
    posts = [post('nou', 'instagram', 'certificat'), ...posts]
    return {
      ...e,
      estat: 'revisat' as const,
      resposta: {
        postId: 'nou',
        afirmacio: 'Afirmació nou',
        veredicte: 'certificat' as const,
        explicacio: 'Explicació',
      },
    }
  })
}

beforeEach(async () => {
  posts = [post('a', 'instagram', 'certificat'), post('b', 'tiktok', 'no-certificat')]
  enviaments = []
  apagada = false
  globalThis.fetch = jest.fn(async (url: string, o?: { body?: string }) => {
    if (apagada) throw new Error('sense xarxa')
    let cos: unknown = url.endsWith('/routes') ? routes : url.endsWith('/posts') ? posts : enviaments
    if (o?.body) {
      const e = {
        ...JSON.parse(o.body),
        id: '1',
        conversa: '1',
        plataforma: 'instagram',
        creat: '',
        estat: 'enviat',
        resposta: null,
      }
      enviaments = [e]
      cos = e
    }
    return { ok: true, json: async () => cos }
  }) as unknown as typeof fetch
  await AsyncStorage.clear()
  usePerfil.setState({ perfil: null, carregat: true })
})

/** Obre un desplegable i tria una opció. */
async function tria(u: ReturnType<typeof userEvent.setup>, desplegable: RegExp, opcio: RegExp | string) {
  await u.press(screen.getByRole('button', { name: desplegable }))
  await u.press(screen.getByRole('radio', { name: opcio }))
}

const obre = async (initialUrl = '/', perfil = true) => {
  if (perfil) usePerfil.setState({ perfil: { nom: 'Prova' } })
  await renderRouter('./src/app', { initialUrl })
  return userEvent.setup()
}

test('el test inicial crea el perfil i el desa al dispositiu', async () => {
  const u = await obre('/', false)
  expect(await screen.findByText('Benvinguda a Uvibe')).toBeOnTheScreen()
  await u.press(screen.getByRole('checkbox', { name: /16 anys/ }))
  await u.press(screen.getByRole('button', { name: 'Comença el test' }))
  expect(screen.getByRole('button', { name: 'Continua' })).toBeDisabled()
  await u.type(screen.getByLabelText('Com et dius?'), 'Laia')
  for (let i = 0; i < 40 && !screen.queryByRole('button', { name: 'Acaba' }); i++) {
    await u.press(screen.getByRole('button', { name: 'Continua' }))
  }
  await u.press(screen.getByRole('button', { name: 'Acaba' }))
  expect(await screen.findByText('Hola, Laia')).toBeOnTheScreen()
  await waitFor(async () => expect(await AsyncStorage.getItem('muttulab.perfil')).toContain('Laia'))
  expect(globalThis.fetch).not.toHaveBeenCalled()
  await u.press(screen.getByRole('button', { name: 'Entra a l’app' }))
  expect(await screen.findByText('Contingut informatiu')).toBeOnTheScreen()
}, 30000)

test('en tornar a obrir, el test no es repeteix', async () => {
  await AsyncStorage.setItem('muttulab.perfil', JSON.stringify({ state: { perfil: { nom: 'Prova' } }, version: 0 }))
  await act(() => usePerfil.persist.rehydrate())
  await obre('/', false)
  expect(await screen.findByText('Contingut informatiu')).toBeOnTheScreen()
  expect(screen.queryByText('Benvinguda a Uvibe')).not.toBeOnTheScreen()
})

test('editar el perfil desa els canvis', async () => {
  const u = await obre('/editar/nom')
  await u.clear(await screen.findByLabelText('Com et dius?'))
  await u.type(screen.getByLabelText('Com et dius?'), 'Pau')
  await u.press(screen.getByRole('button', { name: 'Desa' }))
  expect(usePerfil.getState().perfil?.nom).toBe('Pau')
})

test('els filtres del feed funcionen', async () => {
  const u = await obre()
  expect(await screen.findByText('Afirmació a')).toBeOnTheScreen()
  await tria(u, /^Xarxa social/, 'TikTok')
  expect(screen.queryByText('Afirmació a')).not.toBeOnTheScreen()
  expect(screen.getByText('Afirmació b')).toBeOnTheScreen()
  await tria(u, /^Segell/, 'Certificat MuttuLab')
  expect(screen.getByText('No hi ha publicacions amb aquests filtres.')).toBeOnTheScreen()
})

test('amb l’API apagada es mostra l’error', async () => {
  apagada = true
  await obre()
  expect(await screen.findByText(/No s’ha pogut connectar/, {}, { timeout: 5000 })).toBeOnTheScreen()
})

test('canviar l’hora canvia la ruta', async () => {
  const u = await obre('/mapa')
  await screen.findByRole('button', { name: /^Trajecte/ })
  await tria(u, /^Trajecte/, /Sol → Metro Joanic/)
  await u.press(screen.getByRole('radio', { name: /Matí/ }))
  const dibuix = () => screen.getAllByTestId('linia').map((l) => l.props.accessibilityHint)
  const abans = dibuix()
  await u.press(screen.getByRole('radio', { name: /Tarda/ }))
  expect(dibuix()).not.toEqual(abans)
})

/** Des de la llista, obre un xat nou i envia un missatge. */
async function enviaEnUnXatNou(u: ReturnType<typeof userEvent.setup>, missatge: string) {
  await u.press(await screen.findByRole('button', { name: 'Xat nou' }))
  await u.type(await screen.findByLabelText('Missatge'), missatge)
  await u.press(screen.getByRole('button', { name: 'Envia' }))
}

test('un enllaç invàlid es rebutja', async () => {
  const u = await obre('/xat')
  await enviaEnUnXatNou(u, 'https://example.com/a')
  expect(screen.getByText(/ha d’incloure un enllaç/)).toBeOnTheScreen()
  expect(enviaments).toHaveLength(0)
})

test('un enviament passa per tots els estats, queda a la llista de xats i apareix al Menú', async () => {
  const u = await obre('/xat')
  await enviaEnUnXatNou(u, 'És veritat? https://instagram.com/reel/x')
  expect(await screen.findByText('Enviat')).toBeOnTheScreen()
  // El missatge es veu al mateix xat i la caixa queda buida.
  expect(screen.getByText('https://instagram.com/reel/x')).toBeOnTheScreen()
  expect(screen.getByLabelText('Missatge').props.value).toBe('')
  expect(enviaments[0]).toMatchObject({ enllac: 'https://instagram.com/reel/x', comentari: 'És veritat?' })
  avanca()
  expect(await screen.findByText('En revisió', {}, { timeout: 4000 })).toBeOnTheScreen()
  avanca()
  expect(await screen.findByText('Revisat', {}, { timeout: 4000 })).toBeOnTheScreen()
  await u.press(screen.getByRole('button', { name: 'Tanca' }))
  expect(await screen.findByRole('button', { name: /Obre el xat: Afirmació nou/ })).toBeOnTheScreen()
  await u.press(screen.getByRole('button', { name: /^Menú/ }))
  expect(await screen.findByText('Afirmació nou')).toBeOnTheScreen()
}, 30000)
