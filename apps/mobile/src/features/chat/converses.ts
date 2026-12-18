import type { Enviament } from '@muttulab/api/models'
import { t } from '../../i18n'

export interface Conversa {
  id: string
  titol: string
  /** En ordre d'enviament. */
  missatges: Enviament[]
}

/** L'API retorna els enviaments del més nou al més antic; les converses surten en el mateix ordre. */
export function agrupa(enviaments: Enviament[]): Conversa[] {
  const grups = new Map<string, Enviament[]>()
  for (const e of enviaments) grups.set(e.conversa, [e, ...(grups.get(e.conversa) ?? [])])
  return [...grups].map(([id, missatges]) => ({
    id,
    titol: missatges[0]!.resposta?.afirmacio ?? missatges[0]!.comentari ?? '',
    missatges,
  }))
}

export const titolDe = (c: Conversa) => c.titol || t.xat.conversa
export const horaDe = (iso: string) =>
  iso ? new Date(iso).toLocaleTimeString('ca', { hour: '2-digit', minute: '2-digit' }) : ''
