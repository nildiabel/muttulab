import { creaApp } from './app.ts'

const segonsPerEstat = Number(process.env.SEGONS_PER_ESTAT || 4)
if (!(segonsPerEstat >= 0)) throw new Error('SEGONS_PER_ESTAT ha de ser un nombre positiu')

const app = creaApp({ desenvolupament: process.env.NODE_ENV === 'development', segonsPerEstat })
const adreca = await app.listen({ port: Number(process.env.PORT || 4000), host: process.env.HOST || '127.0.0.1' })
console.log(`API simulada a ${adreca}`)
for (const s of ['SIGTERM', 'SIGINT'] as const) process.on(s, () => void app.close().then(() => process.exit(0)))
