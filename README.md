# Marca (nom provisional)

**El sol ~~emb~~ENVelleix.** Prototip web: rutes a peu amb menys sol per la Dreta de l'Eixample i consultes a dermatòlegs i científics sobre productes vistos per internet.

## Estructura

- `backend/`: servidor Node, amb les dades de prova en memòria (`src/dades.ts`)
- `frontend/`: aplicació Vue
  - `src/lib/`: posició del sol, ombres i rutes
  - `src/vistes/`, `src/Mapa.vue`: interfície
  - `src/i18n/ca.ts`: tots els textos; per al castellà, crea `es.ts` amb la mateixa forma
  - `scripts/prepara-mapa.mjs`: genera `public/data/` des d'un extracte d'Overpass

## Engegar-lo

Cal Node 24 o posterior. La primera vegada, fes `npm install` dins de cada carpeta.

**Per desenvolupar**, en dos terminals:

```bash
cd backend && npm run dev     # API a http://localhost:4180
cd frontend && npm run dev    # obre http://localhost:5173
```

**Per presentar-lo**, amb un sol servidor:

```bash
cd frontend && npm run build
cd ../backend && npm start    # obre http://localhost:4180
```

El codi d'accés al tauler de professionals surt al terminal del backend. Per fixar-lo, copia `backend/.env.example` a `backend/.env` i omple `CODI_PROFESSIONAL`.

## Hora

L'app fa servir l'hora real de Barcelona i s'actualitza cada minut. De nit no hi ha sol, i les dues rutes són equivalents. Per presentar-la amb sol d'estiu, obre-la amb una hora simulada (la pantalla ho avisa):

```
http://localhost:4180/?ara=2026-06-21T14:00
```

## Què és real i què és simulat

| Dada | Origen |
|---|---|
| Carrers, voreres, edificis i arbres | OpenStreetMap (© col·laboradors d'OpenStreetMap, ODbL) |
| Alçades | Plantes d'OpenStreetMap × 3,3 m; 18 m si no hi consten |
| Ombres i rutes | Calculades al navegador segons la posició del sol |
| Índex UV i cel ennuvolat | **Simulats**: aproximació per l'alçada del sol, no una previsió |
| Consultes inicials | **Simulades** |
| Fitxes | Esborranys sense veredicte, pendents de revisió científica |

Les consultes, les respostes i els canvis a les fitxes són en memòria: **es perden en reiniciar el servidor**.

## Privacitat

El fototip es desa només al dispositiu, amb consentiment. Les rutes i la ubicació es processen al navegador i no s'envien.

## Abans d'obrir-lo a usuaris reals

Falten la previsió d'UV real amb llicència comercial, comptes verificats per a cada professional (ara hi ha un sol codi compartit), emmagatzematge permanent, límit d'intents i d'enviaments, i una revisió legal.
