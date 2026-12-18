import { readFile, writeFile, copyFile, readdir } from 'node:fs/promises'
import { Resvg } from '@resvg/resvg-js'
import { createHash } from 'node:crypto'

const book = await readFile('public/book.svg')
for (const width of [192, 512]) {
  const icon = new Resvg(book, { fitTo: { mode: 'width', value: width } })
  await writeFile('dist/icon-' + width + '.png', icon.render().asPng())
}
for (const name of ['lora', 'source-sans-3']) {
  await copyFile(
    'node_modules/@fontsource-variable/' + name + '/LICENSE',
    'dist/' + name + '-LICENSE.txt',
  )
}
const files = (await readdir('dist', { recursive: true, withFileTypes: true }))
  .filter((entry) => entry.isFile() && entry.name !== 'sw.js')
  .map(
    (entry) =>
      './' +
      [entry.parentPath, entry.name]
        .join('/')
        .replaceAll('\\', '/')
        .replace(/^dist\//, ''),
  )
  .sort()
const hash = createHash('sha256')
for (const name of files) hash.update(name).update(await readFile('dist/' + name))
const version = hash.digest('hex').slice(0, 14)
const worker = `const BASE=self.registration.scope
const PREFIX='sprachraum:'+BASE+':'
const CACHE=PREFIX+'${version}'
const files=${JSON.stringify(files)}
self.addEventListener('install',e=>e.waitUntil((async()=>{
 const cache=await caches.open(CACHE)
 await cache.addAll(files.map(url=>new Request(new URL(url,BASE),{cache:'reload'})))
})()))
self.addEventListener('activate',e=>e.waitUntil((async()=>{
 for(const name of await caches.keys())if(name.startsWith(PREFIX)&&name!==CACHE)await caches.delete(name)
 await self.clients.claim()
})()))
self.addEventListener('fetch',e=>{
 const req=e.request
 if(req.method!=='GET'||!req.url.startsWith(BASE))return
 const url=new URL(req.url)
 const file=url.pathname===new URL(BASE).pathname?'./index.html':'./'+url.pathname.slice(new URL(BASE).pathname.length)
 if(files.includes(file))e.respondWith(caches.open(CACHE).then(cache=>cache.match(new URL(file,BASE))).then(r=>r||fetch(req)))
})`
await writeFile('dist/sw.js', worker)
console.log('Prepared ' + files.length + ' offline assets · ' + version)
