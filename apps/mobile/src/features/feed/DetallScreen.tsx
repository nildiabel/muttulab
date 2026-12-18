import Ionicons from '@expo/vector-icons/Ionicons'
import { router, useLocalSearchParams } from 'expo-router'
import { Text, View } from 'react-native'
import { usePost } from '../../api/client'
import { Pantalla } from '../../components/Pantalla'
import { Carregant, ErrorApi, Segell, ui } from '../../components/ui'
import { t } from '../../i18n'
import { colors } from '../../theme'

export function DetallScreen() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const { data: p, isPending, isError, refetch } = usePost(id)
  return (
    <Pantalla titol={t.menu.detall} marge tanca={() => (router.canGoBack() ? router.back() : router.replace('/'))}>
      {isPending && <Carregant />}
      {isError && <ErrorApi reintenta={() => void refetch()} />}
      {p && (
        <>
          <Text style={ui.subtitol}>{p.afirmacio}</Text>
          <Segell certificat={p.veredicte === 'certificat'} />
          <Text style={ui.negreta}>{t.menu.explicacio}</Text>
          <Text style={ui.text}>{p.explicacio}</Text>
          <Text style={ui.negreta}>{t.menu.criteris}</Text>
          <Text style={ui.petit}>{p.avisCriteris}</Text>
          {p.criteris.map((c) => (
            <View key={c.id} style={{ flexDirection: 'row', gap: 8 }}>
              <Ionicons
                name={c.compleix ? 'checkmark-circle' : 'close-circle'}
                size={22}
                color={c.compleix ? colors.marca : colors.error}
              />
              <View style={{ flex: 1 }}>
                <Text style={ui.text}>{c.titol}</Text>
                <Text style={ui.petit}>
                  {c.compleix ? t.menu.compleix : t.menu.noCompleix}. {c.descripcio}
                </Text>
              </View>
            </View>
          ))}
          <Text style={ui.negreta}>{t.menu.fonts}</Text>
          {p.fonts.map((f) => (
            <Text key={f} style={ui.text}>
              • {f}
            </Text>
          ))}
          <Text style={ui.petit}>
            {t.menu.revisor}: {p.revisor} · {t.menu.data}: {p.data}
          </Text>
          <Text style={ui.petit}>{t.menu.avis}</Text>
        </>
      )}
    </Pantalla>
  )
}
