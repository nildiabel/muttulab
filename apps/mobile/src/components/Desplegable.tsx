import Ionicons from '@expo/vector-icons/Ionicons'
import { useState } from 'react'
import { Animated, Modal, Pressable, ScrollView, StyleSheet, Text, View, type ViewStyle } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { t } from '../i18n'
import { colors, fonts } from '../theme'
import { Opcio } from './ui'

/** Botó en forma de píndola que obre les opcions en un full des de baix. */
export function Desplegable<V extends string>({
  titol,
  valor,
  opcions,
  canvia,
  style,
}: {
  titol: string
  valor: V
  opcions: readonly { valor: V; text: string }[]
  canvia: (v: V) => void
  style?: ViewStyle
}) {
  const [obert, setObert] = useState(false)
  const [puja] = useState(() => new Animated.Value(0))
  const obre = () => {
    puja.setValue(0)
    setObert(true)
    Animated.timing(puja, { toValue: 1, duration: 220, useNativeDriver: true }).start()
  }
  const { bottom } = useSafeAreaInsets()
  const text = opcions.find((o) => o.valor === valor)?.text ?? ''
  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${titol}: ${text}`}
        accessibilityState={{ expanded: obert }}
        onPress={obre}
        style={[s.pindola, style]}
      >
        <Text style={s.text} numberOfLines={1}>
          {text}
        </Text>
        <Ionicons name="chevron-down" size={16} color={colors.tinta} />
      </Pressable>
      <Modal visible={obert} transparent animationType="fade" onRequestClose={() => setObert(false)}>
        <Pressable style={s.ombra} accessibilityLabel={t.menu.tanca} onPress={() => setObert(false)} />
        <Animated.View
          style={[
            s.full,
            { paddingBottom: bottom + 12 },
            { transform: [{ translateY: puja.interpolate({ inputRange: [0, 1], outputRange: [80, 0] }) }] },
          ]}
        >
          <View style={s.nansa} />
          <Text style={s.titol} accessibilityRole="header">
            {titol}
          </Text>
          <ScrollView contentContainerStyle={{ gap: 8 }}>
            {opcions.map((o) => (
              <Opcio
                key={o.valor}
                text={o.text}
                triada={o.valor === valor}
                onPress={() => {
                  canvia(o.valor)
                  setObert(false)
                }}
              />
            ))}
          </ScrollView>
        </Animated.View>
      </Modal>
    </>
  )
}

const s = StyleSheet.create({
  pindola: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    minHeight: 40,
    paddingHorizontal: 14,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: colors.vora,
    backgroundColor: colors.paper,
  },
  text: { flexShrink: 1, fontFamily: fonts.negreta, fontSize: 15, color: colors.tinta },
  ombra: { ...StyleSheet.absoluteFill, backgroundColor: '#3d1c0833' },
  full: {
    marginTop: 'auto',
    maxHeight: '70%',
    backgroundColor: colors.paper,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingHorizontal: 16,
    paddingTop: 8,
    gap: 10,
  },
  nansa: { alignSelf: 'center', width: 40, height: 5, borderRadius: 3, backgroundColor: colors.vora },
  titol: { fontFamily: fonts.titol, fontSize: 20, color: colors.tinta },
})
