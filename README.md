# MuttuLab

**El sol ~~emb~~ENVelleix.** Prototip d'app mòbil sobre protecció solar i desinformació cosmètica.
Totes les dades són simulades. El prototip web anterior és a la branca `main`.

## Requisits

Node 24, Docker i, al mòbil, Expo Go.

## Engegar-ho

Totes les ordres, **des de l'arrel del repositori**:

```bash
npm run setup     # un sol cop
npm run dev       # API a Docker (en segon pla) i Expo amb túnel i memòria cau neta
```

Escaneja el QR amb la càmera de l'iPhone. No executis `npx expo start` a l'arrel: l'app és a `apps/mobile`
(`npm run mobile` hi entra sol).

| Ordre | Què fa | També |
|---|---|---|
| `npm run api` | API a Docker amb recàrrega automàtica | `npm run api:local` (sense Docker) |
| `npm run mobile` | Expo per la xarxa local, sense túnel | |
| `npm run tunel` | Com `dev`, però Expo amb túnel i memòria cau neta | Atura abans `dev` (mateix port) |
| `npm test` | Proves de l'API i de l'app | |
| `npm run lint` | ESLint, Prettier i tipus | |
| `npm run reset` | Torna les dades a l'estat inicial | |
| `npm run atura` | Atura el contenidor | |

Amb `make` (`make dev`) o a Windows (`.\tasks.ps1 dev`) és el mateix.

La demo de 3 minuts és a [docs/demo.md](docs/demo.md). El recorregut automàtic és a `apps/mobile/.maestro/`.

## Túnel

`npm run dev` publica el servidor d'Expo (i, a través seu, `/api`) en una adreça pública temporal:
qui la tingui hi pot entrar mentre estigui engegat. Si el mòbil i l'ordinador són a la mateixa Wi-Fi,
`npm run api:fons && npm run mobile` és més ràpid i no surt a internet.

## Connexió amb l'API

L'app crida `/api` al mateix servidor d'Expo, que ho reenvia al port 4000 de l'ordinador.
Només cal que el mòbil arribi al port d'Expo. Si vols apuntar a un altre lloc, mira `apps/mobile/.env.example`.

### WSL2

Cal el mode de xarxa `mirrored`. Si Expo diu que el port 8081 està ocupat, sol ser una redirecció antiga
de Windows. Comprova-ho amb `netsh interface portproxy show all`.
El tallafoc d'Hyper-V ha de permetre el port que faci servir Expo.
