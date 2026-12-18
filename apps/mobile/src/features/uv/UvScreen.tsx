import { router } from 'expo-router'
import { Text, View } from 'react-native'
import { Pantalla } from '../../components/Pantalla'
import { Carregant, ui } from '../../components/ui'
import { t } from '../../i18n'
import { colors } from '../../theme'
import { useSensor } from './sensor'

const nivell = (uv: number) => t.uv.nivells[uv < 3 ? 0 : uv < 6 ? 1 : uv < 8 ? 2 : uv < 11 ? 3 : 4]!

function Barres({ dades }: { dades: { etiqueta: string; valor: number }[] }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 3 }}>
      {dades.map((d) => (
        <View
          key={d.etiqueta}
          accessible
          accessibilityLabel={t.uv.barra(d.etiqueta, d.valor)}
          style={{ flex: 1, alignItems: 'center' }}
        >
          <Text style={[ui.petit, { fontSize: 11 }]}>{d.valor}</Text>
          <View style={{ width: '100%', height: 4 + d.valor * 9, backgroundColor: colors.marca, borderRadius: 2 }} />
          <Text style={[ui.petit, { fontSize: 11 }]}>{d.etiqueta}</Text>
        </View>
      ))}
    </View>
  )
}

export function UvScreen() {
  const { sensor, lectura } = useSensor()
  const avui = sensor.avui()
  const fins = lectura?.hora.getHours() ?? 0
  const acumulat = avui.filter((x) => x.hora <= fins).reduce((s, x) => s + x.uv, 0)
  return (
    <Pantalla titol={t.uv.titol} marge tanca={() => (router.canGoBack() ? router.back() : router.replace('/perfil'))}>
      {!lectura ? (
        <Carregant />
      ) : (
        <View style={ui.avis}>
          <Text style={ui.petit}>{t.uv.ara}</Text>
          <Text style={[ui.subtitol, { fontSize: 48 }]}>{lectura.uv}</Text>
          <Text style={ui.negreta}>{nivell(lectura.uv)}</Text>
          {lectura.uv >= 3 && <Text style={ui.text}>{t.mapa.protegeix}</Text>}
          <Text style={ui.petit}>
            {t.uv.bateria}: {lectura.bateria}% · {t.uv.connexio}:{' '}
            {lectura.connectat ? t.uv.connectat : t.uv.desconnectat}
          </Text>
          <Text style={ui.petit}>
            {t.uv.lectura}: {lectura.hora.toLocaleTimeString('ca')}
          </Text>
        </View>
      )}
      <Text style={ui.negreta}>{t.uv.dia}</Text>
      <Barres dades={avui.map((x) => ({ etiqueta: String(x.hora), valor: x.uv }))} />
      <Text style={ui.negreta}>{t.uv.acumulada}</Text>
      <Text style={ui.text}>
        {acumulat} {t.uv.unitats}
      </Text>
      <Text style={ui.negreta}>{t.uv.historial}</Text>
      <Barres dades={sensor.historial().map((d) => ({ etiqueta: t.uv.dies[d.data.getDay()]!, valor: d.maxim }))} />
    </Pantalla>
  )
}
