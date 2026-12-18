import { createContext, useContext, useEffect, useState } from 'react'

export interface Lectura {
  uv: number
  bateria: number
  connectat: boolean
  hora: Date
}
export interface UvSensorProvider {
  /** Avisa a cada lectura nova. Retorna la funció per deixar d'escoltar. */
  subscriu(oient: (l: Lectura) => void): () => void
  /** Índex per hores d'un dia (7-20 h). */
  avui(): { hora: number; uv: number }[]
  historial(): { data: Date; maxim: number; acumulat: number }[]
}

const corba = (h: number) => Math.max(0, Math.round(9 * Math.sin((Math.PI * (h - 7)) / 14) ** 2))

/** Sensor inventat. Un sensor Bluetooth real només ha de complir la mateixa interfície. */
export class MockUvSensorProvider implements UvSensorProvider {
  private readonly cadaMs: number
  constructor(cadaMs = 3000) {
    this.cadaMs = cadaMs
  }
  subscriu(oient: (l: Lectura) => void) {
    let n = 0
    const llegeix = () => {
      const variacio = [0, 1, 0, -1, 0, 0, 1, -1][n % 8]!
      oient({ uv: Math.max(0, 7 + variacio), bateria: 82 - Math.floor(n / 20), connectat: true, hora: new Date() })
      n++
    }
    llegeix()
    const id = setInterval(llegeix, this.cadaMs)
    return () => clearInterval(id)
  }
  avui() {
    return Array.from({ length: 14 }, (_, i) => ({ hora: i + 7, uv: corba(i + 7.5) }))
  }
  historial() {
    return [8, 6, 9, 3, 7, 8, 5].map((maxim, i) => ({
      data: new Date(Date.now() - (7 - i) * 86_400_000),
      maxim,
      acumulat: Math.round(maxim * 2.4),
    }))
  }
}

export const SensorContext = createContext<UvSensorProvider>(new MockUvSensorProvider())

export function useSensor() {
  const sensor = useContext(SensorContext)
  const [lectura, setLectura] = useState<Lectura>()
  useEffect(() => sensor.subscriu(setLectura), [sensor])
  return { sensor, lectura }
}
