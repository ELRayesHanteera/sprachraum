// Draw a repeatable, original pen-and-ink landscape. No image requests at runtime.
import { writeFileSync } from 'node:fs'
let seed = 104
const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647
const n = (x) => Math.round(x * 10) / 10,
  pt = (x, y) => n(x) + ',' + n(y)
let s =
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 840 360"><defs><pattern id="h" width="4" height="4" patternUnits="userSpaceOnUse"><path d="M-1 3L3 -1M1 5L5 1" fill="none" stroke="#253e36" stroke-width=".8"/></pattern><pattern id="b" width="5" height="5" patternUnits="userSpaceOnUse"><path d="M0 0L5 5" stroke="#223c37" stroke-width=".8"/></pattern></defs>'
const path = (d, c = 'none', a = '', w = 1) =>
  (s +=
    '<path d="M' +
    d +
    '" fill="' +
    c +
    '"' +
    (a ? ' stroke="' + a + '" stroke-width="' + w + '"' : '') +
    '/>')
const paper = '#f6e9ce',
  ink = '#243e34',
  pine = '#314f41'
s += '<circle cx="422" cy="116" r="68" fill="#d59955"/>'
for (let i = 0; i < 32; i++) {
  let x = 180 + rand() * 670,
    y = 40 + rand() * 119
  path(pt(x, y) + 'q60 -2 115 -1q-50 1 -115 1', paper)
}
for (const [x, y, k] of [
  [302, 79, 1],
  [332, 71, 0.72],
  [354, 92, 0.8],
  [190, 141, 0.64],
  [267, 103, 0.65],
])
  path(pt(x, y) + 'q6 0 10 5q3 -5 10 -5q-6 2 -10 8Z', ink)
