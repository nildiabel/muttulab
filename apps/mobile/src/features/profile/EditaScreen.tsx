import { Redirect, router, useLocalSearchParams } from 'expo-router'
import { useState } from 'react'
import { Pantalla } from '../../components/Pantalla'
import { Boto } from '../../components/ui'
import { t } from '../../i18n'
import { CampPregunta } from '../onboarding/CampPregunta'
import { PREGUNTES, type Resposta } from '../onboarding/preguntes'
import { usePerfil } from './store'

export function EditaScreen() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const { perfil, desa } = usePerfil()
  const pregunta = PREGUNTES.find((p) => p.id === id)
  const [valor, setValor] = useState<Resposta | undefined>(pregunta && perfil?.[pregunta.id])
  if (!perfil || !pregunta) return <Redirect href="/" />
  const tanca = () => (router.canGoBack() ? router.back() : router.replace('/perfil'))
  return (
    <Pantalla titol={t.preguntes[pregunta.id].titol} marge tanca={tanca}>
      <CampPregunta pregunta={pregunta} valor={valor} canvia={setValor} />
      <Boto
        text={t.desa}
        desactivat={pregunta.obligatoria && !String(valor ?? '').trim()}
        onPress={() => {
          desa({ ...perfil, [pregunta.id]: valor })
          tanca()
        }}
      />
    </Pantalla>
  )
}
