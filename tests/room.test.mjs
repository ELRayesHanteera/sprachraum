// React component tests with an in-memory document and fake IndexedDB. No browser or network.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { JSDOM } from 'jsdom'
import { createElement as h } from 'react'
import 'fake-indexeddb/auto'
import { App } from '../src/room.tsx'
import { deck, expressions } from '../src/phrases.ts'
import { initial } from '../src/model.ts'
import { plan } from '../src/scheduler.ts'
import { read } from '../src/store.ts'
import { grammar, media, readings } from '../src/curriculum.ts'
const core = JSON.parse(readFileSync('public/data/lexicon.json', 'utf8'))
test('the practice deck covers the complete ranked core and all added frames once', () => {
  assert.equal(core.length, 5000)
  const list = deck(core, initial())
  assert.equal(list.length, core.length + expressions.length)
  assert.equal(list.length, new Set(list.map((x) => x.word)).size)
  assert.ok(core.every((x, i) => x.gloss && x.word && (!i || core[i - 1].rank < x.rank)))
  assert.ok(core.every((x) => x.pos !== 'noun' || ['der', 'das', 'die'].includes(x.article)))
  assert.ok(
    core.every(
      (x) =>
        x.examples.length &&
        x.examples.every(
          ([sentence, id, owner, token]) =>
            sentence.includes(token) && ((owner && /^\d+$/.test(id)) || (!owner && id === '')),
        ),
    ),
  )
  assert.ok(grammar.every((g) => g.answer && g.en && g.de))
  assert.ok(media.every((m) => m.start < m.end && m.question && m.url.startsWith('https:')))
  assert.ok(readings.every((r) => r.text && r.question))
})
test('the study room accepts a baseline, a vocabulary attempt and a checked external report', async () => {
  const dom = new JSDOM('<html><body></body></html>', { url: 'https://local.invalid/' })
  const { window } = dom
  window.scrollTo = () => {}
  Object.assign(globalThis, {
    window,
    document: window.document,
    location: window.location,
    HTMLElement: window.HTMLElement,
    Node: window.Node,
  })
  const { render, fireEvent, cleanup, waitFor } = await import('@testing-library/react')
  const s = initial()
  plan(s, deck(core, s))
  const body = render(h(App, { start: s, core }))
  const { getByText, findByText, getByRole, getAllByRole } = body
  const click = (el) => fireEvent.click(el)
  const change = (el, value) => fireEvent.change(el, { target: { value } })
  click(getByText('Start practice'))
  await findByText('Story told')
  for (const label of ['Story told', 'Follow-up answered', 'Listening checked', 'Argument written'])
    click(getByText(label))
  for (const el of getAllByRole('combobox')) change(el, '3')
  click(getByText('Save sample'))
  await findByText('Your study plan')
  click(getByText('New vocabulary'))
  await findByText('Check my answer')
  change(body.getByPlaceholderText('Optional written attempt'), 'Ein Versuch')
  click(getByText('Check my answer'))
  await waitFor(async () => {
    const saved = await read()
    const attempt = saved.tasks.find((q) => q.field === 'learn')
    assert.equal(saved.resume, attempt.id)
    assert.deepEqual(attempt.attempt, { guess: 'Ein Versuch', shown: true })
    assert.equal(saved.observations.length, 0)
  })
  click(getByText('3 · Good'))
  await waitFor(async () => assert.equal((await read()).observations.length, 1))
  click(body.container.querySelector('main .back'))
  await findByText('Your study plan')
  assert.ok(getByRole('button', { name: /Continue.*New vocabulary/ }))
  click(getByText('Start practice'))
  await findByText('Copy prompt')
  const task = s.tasks.find((t) => t.field === 'talk')
  const data = {
    version: 1,
    mode: 'spoken',
    session_id: task.id,
    turns: 14,
    summary: 'Gut erklärt.',
    observations: [],
    corrections: [{ observed: 'der Uhr', correction: 'die Uhr', why: 'Nominativ' }],
    expressions: [],
  }
  change(getByRole('textbox', { name: 'JSON' }), JSON.stringify(data))
  click(getByText('Check report'))
  click(getByRole('checkbox'))
  click(getByText('Save and complete'))
  await findByText('Your study plan')
  click(getByText('Finish session'))
  click(getByText('Finish and advance'))
  await waitFor(async () => {
    const saved = await read()
    assert.equal(saved.session, 2)
    assert.equal(saved.errors.length, 1)
    assert.equal(saved.assessments[0].ratings[4], 3)
    assert.equal(saved.tasks.find((q) => q.field === 'learn').step, 1)
  })
  cleanup()
  dom.window.close()
})
