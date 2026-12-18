import { Creueta } from './ui'
import type { ReactNode } from 'react'
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { colors, fonts } from '../theme'

export function Pantalla({
  titol,
  children,
  marge,
  dalt,
  tanca,
}: {
  titol: string
  children: ReactNode
  /** Per a pantalles sense capçalera. */
  marge?: boolean
  /** Pestanyes sense capçalera: deixa lliure la barra d’estat. */
  dalt?: boolean
  /** Mostra la creueta a dalt a la dreta. */
  tanca?: () => void
}) {
  const { top, bottom } = useSafeAreaInsets()
  return (
    <KeyboardAvoidingView
      style={[s.fons, dalt && { paddingTop: top }]}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[s.contingut, marge && { paddingTop: top + 16, paddingBottom: bottom + 16 }]}
      >
        <Text style={[s.titol, tanca && { marginRight: 48 }]} accessibilityRole="header">
          {titol}
        </Text>
        {children}
      </ScrollView>
      {tanca && <Creueta onPress={tanca} style={{ position: 'absolute', top: top + 10, right: 10 }} />}
    </KeyboardAvoidingView>
  )
}

const s = StyleSheet.create({
  fons: { flex: 1, backgroundColor: colors.paper },
  contingut: { padding: 16, gap: 12 },
  titol: { fontFamily: fonts.titol, fontSize: 28, color: colors.tinta },
})
