import { createServer } from 'node:http'
import { networkInterfaces } from 'node:os'
import { readFileSync, readdirSync } from 'node:fs'
import { join, relative, extname } from 'node:path'
import { fileURLToPath } from 'node:url'
const root = fileURLToPath(new URL('../dist/', import.meta.url))
const isLan = process.argv.includes('--lan')
const port = Number(process.env.PORT || 4173)
const types = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css',
  '.js': 'text/javascript',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.woff2': 'font/woff2',
  '.webmanifest': 'application/manifest+json',
  '.json': 'application/json',
  '.md': 'text/plain; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
}
const allowed = new Map()
for (const entry of readdirSync(root, { recursive: true, withFileTypes: true })) {
  if (!entry.isFile() || !types[extname(entry.name)]) continue
  const path = join(entry.parentPath, entry.name)
  allowed.set('/' + relative(root, path).replaceAll('\\', '/'), path)
}
const server = createServer((req, res) => {
  const uri = req.url.split('?')[0],
    path = allowed.get(uri === '/' ? '/index.html' : uri)
  if (!path || !['GET', 'HEAD'].includes(req.method)) {
    res.writeHead(404)
    return res.end()
  }
  try {
    const file = readFileSync(path)
    res.writeHead(200, {
      'Content-Type': types[extname(path)],
      'Content-Length': file.byteLength,
      'Cache-Control': 'no-cache',
      'X-Content-Type-Options': 'nosniff',
      'Referrer-Policy': 'no-referrer',
      'Content-Security-Policy':
        "default-src 'self'; connect-src 'self' https://*.supabase.co; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'; object-src 'none'",
    })
    res.end(req.method === 'HEAD' ? undefined : file)
  } catch {
    res.writeHead(404)
    res.end()
  }
})
server.on('error', (err) => {
  console.error(err.message)
  process.exitCode = 1
})
server.listen(port, isLan ? '0.0.0.0' : '127.0.0.1', () => {
  console.log('Sprachraum on this laptop · http://127.0.0.1:' + port + '/')
  if (isLan)
    for (const nic of Object.values(networkInterfaces()).flat()) {
      if (!nic.internal && nic.family === 'IPv4')
        console.log('Same network · http://' + nic.address + ':' + port + '/')
    }
})
