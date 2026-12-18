import Ionicons from '@expo/vector-icons/Ionicons'
import type { RutaSimulada, Trajecte } from '@muttulab/api/models'
import { useEffect, useRef, useState } from 'react'
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native'
import MapView, { Marker, Polyline } from 'react-native-maps'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useRutes } from '../../api/client'
import { Desplegable } from '../../components/Desplegable'
import { Carregant, ErrorApi, ui } from '../../components/ui'
import { t } from '../../i18n'
import { colors, fonts } from '../../theme'

type Franja = keyof Trajecte['franges']
type Quina = 'curta' | 'ombra'
const coord = ([longitude, latitude]: [number, number]) => ({ latitude, longitude })
const franjaActual = (h = new Date().getHours()): Franja => (h < 12 ? 'mati' : h < 16 ? 'migdia' : 'tarda')
const km = (m: number) => (m / 1000).toFixed(1).replace('.', ',')

/** Opció d'un selector en forma de segment o de targeta. */
function Tria({
  etiqueta,
  triada,
  onPress,
  children,
  estil,
}: {
  etiqueta: string
  triada: boolean
  onPress: () => void
  children: React.ReactNode
  estil: object
}) {
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ checked: triada }}
      accessibilityLabel={etiqueta}
      onPress={onPress}
      style={[estil, triada && s.triada]}
    >
      {children}
    </Pressable>
  )
}

export function MapaScreen() {
  const { data, isPending, isError, refetch } = useRutes()
  const [id, setId] = useState<string>()
  const [franja, setFranja] = useState<Franja>(franjaActual)
  const [quina, setQuina] = useState<Quina>('ombra')
  const [obert, setObert] = useState(false)
  const [altPanell, setAltPanell] = useState(220)
  const mapa = useRef<MapView>(null)
  const { top } = useSafeAreaInsets()
  const trajecte = data?.find((x) => x.id === id) ?? data?.[0]
  const dades = trajecte?.franges[franja]
  const triada = dades?.[quina]
  const altra = dades?.[quina === 'ombra' ? 'curta' : 'ombra']

  // El recorregut s'ha de veure sencer entre el desplegable de dalt i el panell de baix.
  const enquadra = () => {
    if (!dades) return
    const punts = [dades.curta, dades.ombra].flatMap((r) => r.trams.flatMap((x) => x.punts.map(coord)))
    mapa.current?.fitToCoordinates(punts, {
      edgePadding: { top: top + 80, right: 50, bottom: altPanell + 30, left: 50 },
    })
  }
  useEffect(enquadra, [trajecte?.id, franja, altPanell]) // eslint-disable-line react-hooks/exhaustive-deps

  if (isPending) return <Carregant />
  if (isError || !trajecte || !dades || !triada || !altra)
    return (
      <View style={{ padding: 16, paddingTop: top + 16 }}>
        <ErrorApi reintenta={() => void refetch()} />
      </View>
    )

  const linia = (r: RutaSimulada) => r.trams.flatMap((x) => x.punts.map(coord))
  const extrems = linia(triada)
  return (
    <View style={{ flex: 1 }}>
      <View style={StyleSheet.absoluteFill} accessibilityLabel={t.mapa.mapaA11y(trajecte.origen, trajecte.desti)}>
        <MapView
          ref={mapa}
          style={StyleSheet.absoluteFill}
          initialRegion={{ latitude: 41.402, longitude: 2.157, latitudeDelta: 0.012, longitudeDelta: 0.012 }}
          onMapReady={enquadra}
          // l'avís legal del mapa ha de quedar visible per sobre del panell
          legalLabelInsets={{ top: 0, left: 0, right: 12, bottom: altPanell }}
          appleLogoInsets={{ top: 0, left: 12, right: 0, bottom: altPanell }}
        >
          <Polyline coordinates={linia(altra)} strokeColor={colors.altraRuta} strokeWidth={3} />
          {triada.trams.map((x, i) => (
            <Polyline
              // iOS no actualitza bé el traç discontinu si es reaprofita la línia
              key={`${trajecte.id}-${franja}-${quina}-${i}`}
              coordinates={x.punts.map(coord)}
              strokeColor={x.sol ? colors.tramSol : colors.tramOmbra}
              strokeWidth={6}
              lineDashPattern={x.sol ? undefined : [8, 6]}
              zIndex={1}
            />
          ))}
          <Marker coordinate={extrems[0]!} title={trajecte.origen} />
          <Marker coordinate={extrems[extrems.length - 1]!} title={trajecte.desti} pinColor={colors.sol} />
        </MapView>
      </View>

      <View style={[s.dalt, { top: top + 8 }]}>
        <Desplegable
          titol={t.mapa.trajecte}
          valor={trajecte.id}
          opcions={data.map((x) => ({ valor: x.id, text: `${x.origen} → ${x.desti}` }))}
          canvia={setId}
          style={s.cercador}
        />
      </View>

      <View style={s.panell} onLayout={(e) => setAltPanell(Math.round(e.nativeEvent.layout.height))}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={obert ? t.mapa.menys : t.mapa.mes}
          accessibilityState={{ expanded: obert }}
          onPress={() => setObert(!obert)}
          style={s.capPanell}
        >
          <View style={s.nansa} />
          <View style={s.filaUv}>
            <Text style={s.uv}>
              {t.mapa.uv}: {dades.uv}
            </Text>
            <Ionicons name={obert ? 'chevron-down' : 'chevron-up'} size={22} color={colors.suau} />
          </View>
        </Pressable>

        <View style={s.segments}>
          {(Object.keys(t.mapa.franges) as Franja[]).map((f) => (
            <Tria
              key={f}
              etiqueta={`${t.mapa.franges[f]} ${trajecte.franges[f].hora}`}
              triada={f === franja}
              onPress={() => setFranja(f)}
              estil={s.segment}
            >
              <Text style={ui.petit}>
                {t.mapa.franges[f]} {trajecte.franges[f].hora}
              </Text>
            </Tria>
          ))}
        </View>

        <View style={s.rutes}>
          {(['ombra', 'curta'] as const).map((q) => {
            const r = dades[q]
            return (
              <Tria
                key={q}
                etiqueta={`${t.mapa[q]}: ${t.mapa.xifres(r.minuts, km(r.metres), r.ombra)}`}
                triada={q === quina}
                onPress={() => setQuina(q)}
                estil={s.ruta}
              >
                <Text style={ui.petit}>{t.mapa[q]}</Text>
                <Text style={s.minuts}>{r.minuts} min</Text>
                <Text style={ui.petit}>
                  {km(r.metres)} km · {t.mapa.pctOmbra(r.ombra)}
                </Text>
              </Tria>
            )
          })}
        </View>

        {obert && (
          <ScrollView style={{ maxHeight: 180 }} contentContainerStyle={{ gap: 8 }}>
            <Text style={ui.petit}>
              {t.mapa.sol} · {t.mapa.tramOmbra} · {t.mapa.altra}
            </Text>
            <View style={ui.avis}>
              <Text style={ui.text}>{dades.uv >= 3 ? t.mapa.protegeix : t.mapa.uvBaix}</Text>
            </View>
          </ScrollView>
        )}
      </View>
    </View>
  )
}

