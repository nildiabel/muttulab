# Arquitectura

- `apps/mobile`: Expo SDK 58, TypeScript, Expo Router i TanStack Query.
- `apps/api`: Node, Fastify i Zod. Capes: rutes (`app.ts`) > servei (`services.ts`) > repositoris (`repositories.ts`).
- `tools/rutes`: càlcul d'ombres i rutes del prototip web, per generar les rutes simulades (fase 4).

## Decisions

- **Node en lloc de Python** (triat amb l'usuari): un sol llenguatge. Els tipus es comparteixen des de
  `apps/api/src/models.ts`, així que no cal generar-los des d'OpenAPI.
- **Un sol port per al mòbil:** Metro reenvia `/api` a l'API (`apps/mobile/metro.config.js`).
- **Estats d'un enviament:** es calculen pel temps transcorregut, sense processos en segon pla.
- **Enllaços reals:** no es visiten mai. La resposta és un cas fictici i no es publica ni l'enllaç ni el comentari.
- **Veredicte:** "Certificat" només si es compleixen tots els criteris de `fixtures/criteria.json`.

- **Perfil:** Zustand amb AsyncStorage. No s'envia al backend.
- **Sensor UV:** interfície `UvSensorProvider`; per posar-ne un de real n'hi ha prou amb un altre proveïdor a `SensorContext`.
- **Rutes:** precalculades amb `tools/rutes` des d'OpenStreetMap (© col·laboradors, ODbL) per a un dia d'estiu.
