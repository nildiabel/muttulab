import Ionicons from '@expo/vector-icons/Ionicons'
import type { Plataforma, Post, Veredicte } from '@muttulab/api/models'
import { router } from 'expo-router'
import { useState, type ComponentProps } from 'react'
import { FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native'
import { usePosts } from '../../api/client'
import { Desplegable } from '../../components/Desplegable'
import { Carregant, ErrorApi, Segell, ui } from '../../components/ui'
import { t } from '../../i18n'
import { colors } from '../../theme'

type Icona = ComponentProps<typeof Ionicons>['name']
const ICONES: Record<Post['miniatura'], Icona> = {
  crema: 'color-fill-outline',
  sol: 'sunny-outline',
  gota: 'water-outline',
  fulla: 'leaf-outline',
  capsula: 'medkit-outline',
  nuvol: 'cloudy-outline',
  gorra: 'shield-outline',
  ulleres: 'glasses-outline',
  mirall: 'person-circle-outline',
  rellotge: 'alarm-outline',
}
const LOGOS: Record<Plataforma, Icona> = { instagram: 'logo-instagram', tiktok: 'logo-tiktok', x: 'logo-x' }

type FiltrePlataforma = Plataforma | 'tots'
type FiltreVeredicte = Veredicte | 'totes'
const PLATAFORMES = [
  { valor: 'tots' as const, text: t.menu.totesPlataformes },
  ...(Object.keys(t.menu.plataformes) as Plataforma[]).map((p) => ({ valor: p, text: t.menu.plataformes[p] })),
]
const VEREDICTES = [
  { valor: 'totes' as const, text: t.menu.totsVeredictes },
  { valor: 'certificat' as const, text: t.menu.certificat },
  { valor: 'no-certificat' as const, text: t.menu.noCertificat },
]

export function filtra(posts: Post[], plataforma: FiltrePlataforma, veredicte: FiltreVeredicte) {
  return posts.filter(
    (p) =>
      (plataforma === 'tots' || p.plataforma === plataforma) && (veredicte === 'totes' || p.veredicte === veredicte),
  )
}

function Publicacio({ p }: { p: Post }) {
  const veredicte = p.veredicte === 'certificat' ? t.menu.certificat : t.menu.noCertificat
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={t.menu.veure(p.afirmacio)}
      accessibilityValue={{ text: veredicte }}
      onPress={() => router.push(`/post/${p.id}`)}
    >
      <View style={s.cap}>
        <View style={s.avatar}>
          <Ionicons name={LOGOS[p.plataforma]} size={18} color={colors.marca} />
        </View>
        <View>
          <Text style={ui.negreta}>{t.menu.plataformes[p.plataforma]}</Text>
          <Text style={ui.petit}>{new Date(p.data).toLocaleDateString('ca', { day: 'numeric', month: 'long' })}</Text>
        </View>
      </View>
      <View style={s.imatge}>
        <Ionicons name={ICONES[p.miniatura]} size={120} color={colors.marca} />
      </View>
      <View style={s.peu}>
        <View style={s.filaPeu}>
          <Segell certificat={p.veredicte === 'certificat'} />
          <Text style={s.enllac}>{t.menu.veureAnalisi}</Text>
        </View>
        <Text style={ui.negreta}>{p.afirmacio}</Text>
        <Text style={ui.text}>{p.text}</Text>
      </View>
    </Pressable>
  )
}

export function MenuScreen() {
  const { data, isPending, isError, refetch, isRefetching } = usePosts()
  const [plataforma, setPlataforma] = useState<FiltrePlataforma>('tots')
  const [veredicte, setVeredicte] = useState<FiltreVeredicte>('totes')

  const capcalera = (
    <View style={s.filtres}>
      <View style={ui.fila}>
        <Desplegable titol={t.menu.filtrePlataforma} valor={plataforma} opcions={PLATAFORMES} canvia={setPlataforma} />
        <Desplegable titol={t.menu.filtreVeredicte} valor={veredicte} opcions={VEREDICTES} canvia={setVeredicte} />
      </View>
      <Text style={ui.petit}>{t.menu.avis}</Text>
      {isPending && <Carregant />}
      {isError && <ErrorApi reintenta={() => void refetch()} />}
    </View>
  )

  return (
    <FlatList
      style={{ backgroundColor: colors.paper }}
      contentContainerStyle={{ paddingBottom: 16 }}
      data={data ? filtra(data, plataforma, veredicte) : []}
      keyExtractor={(p) => p.id}
      initialNumToRender={20}
      ListHeaderComponent={capcalera}
      ListEmptyComponent={data ? <Text style={[ui.text, { padding: 16 }]}>{t.menu.buit}</Text> : undefined}
      ItemSeparatorComponent={() => <View style={{ height: 14 }} />}
      refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={() => void refetch()} />}
      renderItem={({ item }) => <Publicacio p={item} />}
    />
  )
}

const s = StyleSheet.create({
  filtres: { paddingHorizontal: 12, paddingVertical: 10, gap: 8 },
  cap: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 12, paddingVertical: 10 },
  avatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 2,
    borderColor: colors.sol,
    alignItems: 'center',
    justifyContent: 'center',
  },
  imatge: {
    width: '100%',
    aspectRatio: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.fons,
  },
  peu: { paddingHorizontal: 12, paddingTop: 10, gap: 6 },
  filaPeu: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  enllac: { fontSize: 14, fontWeight: '700', color: colors.marca },
})
