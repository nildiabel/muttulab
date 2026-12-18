import Ionicons from '@expo/vector-icons/Ionicons'
import { analitzaEnllac } from '@muttulab/api/enllac'
import { router, useLocalSearchParams } from 'expo-router'
import { useRef, useState, type ComponentRef } from 'react'
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useEnvia, useEnviaments } from '../../api/client'
import { Boto, Camp, Creueta, ErrorApi, Segell, ui } from '../../components/ui'
import { t } from '../../i18n'
import { colors } from '../../theme'
import { agrupa, horaDe, titolDe } from './converses'

const ICONA_ESTAT = { enviat: 'checkmark', 'en-revisio': 'time-outline', revisat: 'checkmark-done' } as const

/** Separa l'enllaç de la resta del missatge. */
export function llegeix(missatge: string) {
  const enllac = /https?:\/\/\S+/.exec(missatge)?.[0] ?? ''
  return { enllac, comentari: missatge.replace(enllac, '').trim() }
}

export function ConversaScreen() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const { data, isError, refetch } = useEnviaments()
  const envia = useEnvia()
  const [missatge, setMissatge] = useState('')
  const [invalid, setInvalid] = useState(false)
  const { top, bottom } = useSafeAreaInsets()
  const llista = useRef<ComponentRef<typeof ScrollView>>(null)
  // En un xat nou ens quedem a la mateixa pantalla: canviar de pantalla en enviar fa un salt.
  const [creada, setCreada] = useState<string>()
  const conversa = data ? agrupa(data).find((c) => c.id === (creada ?? id)) : undefined

  const prem = () => {
    const { enllac, comentari } = llegeix(missatge)
    if (!analitzaEnllac(enllac)) return setInvalid(true)
    const text = missatge
    setMissatge('')
    envia.mutate(
      { enllac, comentari, conversa: conversa?.id },
      { onSuccess: (e) => setCreada(e.conversa), onError: () => setMissatge(text) },
    )
  }

  return (
    <KeyboardAvoidingView style={s.fons} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <View style={[s.cap, { paddingTop: top + 8 }]}>
        <View style={s.avatar}>
          <Ionicons name="medkit-outline" size={20} color={colors.marca} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={ui.negreta} numberOfLines={1} accessibilityRole="header">
            {conversa ? titolDe(conversa) : t.xat.conversa}
          </Text>
          <Text style={ui.petit} numberOfLines={1}>
            {t.xat.equip}
          </Text>
        </View>
        <Creueta onPress={() => (router.canGoBack() ? router.back() : router.replace('/xat'))} />
      </View>

      <ScrollView
        ref={llista}
        style={{ flex: 1 }}
        contentContainerStyle={{ padding: 12, gap: 8 }}
        keyboardShouldPersistTaps="handled"
        onContentSizeChange={() => llista.current?.scrollToEnd()}
      >
        <Text style={s.avis}>{t.xat.avis}</Text>
        {isError && <ErrorApi reintenta={() => void refetch()} />}
        <View style={[s.bombolla, s.seva]}>
          <Text style={ui.text}>{t.xat.benvinguda}</Text>
        </View>
        {conversa?.missatges.map((e) => (
          <View key={e.id} style={{ gap: 8 }}>
            <View style={[s.bombolla, s.meva]}>
              <Text style={[ui.text, { textDecorationLine: 'underline' }]}>{e.enllac}</Text>
              {!!e.comentari && <Text style={ui.text}>{e.comentari}</Text>}
              <View style={s.estat} accessibilityLiveRegion="polite">
                <Text style={ui.petit}>{horaDe(e.creat)}</Text>
                <Ionicons name={ICONA_ESTAT[e.estat]} size={16} color={colors.marca} />
                <Text style={ui.petit}>{t.xat.estats[e.estat]}</Text>
              </View>
            </View>
            {e.resposta && (
              <View style={[s.bombolla, s.seva]}>
                <Text style={ui.negreta}>{e.resposta.afirmacio}</Text>
                <Segell certificat={e.resposta.veredicte === 'certificat'} />
                <Text style={ui.text}>{e.resposta.explicacio}</Text>
                <Text style={ui.petit}>{t.xat.casFictici}</Text>
                <Boto text={t.xat.veureMenu} secundari onPress={() => router.push(`/post/${e.resposta!.postId}`)} />
              </View>
            )}
          </View>
        ))}
        {envia.isPending && (
          <View style={[s.bombolla, s.meva]}>
            <Text style={[ui.text, { textDecorationLine: 'underline' }]}>{envia.variables.enllac}</Text>
            {!!envia.variables.comentari && <Text style={ui.text}>{envia.variables.comentari}</Text>}
            <View style={s.estat}>
              <Ionicons name="time-outline" size={16} color={colors.marca} />
              <Text style={ui.petit}>{t.xat.enviant}</Text>
            </View>
          </View>
        )}
      </ScrollView>

      {invalid && (
        <Text style={s.error} accessibilityRole="alert">
          {t.xat.enllacNoValid}
        </Text>
      )}
      {envia.isError && <Text style={s.error}>{t.xat.errorEnvia}</Text>}
      <View style={[s.barra, { paddingBottom: bottom + 8 }]}>
        <Camp
          accessibilityLabel={t.xat.missatge}
          placeholder={t.xat.escriu}
          value={missatge}
          onChangeText={(v) => {
            setMissatge(v)
            setInvalid(false)
          }}
          autoCapitalize="none"
          multiline
          maxLength={900}
          style={s.camp}
        />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t.xat.envia}
          disabled={envia.isPending || !missatge.trim()}
          onPress={prem}
          style={[s.envia, !missatge.trim() && { opacity: 0.5 }]}
        >
          <Ionicons name="send" size={20} color={colors.paper} />
        </Pressable>
      </View>
    </KeyboardAvoidingView>
  )
}

const s = StyleSheet.create({
  fons: { flex: 1, backgroundColor: colors.paper },
  cap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 12,
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: colors.vora,
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.fons,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avis: { alignSelf: 'center', textAlign: 'center', fontSize: 13, color: colors.suau, paddingHorizontal: 20 },
  bombolla: { maxWidth: '85%', borderRadius: 16, padding: 10, gap: 6 },
  meva: { alignSelf: 'flex-end', backgroundColor: colors.solClar, borderBottomRightRadius: 4 },
  seva: { alignSelf: 'flex-start', backgroundColor: colors.fons, borderBottomLeftRadius: 4 },
  estat: { flexDirection: 'row', alignSelf: 'flex-end', alignItems: 'center', gap: 4 },
  error: { paddingHorizontal: 14, paddingTop: 6, color: colors.error, fontSize: 14 },
  barra: { flexDirection: 'row', alignItems: 'flex-end', gap: 8, paddingHorizontal: 10, paddingTop: 8 },
  camp: { flex: 1, maxHeight: 120, borderRadius: 24, paddingHorizontal: 16 },
  envia: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: colors.marca,
    alignItems: 'center',
    justifyContent: 'center',
  },
})
