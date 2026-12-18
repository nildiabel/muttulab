import Ionicons from '@expo/vector-icons/Ionicons'
import type { ReactNode } from 'react'
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
  type TextInputProps,
  type ViewStyle,
} from 'react-native'
import { t } from '../i18n'
import { colors, fonts } from '../theme'

export function Boto({
  text,
  onPress,
  secundari,
  desactivat,
}: {
  text: string
  onPress: () => void
  secundari?: boolean
  desactivat?: boolean
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: !!desactivat }}
      disabled={desactivat}
      onPress={onPress}
      style={[ui.boto, secundari && ui.botoSecundari, desactivat && ui.apagat]}
    >
      <Text style={[ui.botoText, secundari && ui.botoTextSecundari]}>{text}</Text>
    </Pressable>
  )
}

/** Opció triable. La selecció es veu amb la icona i la vora, no només amb el color. */
export function Opcio({
  text,
  triada,
  multiple,
  compacta,
  onPress,
}: {
  text: string
  triada: boolean
  multiple?: boolean
  compacta?: boolean
  onPress: () => void
}) {
  const icona = multiple ? (triada ? 'checkbox' : 'square-outline') : triada ? 'radio-button-on' : 'radio-button-off'
  return (
    <Pressable
      accessibilityRole={multiple ? 'checkbox' : 'radio'}
      accessibilityState={{ checked: triada }}
      accessibilityLabel={text}
      onPress={onPress}
      style={[ui.opcio, compacta && ui.compacta, triada && ui.triada]}
    >
      <Ionicons name={icona} size={compacta ? 18 : 22} color={colors.marca} />
      <Text style={ui.opcioText}>{text}</Text>
    </Pressable>
  )
}

export function Camp(props: TextInputProps & { accessibilityLabel: string }) {
  return <TextInput placeholderTextColor={colors.suau} {...props} style={[ui.camp, props.style]} />
}

export function Avis({ children }: { children: ReactNode }) {
  return (
    <View style={ui.avis} accessibilityRole="alert">
      {children}
    </View>
  )
}

export function Creueta({ onPress, style }: { onPress: () => void; style?: ViewStyle }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={t.menu.tanca}
      hitSlop={8}
      onPress={onPress}
      style={[ui.creueta, style]}
    >
      <Ionicons name="close" size={24} color={colors.marca} />
    </Pressable>
  )
}

export function Carregant() {
  return (
    <View accessible accessibilityLabel={t.carregant} style={{ padding: 24 }}>
      <ActivityIndicator size="large" color={colors.marca} />
    </View>
  )
}

export function ErrorApi({ reintenta }: { reintenta: () => void }) {
  return (
    <Avis>
      <Text style={ui.text}>{t.error}</Text>
      <Boto text={t.reintenta} onPress={reintenta} />
    </Avis>
  )
}

export function Segell({ certificat }: { certificat: boolean }) {
  return (
    <View style={ui.segell}>
      <Ionicons
        name={certificat ? 'checkmark-circle' : 'close-circle'}
        size={20}
        color={certificat ? colors.marca : colors.error}
      />
      <Text style={ui.segellText}>{certificat ? t.menu.certificat : t.menu.noCertificat}</Text>
    </View>
  )
}

export const ui = StyleSheet.create({
  text: { fontFamily: fonts.cos, fontSize: 17, lineHeight: 24, color: colors.tinta },
  petit: { fontFamily: fonts.cos, fontSize: 14, lineHeight: 20, color: colors.suau },
  negreta: { fontFamily: fonts.negreta, fontSize: 17, lineHeight: 23, color: colors.tinta },
  subtitol: { fontFamily: fonts.titol, fontSize: 20, color: colors.tinta },
  fila: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  targeta: { backgroundColor: colors.fons, borderRadius: 10, padding: 14, gap: 8 },
  boto: {
    minHeight: 46,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: colors.marca,
    backgroundColor: colors.marca,
  },
  botoSecundari: { backgroundColor: colors.paper },
  apagat: { opacity: 0.5 },
  creueta: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.fons,
  },
  botoText: { color: colors.paper, fontFamily: fonts.negreta, fontSize: 16 },
  botoTextSecundari: { color: colors.marca },
  opcio: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    minHeight: 48,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderWidth: 1.5,
    borderColor: colors.vora,
    borderRadius: 8,
  },
  compacta: { minHeight: 44, paddingHorizontal: 10, gap: 6 },
  triada: { borderColor: colors.marca, backgroundColor: colors.fons, borderWidth: 2.5 },
  opcioText: { fontFamily: fonts.cos, fontSize: 16, color: colors.tinta, flexShrink: 1 },
  camp: {
    minHeight: 48,
    borderWidth: 1.5,
    borderColor: colors.suau,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontFamily: fonts.cos,
    fontSize: 17,
    color: colors.tinta,
  },
  avis: { backgroundColor: colors.solClar, borderRadius: 8, padding: 12, gap: 10 },
  segell: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  segellText: { fontFamily: fonts.negreta, fontSize: 15, color: colors.tinta },
})
