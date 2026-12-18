import { router } from 'expo-router'
import { useState } from 'react'
import { Text, View } from 'react-native'
import { Pantalla } from '../../components/Pantalla'
import { Boto, Opcio, ui } from '../../components/ui'
import { t } from '../../i18n'
import { colors } from '../../theme'
import { usePerfil } from '../profile/store'
import { CampPregunta } from './CampPregunta'
import { PREGUNTES, type Respostes } from './preguntes'

export function TestScreen() {
  const desa = usePerfil((s) => s.desa)
  const [pas, setPas] = useState(-1)
  const [accepta, setAccepta] = useState(false)
  const [respostes, setRespostes] = useState<Respostes>({})

  if (pas < 0)
    return (
      <Pantalla titol={t.test.benvinguda} marge>
        <Text style={ui.text}>{t.test.intro}</Text>
        <Text style={ui.text}>{t.test.noMetge}</Text>
        <Opcio text={t.test.consentiment} multiple triada={accepta} onPress={() => setAccepta(!accepta)} />
        <Boto text={t.test.comenca} desactivat={!accepta} onPress={() => setPas(0)} />
      </Pantalla>
    )

  const pregunta = PREGUNTES[pas]!
  const valor = respostes[pregunta.id]
  const falta = pregunta.obligatoria && !String(valor ?? '').trim()
  const ultima = pas === PREGUNTES.length - 1
  const endavant = () => {
    if (!ultima) return setPas(pas + 1)
    desa({ ...respostes, nom: String(respostes.nom).trim() })
    router.replace('/presentacio')
  }
  const progres = t.test.progres(pas + 1, PREGUNTES.length)

  return (
    <Pantalla titol={t.preguntes[pregunta.id].titol} marge>
      <View
        accessible
        accessibilityRole="progressbar"
        accessibilityLabel={progres}
        accessibilityValue={{ min: 0, max: PREGUNTES.length, now: pas + 1 }}
      >
        <Text style={ui.petit}>{progres}</Text>
        <View style={{ height: 8, borderRadius: 4, backgroundColor: colors.vora }}>
          <View
            style={{
              height: 8,
              borderRadius: 4,
              backgroundColor: colors.marca,
              width: `${((pas + 1) / PREGUNTES.length) * 100}%`,
            }}
          />
        </View>
      </View>
      <CampPregunta
        key={pregunta.id}
        pregunta={pregunta}
        valor={valor}
        canvia={(v) => setRespostes({ ...respostes, [pregunta.id]: v })}
      />
      {falta && <Text style={ui.petit}>{t.test.obligatori}</Text>}
      <Boto text={ultima ? t.test.acaba : t.continua} desactivat={falta} onPress={endavant} />
      <Boto text={t.enrere} secundari onPress={() => setPas(pas - 1)} />
    </Pantalla>
  )
}
