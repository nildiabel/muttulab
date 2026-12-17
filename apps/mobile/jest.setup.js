/* global jest */
/* eslint-disable react/display-name */
jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
)
jest.mock('expo-font', () => ({ ...jest.requireActual('expo-font'), useFonts: () => [true, null] }))
jest.mock('react-native-maps', () => {
  const { View } = require('react-native')
  const Falso = ({ children, ...p }) => <View {...p}>{children}</View>
  const Linia = ({ coordinates, lineDashPattern }) => (
    <View testID="linia" accessibilityHint={JSON.stringify([coordinates, !!lineDashPattern])} />
  )
  const React = require('react')
  const Mapa = React.forwardRef(({ children }, ref) => {
    React.useImperativeHandle(ref, () => ({ fitToCoordinates: () => {} }))
    return <View>{children}</View>
  })
  return { __esModule: true, default: Mapa, Marker: Falso, Polyline: Linia }
})
