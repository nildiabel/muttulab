import { createServer } from 'node:http'
import { existsSync } from 'node:fs'
import { readFile } from 'node:fs/promises'
import { extname, join, normalize, sep } from 'node:path'
import { gzipSync } from 'node:zlib'
import { api } from './api.ts'

const ARREL = join(import.meta.dirname, '..', '..', 'frontend', 'dist')
const TIPUS: Record<string, string> = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webmanifest': 'application/manifest+json', '.woff2': 'font/woff2' }
const memoria = new Map<string, Buffer>()

createServer(async (req, res) => {
  if (await api(req, res)) return
  let fitxer = ''
  try { fitxer = normalize(join(ARREL, decodeURIComponent((req.url ?? '/').split('?')[0]))) } catch { /* URL mal formada */ }
  if (fitxer !== ARREL && !fitxer.startsWith(ARREL + sep)) { res.writeHead(404).end(); return }
  if (!extname(fitxer)) fitxer = join(ARREL, 'index.html')
  try {
    if (!memoria.has(fitxer)) memoria.set(fitxer, gzipSync(await readFile(fitxer)))
    res.writeHead(200, { 'content-type': TIPUS[extname(fitxer)] ?? 'application/octet-stream', 'content-encoding': 'gzip', 'cache-control': fitxer.includes('/assets/') ? 'max-age=31536000' : 'no-cache' })
    res.end(memoria.get(fitxer))
  } catch { res.writeHead(404).end('No trobat') }
}).listen(Number(process.env.PORT ?? 4180), process.env.HOST ?? '127.0.0.1', function (this: any) {
  if (!existsSync(ARREL)) console.log('Encara no hi ha el frontend compilat: cd frontend && npm run build')
  console.log(`Marca a http://localhost:${this.address().port}`)
})
