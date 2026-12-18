import { StyleSheet, Text, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { t } from '../i18n'
import { colors, fonts } from '../theme'

export function Capcalera() {
  const { top } = useSafeAreaInsets()
  return (
    <View style={[s.capcalera, { paddingTop: top + 8 }]}>
      <Text style={s.titol} accessibilityRole="header">
        {t.app}
      </Text>
    </View>
  )
}

const s = StyleSheet.create({
  capcalera: { backgroundColor: colors.paper, paddingHorizontal: 16, paddingBottom: 4 },
  titol: { color: colors.marca, fontFamily: fonts.titol, fontSize: 28 },
})
