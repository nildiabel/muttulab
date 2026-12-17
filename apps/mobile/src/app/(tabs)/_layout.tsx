import Ionicons from '@expo/vector-icons/Ionicons'
import { Redirect, Tabs } from 'expo-router'
import type { ComponentProps } from 'react'
import { usePerfil } from '../../features/profile/store'
import { Capcalera } from '../../components/Capcalera'
import { t } from '../../i18n'
import { colors } from '../../theme'

const PESTANYES = [
  ['index', t.pestanyes.menu, 'grid-outline'],
  ['mapa', t.pestanyes.mapa, 'map-outline'],
  ['xat', t.pestanyes.xat, 'chatbubble-outline'],
  ['perfil', t.pestanyes.perfil, 'person-outline'],
] as const satisfies readonly [string, string, ComponentProps<typeof Ionicons>['name']][]

export default function Pestanyes() {
  const { carregat, perfil } = usePerfil()
  if (!carregat) return null
  if (!perfil) return <Redirect href="/benvinguda" />
  return (
    <Tabs
      screenOptions={{
        header: () => <Capcalera />,
        tabBarActiveTintColor: colors.marca,
        tabBarInactiveTintColor: colors.suau,
      }}
    >
      {PESTANYES.map(([name, title, icona]) => (
        <Tabs.Screen
          key={name}
          name={name}
          options={{
            // La capçalera amb el nom només surt al Menú.
            headerShown: name === 'index',
            title,
            tabBarIcon: ({ color, size }) => <Ionicons name={icona} color={color as string} size={size} />,
          }}
        />
      ))}
    </Tabs>
  )
}
