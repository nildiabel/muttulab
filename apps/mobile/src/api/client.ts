import type { Enviament, NouEnviament, Post, PostDetall, Trajecte } from '@muttulab/api/models'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import Constants from 'expo-constants'
import { useEffect } from 'react'

/** EXPO_PUBLIC_API_URL mana. Si no hi és, es fa servir /api al mateix servidor d'Expo (port 8081). */
export function urlApi(): string {
  if (process.env.EXPO_PUBLIC_API_URL) return process.env.EXPO_PUBLIC_API_URL
  const host = Constants.expoConfig?.hostUri
  if (!host) return 'http://localhost:4000'
  // A la xarxa local és una IP amb port; un túnel és un domini i només va per HTTPS.
  const local = /^(\d{1,3}(\.\d{1,3}){3}|localhost)(:\d+)?$/.test(host)
  return `${local ? 'http' : 'https'}://${host}/api`
}

export async function demana<T>(cami: string, cos?: unknown): Promise<T> {
  const controlador = new AbortController()
  const temps = setTimeout(() => controlador.abort(), 8000)
  try {
    const r = await fetch(urlApi() + cami, {
      signal: controlador.signal,
      ...(cos !== undefined && {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(cos),
      }),
    })
    if (!r.ok) throw new Error(`HTTP ${r.status}`)
    return (await r.json()) as T
  } finally {
    clearTimeout(temps)
  }
}

export const usePosts = () => useQuery({ queryKey: ['posts'], queryFn: () => demana<Post[]>('/posts') })
export const usePost = (id: string) =>
  useQuery({ queryKey: ['posts', id], queryFn: () => demana<PostDetall>(`/posts/${id}`) })
export const useRutes = () => useQuery({ queryKey: ['rutes'], queryFn: () => demana<Trajecte[]>('/routes') })

/** Mentre hi hagi enviaments sense revisar, pregunta cada segon. */
export function useEnviaments() {
  const client = useQueryClient()
  const consulta = useQuery({
    queryKey: ['enviaments'],
    queryFn: () => demana<Enviament[]>('/submissions'),
    refetchInterval: (q) => (q.state.data?.some((e) => e.estat !== 'revisat') ? 1000 : false),
  })
  const revisats = consulta.data?.filter((e) => e.estat === 'revisat').length ?? 0
  // Una revisió acabada publica una entrada nova al Menú.
  useEffect(() => {
    void client.invalidateQueries({ queryKey: ['posts'] })
  }, [revisats, client])
  return consulta
}

export function useEnvia() {
  const client = useQueryClient()
  return useMutation({
    mutationFn: (e: NouEnviament) => demana<Enviament>('/submissions', e),
    // El missatge entra a la llista tan bon punt l'API respon, sense esperar una altra consulta.
    onSuccess: (nou) => {
      client.setQueryData<Enviament[]>(['enviaments'], (abans = []) => [nou, ...abans.filter((e) => e.id !== nou.id)])
      void client.invalidateQueries({ queryKey: ['enviaments'] })
    },
  })
}
