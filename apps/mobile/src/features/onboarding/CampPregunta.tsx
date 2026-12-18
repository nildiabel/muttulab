import { Text, View } from 'react-native'
import { Avis, Camp, Opcio, ui } from '../../components/ui'
import { t } from '../../i18n'
import { alterna, NO_DIR, type Pregunta, type Resposta } from './preguntes'

/** El mateix component serveix per al test inicial i per editar el perfil. */
export function CampPregunta({
  pregunta: { id, tipus, obligatoria },
  valor,
  canvia,
}: {
  pregunta: Pregunta
  valor: Resposta | undefined
  canvia: (v: Resposta) => void
}) {
  const triades = Array.isArray(valor) ? valor : valor ? [valor] : []
  const opcions = Object.entries(t.preguntes[id].opcions as Record<string, string>)
  if (!obligatoria) opcions.push([NO_DIR, t.test.noDir])
  return (
    <View style={{ gap: 8 }}>
      {tipus === 'text' && (
        <>
          <Camp
            accessibilityLabel={t.preguntes[id].titol}
            value={valor === NO_DIR ? '' : ((valor as string) ?? '')}
            onChangeText={canvia}
            maxLength={id === 'nom' ? 40 : 300}
            multiline={id === 'productes'}
          />
          {!obligatoria && (
            <Opcio
              text={t.test.noDir}
              triada={valor === NO_DIR}
              onPress={() => canvia(valor === NO_DIR ? '' : NO_DIR)}
            />
          )}
        </>
      )}
      {tipus !== 'text' &&
        opcions.map(([v, text]) => (
          <Opcio
            key={v}
            text={text}
            multiple={tipus === 'multiple'}
            triada={triades.includes(v)}
            onPress={() => canvia(tipus === 'multiple' ? alterna(triades, v) : v)}
          />
        ))}
      {id === 'canvis' && valor === 'si' && (
        <Avis>
          <Text style={ui.text}>{t.test.avisPiga}</Text>
        </Avis>
      )}
    </View>
  )
}