const s = StyleSheet.create({
  dalt: { position: 'absolute', left: 12, right: 12, alignItems: 'center' },
  cercador: {
    minHeight: 48,
    borderRadius: 24,
    paddingHorizontal: 20,
    elevation: 4,
    shadowOpacity: 0.18,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
  },
  panell: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: colors.paper,
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    paddingHorizontal: 14,
    paddingBottom: 12,
    gap: 10,
    elevation: 8,
    shadowOpacity: 0.15,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: -2 },
  },
  capPanell: { paddingTop: 8, gap: 6 },
  nansa: { alignSelf: 'center', width: 40, height: 5, borderRadius: 3, backgroundColor: colors.vora },
  filaUv: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  uv: { fontFamily: fonts.titol, fontSize: 18, color: colors.tinta },
  segments: { flexDirection: 'row', gap: 6 },
  segment: {
    flex: 1,
    minHeight: 40,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 20,
    borderWidth: 1.5,
    borderColor: colors.vora,
  },
  rutes: { flexDirection: 'row', gap: 10 },
  ruta: { flex: 1, padding: 10, borderRadius: 14, borderWidth: 1.5, borderColor: colors.vora },
  minuts: { fontFamily: fonts.titol, fontSize: 22, color: colors.tinta },
  // La selecció es marca amb una vora gruixuda, no només amb el color.
  triada: { borderColor: colors.marca, borderWidth: 3, backgroundColor: colors.fons },
})
