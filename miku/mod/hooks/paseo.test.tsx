// Sale de su cajon y vuelve, dibujada por delante de la conversacion y del prompt.
import { expect, test } from 'claude-code/testing'
import type { Escena } from './frames'
import { DOS_LINEAS, VACIO, cual, fueraYa, monta } from './pruebas'

test('cuando lleva un rato sin nada que hacer sale de su cajon, y al acabar vuelve a el', { timeoutMs: 60_000 }, async ($, on) => {
  const m = await monta($, on)
  await m.sale('u1', true)
  expect(await m.sensor()).toBe(false)
  expect((await m.espera(90))! >= 24.9).toBe(true)
  expect(await m.escena()).toBe(undefined)
  await m.mide()
  const pasan: (Escena | undefined)[] = []
  let vacio = 0
  for (let k = 0; k < 900 && !(pasan.length > 2 && pasan.at(-1) === undefined); k++) {
    await m.pasa(50)
    const e = await m.escena(), dibujada = (await m.cajon()) !== VACIO
    if (pasan.at(-1) !== e || !k) pasan.push(e)
    if (!dibujada) vacio += 1
    expect(e !== undefined || dibujada).toBe(true) // siempre esta en algun sitio
  }
  for (const e of ['salir', 'arrancarD', 'correrD', 'frenar']) expect(pasan).toContain(e)
  expect(['volver', 'caer']).toContain(pasan.at(-2))
  expect(vacio > 140).toBe(true)
  expect(cual(await m.cajon())[0]).toBe('reposo')
  await m.pasa(200)
  expect([await m.vacia(), await m.sensor(), m.puestas]).toEqual([true, false, []]) // y todo queda como estaba
  expect(await m.espera(100)).toBe(undefined) // hasta dentro de un buen rato
  await m.recta()
})

test('si lo ultimo de la conversacion no es el final de un turno, pone una fila en blanco para dibujarla', { timeoutMs: 60_000 }, async ($, on) => {
  const m = await monta($, on)
  await m.sale('u1', true)
  await m.pasa(1000)
  expect(m.puestas).toEqual([])
  await $.session.state({ status: 'busy' })
  await m.sale('u2', false)
  await m.pasa(1000)
  expect(m.puestas).toEqual([]) // hasta que no acaba no se sabe
  await $.session.state({ status: 'idle' })
  await m.pasa(100)
  expect(m.puestas.length).toBe(1)
  await m.ponFila(m.puestas[0]!)
  expect(await m.fila()).toContain('"height":1')
  // Sale otra cosa detras: esa ya no vale, y se queda en nada.
  await m.sale('u3', false)
  await m.ponFila(m.puestas[0]!)
  expect(await m.fila()).toContain('nada')
  await m.pasa(100)
  expect(m.puestas.length).toBe(2)
  await m.ponFila(m.puestas[1]!)
  await fueraYa(m)
  expect(await m.escena()).toEqual(expect.any(String))
  for (let k = 0; k < 40 && !(await m.vacia()); k++) await m.pasa(1000)
  expect([await m.vacia(), m.puestas.length]).toEqual([true, 2])
  await m.recta()
})

test('si sale otra fila mientras esta fuera, sigue su paseo por delante de ella', { timeoutMs: 30_000 }, async ($, on) => {
  const m = await monta($, on)
  await m.sale('u1', true)
  await fueraYa(m)
  // El resumen que hace Claude si la persona se va: la fila de antes sigue ahi, mas arriba.
  await $.session.append({ message: { type: 'user', content: [{ type: 'text', text: 'algo' }] }, door: 'note', origin: { kind: 'engine' }, uuid: 'u2' } as never)
  await m.pasa(100)
  expect(m.puestas.length).toBe(1)
  for (let k = 0; k < 10; k++) {
    await m.pasa(200)
    expect([await m.escena(), await m.cajon()]).toEqual([expect.any(String), VACIO])
  }
  await m.recta()
})

test('si no hay donde dibujarla por delante, no sale', { timeoutMs: 30_000 }, async ($, on) => {
  const m = await monta($, on, false)
  await m.pasa(500)
  await m.pide('pasea')
  await m.espera(3)
  await m.mide()
  for (let k = 0; k < 40; k++) {
    await m.pasa(100)
    expect([await m.escena(), (await m.cajon()) === VACIO]).toEqual([undefined, false])
  }
  expect([await m.vacia(), await m.sensor()]).toEqual([true, false])
  await m.recta()
})

test('si no hay sitio, o la ventana no contesta, se queda y lo intenta mas tarde', { timeoutMs: 60_000 }, async ($, on) => {
  const m = await monta($, on)
  await m.sale('u1', true)
  // Lo que tarda en volver a intentarlo. Si justo cuando mira se pone con otra cosa, que depende de la hora que sea, vuelve a mirar enseguida.
  const descansa = async (contesta: () => Promise<void>, segundos: number) => {
    for (let k = 0; k < 12; k++) {
      expect(await m.espera(90)).toBeDefined()
      await contesta()
      expect([await m.sensor(), await m.escena()]).toEqual([false, undefined])
      if ((await m.espera(segundos)) === undefined) return true
    }
    return false
  }
  const sinSitio = async () => {
    await m.mide(DOS_LINEAS)
    await m.pasa(200)
  }
  expect(await descansa(sinSitio, 29)).toBe(true)
  expect(await m.espera(30)).toBeDefined()
  expect(await descansa(() => m.pasa(3300), 50)).toBe(true) // nadie contesta
  await m.recta()
})

test('si no quiere la persona no sale, ni a ratos ni la proxima vez; y suelta, vuelve a salir', { timeoutMs: 60_000 }, async ($, on) => {
  const m = await monta($, on)
  await m.sale('u1', true)
  await fueraYa(m)
  await m.pide('quieta')
  await m.pasa(1500)
  expect([await m.escena(), await m.vacia(), m.s.guardado.get('quieta')]).toEqual([undefined, true, true])
  await m.pasa(300_000 / 5)
  expect(await m.sensor()).toBe(false)
  await m.pide('libre')
  expect(m.s.guardado.get('quieta')).toBe(false)
  await m.recta()
})
