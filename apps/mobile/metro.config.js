// El mòbil només ha d'arribar a un port: Expo reenvia /api a l'API d'aquest ordinador.
const http = require('node:http')
const { getDefaultConfig } = require('expo/metro-config')

const config = getDefaultConfig(__dirname)
const PORT_API = Number(process.env.PORT_API || 4000)

config.server = {
  ...config.server,
  enhanceMiddleware: (middleware) => (req, res, next) => {
    if (!req.url.startsWith('/api/')) return middleware(req, res, next)
    const reenviament = http.request(
      { host: '127.0.0.1', port: PORT_API, path: req.url.slice(4), method: req.method, headers: req.headers },
      (r) => {
        res.writeHead(r.statusCode, r.headers)
        r.pipe(res)
      },
    )
    reenviament.on('error', () => {
      res.writeHead(502, { 'content-type': 'application/json' })
      res.end('{"error":"api-apagada"}')
    })
    req.pipe(reenviament)
  },
}

module.exports = config
