import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { runInNewContext } from 'node:vm'
const html = readFileSync(new URL('./index.html', import.meta.url), 'utf8')
const script = html.split('<script id="engine">')[1].split('</script>')[0]

const { stops, observations, readRuns, predict, clock, position } = runInNewContext(
  script + ';({stops,observations,readRuns,predict,clock,position})',
)
test('dwell and rain propagate through downstream times', () => {
  const a = predict(observations, 480, 0, 0, 0)
  const b = predict(observations, 480, 5, 0, 30)
  assert.equal(a.length, stops.length)
  assert.ok(Math.abs(b.at(-1).eta - a.at(-1).eta - 8) < 0.001)
  assert.ok(predict(observations, 480, 0, 20, 0).at(-1).eta > a.at(-1).eta)
  assert.ok(a.every((row) => row.early <= row.eta && row.eta <= row.late))
})
test('import validates every section', () => {
  const history = readRuns('segment,minutes\n1,2\n2,1\n3,3\n4,4\n5,4\n6,5\n7,6')
  const rows = predict(history, 480, 0, 0, 0)
  assert.equal(clock(rows.at(-1).eta), '08:25')
  assert.equal(position(rows, 481), 0.5)
  assert.equal(position(rows, 510), 7)
  assert.throws(() => readRuns('segment,minutes\n1,-4'))
  assert.throws(() => readRuns('segment,minutes\n2,30'))
})
