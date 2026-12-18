import { Redirect, router } from 'expo-router'
import { Text, View } from 'react-native'
import { Pantalla } from '../../components/Pantalla'
import { Boto, ui } from '../../components/ui'
import { t } from '../../i18n'
import { usePerfil } from '../profile/store'
import { fototip, text, type Id } from './preguntes'

const RESUM: Id[] = ['tipusPell', 'crema', 'bronzeja', 'alergies', 'afeccions', 'pigues']

export function PresentacioScreen() {
  const perfil = usePerfil((s) => s.perfil)
  if (!perfil) return <Redirect href="/benvinguda" />
  const f = fototip(perfil)
  return (
    <Pantalla titol={t.test.presentacio(String(perfil.nom))} marge>
      <Text style={ui.subtitol}>{t.test.resum}</Text>
      <View style={ui.targeta}>
        <Text style={ui.negreta}>{f ? t.test.fototip(f) : t.test.fototipDesconegut}</Text>
        <Text style={ui.petit}>{t.test.orientatiu}</Text>
      </View>
      {RESUM.map((id) => (
        <View key={id}>
          <Text style={ui.petit}>{t.preguntes[id].titol}</Text>
          <Text style={ui.text}>{text(id, perfil[id])}</Text>
        </View>
      ))}
      <Boto text={t.test.entra} onPress={() => router.replace('/')} />
    </Pantalla>
  )
}
