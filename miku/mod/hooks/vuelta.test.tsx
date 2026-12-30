// Lo que la hace volver a su cajon a medio paseo.
import { expect, test, type Engine } from 'claude-code/testing'
import { FPS } from './frames'
import { DOS_LINEAS, VACIO, cual, fueraYa, monta, type Ventana } from './pruebas'

const NUBE: [string, (m: Ventana, $: Engine) => Promise<unknown>][] = [
  ['si empieza un turno', (_, $) => $.turn.start({ text: 'hola', turnId: 't1' })],
  ['si cambia el prompt', m => m.mide(DOS_LINEAS)],
  ['si se le pide', m => m.pide('quieta')],
]
for (const [cuando, pasa] of NUBE)
  test(`${cuando}, desaparece en una nube y se asoma a su cajon`, { timeoutMs: 30_000 }, async ($, on) => {
    const m = await monta($, on)
    await m.sale('u1', true)
    await fueraYa(m)
    await pasa(m, $)
    await m.pasa(200)
    expect(await m.escena()).toBe('humo')
    expect(cual(await m.cajon())[0]).toBe('asomar')
    await m.pasa(800)
    expect([await m.escena(), await m.vacia()]).toEqual([undefined, true])
    await m.recta()
  })

// No se la puede ver entera por delante.
const GOLPE: [string, (m: Ventana, $: Engine) => Promise<unknown>][] = [
  ['si la persona sube a leer', m => m.capa(200, true)],
  ['si cambia la ventana', m => m.capa(180, false)],
  ['si se abre un cuadro', (_, $) => $.session.state({ status: 'waiting', waitingFor: 'dialog open' })],
  ['si desaparece la fila desde la que se la dibuja', m => m.quita('final')],
]
for (const [cuando, pasa] of GOLPE)
  test(`${cuando}, se quita de golpe y se asoma a su cajon`, { timeoutMs: 30_000 }, async ($, on) => {
    const m = await monta($, on)
    await m.sale('u1', true)
    await fueraYa(m)
    await pasa(m, $)
    await m.pasa(550)
    expect([await m.escena(), cual(await m.cajon())[0]]).toEqual([undefined, 'asomar'])
    await m.pasa(200)
    expect(await m.vacia()).toBe(true)
    await m.recta()
  })

test('si la llaman pulsando en su cajon vuelve y reacciona, y si solo pasan el raton sigue con lo suyo', { timeoutMs: 30_000 }, async ($, on) => {
  const m = await monta($, on)
  await m.sale('u1', true)
  expect(await m.hay('hueco')).toBe(false)
  await fueraYa(m)
  for (let k = 0; k < 24; k++) {
    await m.raton('move', 2 + Math.abs((k % 12) - 6), 1, 'hueco')
    await m.pasa(50)
  }
  expect([await m.escena(), await m.cajon()]).toEqual([expect.any(String), VACIO])
  await m.raton('down', 6, 1, 'hueco')
  await m.raton('up', 6, 1, 'hueco')
  await m.pasa(100)
  expect([await m.escena(), cual(await m.cajon())[0]]).toEqual(['humo', 'asomar'])
  const vistos: string[] = []
  for (let k = 0; k < 4500; k += 50) {
    await m.pasa(50)
    vistos.push(cual(await m.cajon())[0])
  }
  expect(vistos.filter(g => g === 'toque').length / FPS >= 2.7).toBe(true)
  expect([await m.escena(), await m.vacia()]).toEqual([undefined, true])
  await m.recta()
})

test('si desaparece el pie de la ventana, al volver esta en su cajon', { timeoutMs: 30_000 }, async ($, on) => {
  const m = await monta($, on)
  await m.sale('u1', true)
  await fueraYa(m)
  await m.quita('pie')
  await m.pasa(1000)
  expect([await m.escena(), await m.vacia()]).toEqual([undefined, true])
  await m.vuelvePie()
  await m.pasa(300)
  expect(cual(await m.cajon())).toBeDefined()
  await m.recta()
})
