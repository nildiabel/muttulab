import Ionicons from '@expo/vector-icons/Ionicons'
import { router } from 'expo-router'
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useEnviaments } from '../../api/client'
import { Carregant, ErrorApi, ui } from '../../components/ui'
import { t } from '../../i18n'
import { colors, fonts } from '../../theme'
import { agrupa, horaDe, titolDe } from './converses'

/** Llista de converses, com en una app de missatgeria. */
export function XatScreen() {
  const { data, isPending, isError, refetch } = useEnviaments()
  const { top } = useSafeAreaInsets()
  return (
    <View style={{ flex: 1, backgroundColor: colors.paper, paddingTop: top }}>
      <FlatList
        data={data ? agrupa(data) : []}
        keyExtractor={(c) => c.id}
        contentContainerStyle={{ paddingBottom: 90 }}
        ListHeaderComponent={
          <View style={s.cap}>
            <Text style={s.titol} accessibilityRole="header">
              {t.xat.titol}
            </Text>
            {isPending && <Carregant />}
            {isError && <ErrorApi reintenta={() => void refetch()} />}
          </View>
        }
        ListEmptyComponent={data ? <Text style={[ui.text, { padding: 16 }]}>{t.xat.buit}</Text> : undefined}
        renderItem={({ item: c }) => {
          const ultim = c.missatges[c.missatges.length - 1]!
          return (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t.xat.obre(titolDe(c))}
              onPress={() => router.push(`/xat/${c.id}`)}
              style={({ pressed }) => [s.fila, pressed && { backgroundColor: colors.fons }]}
            >
              <View style={s.avatar}>
                <Ionicons name="medkit-outline" size={24} color={colors.marca} />
              </View>
              <View style={s.text}>
                <View style={s.linia}>
                  <Text style={[ui.negreta, { flex: 1 }]} numberOfLines={1}>
                    {titolDe(c)}
                  </Text>
                  <Text style={ui.petit}>{horaDe(ultim.creat)}</Text>
                </View>
                <Text style={ui.petit} numberOfLines={1}>
                  {t.xat.estats[ultim.estat]} · {ultim.resposta?.explicacio ?? ultim.enllac}
                </Text>
              </View>
            </Pressable>
          )
        }}
      />
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t.xat.nou}
        onPress={() => router.push('/xat/nou')}
        style={s.nou}
      >
        <Ionicons name="create-outline" size={26} color={colors.paper} />
      </Pressable>
    </View>
  )
}

const s = StyleSheet.create({
  cap: { paddingHorizontal: 16, paddingVertical: 10, gap: 8 },
  titol: { fontFamily: fonts.titol, fontSize: 28, color: colors.tinta },
  fila: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16 },
  avatar: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: colors.fons,
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: { flex: 1, paddingVertical: 14, gap: 2, borderBottomWidth: 1, borderBottomColor: colors.vora },
  linia: { flexDirection: 'row', alignItems: 'baseline', gap: 8 },
  nou: {
    position: 'absolute',
    right: 18,
    bottom: 18,
    width: 58,
    height: 58,
    borderRadius: 29,
    backgroundColor: colors.marca,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 4,
    shadowOpacity: 0.2,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 3 },
  },
})
