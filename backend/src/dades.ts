import type { Consulta, Fitxa } from './tipus.ts'

const esborrany = (id: string, afirmacio: string, accio: Fitxa['accio'], context: string[], paraules: string): Fitxa => ({
  id, afirmacio, accio, context, paraules, estat: 'esborrany', veredicte: null, explicacio: '',
  fonts: [], revisor: '', conflictes: '', vincles: '', data: null,
})

export const fitxes: Fitxa[] = [
  esborrany('oli-coco', 'L’oli de coco substitueix la crema solar', 'consulta', [], 'aceite natural casolà vegetal protector'),
  esborrany('ennuvolat', 'Si està ennuvolat no cal protegir-se', 'uv', ['ennuvolat'], 'nublado núvols nubes cel tapat nuvolat protección'),
  esborrany('pell-morena', 'La pell morena no necessita protecció', 'uv', ['pell-fosca'], 'piel oscura negra fosca bronzejada'),
  esborrany('call-solar', 'Cal fer call solar', 'ombra', ['uv-alt'], 'callo acostumar acostumbrar pell piel base bronzejat gradual'),
  esborrany('una-aplicacio', 'Amb una aplicació de crema n’hi ha prou per a tot el dia', 'ombra', ['ruta-llarga'], 'aplicación reaplicar vegada vez día entero hores dura'),
]

const prova = (n: number, frase: string, fitxaId: string | null = null): Consulta => ({
  id: 'p' + n, codi: 'PROVA-' + n, enllac: 'https://example.com/reel-de-prova-' + n, frase,
  data: '2026-12-1' + n, grup: 'p' + n, fitxaId, resposta: '', simulada: true,
})

export const consultes: Consulta[] = [
  prova(1, 'Diuen que unes càpsules fan que ja no calgui posar-se crema solar'),
  prova(2, 'Un vídeo recomana pastilles en comptes de crema solar, funcionen?'),
  prova(3, 'És veritat que l’oli de coco protegeix del sol tot el dia?', 'oli-coco'),
]
