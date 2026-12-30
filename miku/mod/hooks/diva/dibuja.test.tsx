// A pantalla completa: 30 imagenes por segundo, y el raton.
import { expect, test } from 'claude-code/testing'
import { NADA } from '../hechos'
import Dibuja from './dibuja'
import { FPS } from './frames'
import { hora } from './hora'
import { cual, monta, TIC } from './pruebas'
import { prompt } from './suelo'

test('se mueve sola a 30 imagenes por segundo aunque los relojes vayan a saltos, y la status line cambia una vez por segundo', async ($, on) => {
  const m = await monta($, on)
  await m.pasa(1000)
  const antes = m.s.visto.length, vistas: number[] = []
  await m.pasa(2000, async () => {
    const i = cual(await m.cajon())[1]
    if (vistas.at(-1) !== i) vistas.push(i)
  })
  expect(Math.abs(vistas.length - 2 * FPS) <= 1).toBe(true)
  // Una detras de otra, sin saltarse ninguna.
  expect(vistas.every((i, k) => !k || i === vistas[k - 1]! + 1 || i === 0)).toBe(true)
  expect(m.s.visto.length - antes).toBe(2)
  await m.recta()
})

// Una pieza de mentira. Claude las quita sin avisar a las demas, y a partir de ahi hablarle da un error; si no lo coge nadie, se lleva tambien a la que le hablaba.
const pieza = (props: object) => {
  const relojes: (() => void)[] = [], p = { esta: true, dichos: 0, pintadas: 0, late: () => relojes.forEach(f => f()) }
  const falla = () => {
    if (!p.esta) throw new Error('statusline: no client instance 1')
  }
  const s = {
    state: undefined as unknown,
    elements: { Box: 'Box', Text: 'Text' },
    isWindowFocused: true,
    setState: (x: unknown) => (falla(), (s.state = x), void (p.pintadas += 1)),
    post: () => (falla(), void (p.dichos += 1)),
    every: (_: number, f: () => void) => (relojes.push(f), () => {}),
    onPointer: () => () => {},
  }
  Dibuja(props as never, s as never)
  return p
}
test('si Claude quita la pieza del cajon antes que las otras, siguen moviendose y el recado lo lleva una de ellas', () => {
  const era = hora.es
  let ahora = era() + 1000
  hora.es = () => ahora
  const caja = pieza({ pieza: 'caja', hechos: { ...NADA, ventana: [120, 34], ancho: 120 }, semilla: 1 })
  const otras = [pieza({ pieza: 'delante', fila: 'u1', y: 0, alto: 26 }), pieza({ pieza: 'raya', y: 26, alto: 2 }), pieza({ pieza: 'pie', y: 28, alto: 6 })]
  const pasa = (ms: number) => {
    for (let k = 0; k < ms; k += TIC) {
      ahora += TIC
      for (const p of [caja, ...otras]) if (p.esta) p.late()
    }
  }
  pasa(1000)
  expect([caja.dichos > 0, otras.some(p => p.dichos)]).toEqual([true, false])
  const antes = otras[0]!.pintadas
  caja.esta = false
  prompt.crece = 2 // algo que contar justo en ese momento
  pasa(1000)
  prompt.crece = undefined
  hora.es = era
  expect(otras.reduce((n, p) => n + p.dichos, 0) > 0).toBe(true)
  expect(otras[0]!.pintadas - antes >= FPS - 8).toBe(true) // lo que tarda otra en llevar el reloj
})
