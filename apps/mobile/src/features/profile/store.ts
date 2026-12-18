import AsyncStorage from '@react-native-async-storage/async-storage'
import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'
import type { Respostes } from '../onboarding/preguntes'

interface Estat {
  /** null fins que s'acaba el test inicial. */
  perfil: Respostes | null
  carregat: boolean
  desa: (perfil: Respostes) => void
  esborra: () => void
}

/** El perfil es desa només al dispositiu: no s'envia mai al backend. */
export const usePerfil = create<Estat>()(
  persist(
    (set) => ({
      perfil: null,
      carregat: false,
      desa: (perfil) => set({ perfil }),
      esborra: () => set({ perfil: null }),
    }),
    {
      name: 'muttulab.perfil',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: ({ perfil }) => ({ perfil }),
      onRehydrateStorage: () => () => usePerfil.setState({ carregat: true }),
    },
  ),
)
