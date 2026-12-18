import Ionicons from '@expo/vector-icons/Ionicons'
import { router } from 'expo-router'
import { Alert, Pressable, Text, View } from 'react-native'
import { Pantalla } from '../../components/Pantalla'
import { Boto, ui } from '../../components/ui'
import { t } from '../../i18n'
import { colors } from '../../theme'
import { fototip, PREGUNTES, text } from '../onboarding/preguntes'
import { usePerfil } from './store'

export function PerfilScreen() {
  const perfil = usePerfil((s) => s.perfil)
  const esborra = usePerfil((s) => s.esborra)
  if (!perfil) return null
  const f = fototip(perfil)
  const confirma = () =>
    Alert.alert(t.perfil.confirmaTitol, t.perfil.confirma, [
      { text: t.cancella, style: 'cancel' },
      { text: t.perfil.esborraSi, style: 'destructive', onPress: esborra },
    ])
  return (
    <Pantalla titol={t.perfil.titol} dalt>
      <View style={ui.targeta}>
        <Text style={ui.subtitol}>{String(perfil.nom)}</Text>
        <Text style={ui.negreta}>{f ? t.test.fototip(f) : t.test.fototipDesconegut}</Text>
        <Text style={ui.petit}>{t.test.orientatiu}</Text>
      </View>
      <Text style={ui.subtitol}>{t.perfil.uv}</Text>
      <Boto text={t.perfil.obreUv} onPress={() => router.push('/uv')} />
      <Text style={ui.subtitol}>{t.perfil.respostes}</Text>
      {PREGUNTES.map(({ id }) => (
        <Pressable
          key={id}
          accessibilityRole="button"
          accessibilityLabel={t.perfil.edita(t.preguntes[id].titol)}
          accessibilityValue={{ text: text(id, perfil[id]) }}
          onPress={() => router.push(`/editar/${id}`)}
          style={[ui.targeta, { flexDirection: 'row', alignItems: 'center' }]}
        >
          <View style={{ flex: 1 }}>
            <Text style={ui.petit}>{t.preguntes[id].titol}</Text>
            <Text style={ui.text}>{text(id, perfil[id])}</Text>
          </View>
          <Ionicons name="create-outline" size={22} color={colors.marca} />
        </Pressable>
      ))}
      <Boto text={t.perfil.esborra} secundari onPress={confirma} />
    </Pantalla>
  )
}