function range(points, color, variation, shade) {
  let ridge = [points[0]]
  function sub([x, y], [u, v], amp) {
    if (u - x < 3) {
      ridge.push([u, v])
      return
    }
    const m = [(x + u) / 2, (y + v) / 2 + (rand() - 0.5) * amp]
    sub([x, y], m, amp * 0.63)
    sub(m, [u, v], amp * 0.63)
  }
  points.slice(1).forEach((p, i) => sub(points[i], p, variation))
  path(ridge.map((p) => pt(...p)).join('L') + 'V360H0Z', color)
  let d = ''
  for (let j = 1; j < ridge.length; j++) {
    const [x, y] = ridge[j],
      z = ridge[Math.max(0, j - 5)][1],
      length = rand() * (z > y ? 15 : 53)
    d += pt(x, y) + 'l' + pt(length * (z > y ? -0.45 : 0.55), length) + 'M'
  }
  path(d.slice(0, -1), 'none', shade, 0.75)
}
range(
  [
    [30, 235],
    [176, 176],
    [210, 187],
    [270, 145],
    [292, 151],
    [344, 112],
    [379, 153],
    [410, 139],
    [492, 209],
    [700, 141],
    [774, 99],
    [850, 132],
  ],
  '#cdc7a6',
  12,
  paper,
)
range(
  [
    [0, 266],
    [166, 196],
    [226, 210],
    [274, 173],
    [319, 194],
    [377, 159],
    [451, 207],
    [580, 192],
    [739, 166],
    [848, 105],
  ],
  '#a4ab8b',
  9,
  '#798d73',
)
function tree(x, y, h, c) {
  const p = (a, b) => pt(x + h * a, y - h * b)
  let d = p(0, 1)
  for (let i = 1; i < 11; i++) {
    let b = 1 - i * 0.088,
      a = i * (0.013 + rand() * 0.008)
    d += 'L' + p(-a, b) + 'L' + p(-a * 0.48, b + 0.026)
  }
  d += 'L' + p(-0.013, 0) + 'L' + p(0.013, 0)
  for (let i = 10; i > 0; i--) {
    let b = 1 - i * 0.088,
      a = i * (0.012 + rand() * 0.01)
    d += 'L' + p(a, b) + 'L' + p(a * 0.42, b + 0.058)
  }
  path(d + 'Z', c)
  if (h > 53) {
    let f = ''
    for (let i = 2; i < 10; i++) {
      let b = 1 - i * 0.088
      f += p(-i * 0.011, b) + 'l' + pt(i * h * 0.009, -0.035 * h) + 'M'
    }
    path(f.slice(0, -1), 'none', '#839377', 0.9)
  }
}
for (let i = 0; i < 115; i++) {
  let x = 80 + rand() * 510
  tree(x, 240 - 13 * Math.sin(x * 0.034), 10 + rand() * 32, '#718771')
}
range(
  [
    [0, 241],
    [160, 215],
    [235, 205],
    [320, 229],
    [440, 250],
    [681, 232],
    [840, 192],
  ],
  '#81957c',
  6,
  '#697f68',
)
path('0 268Q190 247 355 255L590 258L803 359L0 360Z', '#dcd4ad')
for (let i = 0; i < 235; i++) {
  let x = 120 + rand() * 524,
    y = 256 + rand() * 108
  path(pt(x, y) + 'h' + n(3 + rand() * 53), 'none', i % 2 ? paper : '#849687', 0.85)
}
range(
  [
    [391, 265],
    [476, 228],
    [535, 192],
    [570, 167],
    [624, 179],
    [671, 187],
    [736, 223],
    [850, 148],
  ],
  '#61755b',
  13,
  ink,
)
path('391 265L475 267L581 286L665 317L723 360H362L420 333L507 298Z', '#dcd4ad')
for (let i = 0; i < 103; i++) {
  let x = 451 + rand() * 60,
    y = 267 + rand() * 84
  path(pt(x, y) + 'h' + n(3 + rand() * 53), 'none', i % 2 ? paper : '#849687', 0.85)
}
for (let i = 0; i < 102; i++) {
  let x = 459 + rand() * 300
  tree(x, 205 + Math.abs(x - 597) * 0.26 + rand() * 24, 21 + rand() * 33, pine)
}
function tower(x, y, w, h, r) {
  s +=
    '<g transform="translate(' +
    x +
    ' ' +
    y +
    ')" stroke="' +
    ink +
    '" stroke-width="1.4" stroke-linejoin="round">'
  const u = w * 0.58
  path('0 0h' + w + 'v' + h + 'H0Z', '#f0d8a6')
  path(pt(u, 0) + 'H' + w + 'v' + h + 'H' + u + 'Z', '#a89b75')
  path(pt(u, 0) + 'H' + w + 'v' + h + 'H' + u + 'Z', 'url(#h)')
  if (r) {
    path('-4 1L' + pt(w * 0.47, -r) + 'L' + pt(w + 4, 1) + 'Z', '#894a32')
    path(pt(w * 0.47, -r) + 'L' + pt(w * 0.51, 1) + 'H' + (w + 4) + 'Z', ink)
    path(pt(w * 0.47, -r) + 'v-7')
  } else for (let i = 0; i < w - 4; i += 8) path(pt(i, 0) + 'v-5h5v5', paper)
  for (let j = 9; j < h - 6; j += 15)
    for (let i = 5; i < w - 4; i += 10) path(pt(i, j) + 'v6h1v-6Z', ink)
  for (let j = 0; j < h / 4; j++)
    path(pt(1 + rand() * (w - 6), rand() * h) + 'h4', 'none', '#8d8059', 0.8)
  s += '</g>'
}
tower(606, 99, 27, 83, 46)
tower(629, 138, 35, 62, 18)
tower(577, 88, 35, 100, 0)
path('594 87V40q-16 10 -33 3q11 11 33 7', '#94432a', ink, 1)
tower(554, 129, 38, 65, 23)
tower(542, 126, 18, 77, 34)
tower(590, 155, 54, 45, 0)
tower(646, 134, 23, 72, 37)
tower(566, 158, 24, 42, 25)
path('523 212L523 172L567 172L590 181H655L680 171V208L606 195Z', '#c6b48a', ink, 1.7)
path('523 212L523 172L567 172L590 181H655L680 171V208L606 195Z', 'url(#h)')
path('606 206V195q8 -16 16 0v12Z', ink)
for (let i = 0; i < 44; i++) {
  let x = 450 + rand() * 308
  tree(x, 209 + rand() * 48, 13 + rand() * 25, pine)
}
path(
  '265 278Q422 255 585 274L585 301L547 301Q524 254 499 297H485Q454 244 421 297H402Q383 254 351 299L260 306Z',
  '#a08f69',
  ink,
  2,
)
path(
  '265 278Q422 255 585 274L585 301L547 301Q524 254 499 297H485Q454 244 421 297H402Q383 254 351 299L260 306Z',
  'url(#h)',
)
path('284 279Q429 260 570 276', 'none', paper, 2)
for (let i = 0; i < 85; i++) {
  let x = 36 + rand() * 331
  tree(x, 284 + rand() * 22, 21 + rand() * 51, '#486346')
}
range(
  [
    [0, 251],
    [135, 277],
    [239, 262],
    [301, 288],
    [411, 309],
    [490, 327],
    [381 + 120, 354],
    [516, 370],
    [841, 360],
  ],
  '#53694a',
  6,
  '#344e38',
)
range(
  [
    [519, 369],
    [570, 315],
    [534 + 50, 288],
    [639, 262],
    [729, 232],
    [861, 192],
  ],
  '#35513d',
  8,
  '#203b2c',
)
for (let i = 0; i < 65; i++) {
  let x = 550 + rand() * 345
  tree(x, 330 + rand() * 50 - (x - 550) * 0.29, 35 + rand() * 105, ink)
}
for (let [x, y, h] of [
  [767, 310, 224],
  [814, 322, 215],
  [712, 336, 175],
  [841, 330, 265],
  [254, 350, 122],
  [212, 346, 168],
  [159, 345, 127],
  [638, 365, 94],
])
  tree(x, y, h, ink)
for (let i = 0; i < 78; i++) {
  let x = 40 + rand() * 403
  tree(x, 371 + rand() * 8, 14 + rand() * (1.0 - x / 481) * 124, ink)
}
s += '</svg>'
writeFileSync('public/valley.svg', s)
