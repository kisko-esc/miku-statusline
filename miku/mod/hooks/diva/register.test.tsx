// La status line de la segunda: sin pantalla completa va en el texto; y se entera de lo mismo que la clasica.
import { expect, test, type Engine } from 'claude-code/testing'
import type { On, RenderViewport } from 'claude-code'
import { PIE, PREGUNTA, VENTANA, props, sesion } from '../pruebas'
import { register as clasica } from '../register'
import { CUADROS } from './cuadros'
import { COLUMNAS, LINEAS, type Gesto } from './frames'
import { ACTIVA, cual, monta } from './pruebas'
import { register as suya } from './register'

test('oye lo mismo que la clasica, menos la orden, que le llega por otro lado', () => {
  const oye = (register: unknown) => {
    const hay = new Set<string>()
    ;(register as (on: unknown, o: object) => void)((que: string, ...resto: unknown[]) => {
      const { component, command, key } = (resto.length > 1 ? resto[0] : {}) as Record<string, unknown>
      hay.add([que, component ?? command ?? key].filter(Boolean).join(' '))
    }, {})
    return [...hay].sort()
  }
  expect(oye(suya)).toEqual(oye(clasica).filter(x => x !== 'command.run miku'))
})

test('todas las imagenes tienen sus filas y sus columnas', () => {
  for (const [cursiva, imagenes] of Object.values(CUADROS)) {
    expect([0, 1]).toContain(cursiva)
    expect([...new Set(imagenes.map(x => x.split('\n').length))]).toEqual([LINEAS])
    expect([...new Set(imagenes.flatMap(x => x.split('\n').map(l => [...l].length)))]).toEqual([COLUMNAS])
  }
})

const escena = async ($: Engine, on: On, entorno: Record<string, string> = {}) => {
  const todo = sesion(on, entorno), { s, reloj } = todo
  s.activa = ACTIVA
  let ui = await $.ui.mount({ ...PIE, props: props() })
  await reloj.settle()
  return {
    ...todo,
    trabaja: async (isWorking: boolean, viewport?: RenderViewport, mas = {}) => {
      await ui.unmount()
      ui = await $.ui.mount({ ...PIE, props: props({ isWorking, ...mas }), ...(viewport && { viewport }) })
    },
    indicador: async (mode: 'requesting' | 'responding' | 'thinking') =>
      (await $.ui.mount({ plugin: 'statusline', component: 'Spinner', requestId: 'spinner', surface: 'terminal', props: { word: 'x', message: null, suffix: '…', mode } })).unmount(),
    pasan: async (decimas: number) => {
      const vistos: Gesto[] = []
      for (let k = 0; k < decimas; k++) {
        await reloj.advance(100)
        const [g] = cual(s.visto.at(-1))
        if (vistos.at(-1) !== g) vistos.push(g)
      }
      return vistos
    },
    fin: () => ui.unmount(),
  }
}

test('un turno entero, en el texto: recibe, piensa, canta la respuesta, celebra y descansa', { timeoutMs: 30_000 }, async ($, on) => {
  const m = await escena($, on)
  await $.session.start({ cwd: 'C:\\x', surface: 'terminal', isInteractive: true })
  expect(await m.pasan(40)).toEqual(['reposo', 'saludar', 'reposo'].slice(cual(m.s.visto[0])[0] === 'reposo' ? 0 : 1))
  await $.turn.start({ text: 'hola', turnId: 't1' })
  await m.trabaja(true)
  await m.indicador('requesting')
  expect((await m.pasan(40)).slice(-2)).toEqual(['recibir', 'pensar'])
  await m.indicador('responding')
  expect(await m.pasan(40)).toEqual(['pensar', 'cantar'])
  await $.turn.complete({ answer: 'ya', durationMs: 1, isAborted: false, turnId: 't1', reason: 'answer' })
  await m.trabaja(false)
  expect(await m.pasan(50)).toEqual(['cantar', 'celebrar', 'reposo'])
  await m.fin()
})

test('en el texto se mueve 10 veces por segundo, a su velocidad, con los datos al lado', async ($, on) => {
  const m = await escena($, on)
  await m.pasan(50)
  const vistas: number[] = [], antes = m.s.visto.length
  for (let k = 0; k < 10; k++) {
    await m.reloj.advance(100)
    vistas.push(cual(m.s.visto.at(-1))[1])
  }
  expect(m.s.visto.length - antes).toBe(10)
  expect(vistas.every((i, k) => !k || Math.abs(i - vistas[k - 1]! - 3) <= 1 || i < 3)).toBe(true) // de tres en tres, que son 30 por segundo; si dos seguidas son iguales, se lee la primera
  const lineas = m.s.visto.at(-1)!.split('\n')
  expect([lineas.length, lineas[0]!.includes('ana@pc-1'), lineas[1]!.includes('Opus 5.6'), lineas[2]!.includes('57%'), lineas[3]!.includes('85%')]).toEqual([LINEAS, true, true, true, true])
  await m.fin()
})

test('si no cabe, o en VS Code, dos lineas de texto', async ($, on) => {
  const m = await escena($, on)
  for (const [viewport, mas] of [[{ columns: 50, rows: 40, isFullscreen: false }, {}], [{ columns: 120, rows: 15, isFullscreen: false }, {}], [undefined, { maxRows: LINEAS - 1 }]] as [RenderViewport | undefined, object][]) {
    await m.trabaja(false, viewport, mas)
    await m.reloj.advance(500)
    expect(m.s.visto.at(-1)!.split('\n').length).toBe(2)
  }
  await m.trabaja(false, { ...VENTANA, isFullscreen: false })
  await m.reloj.advance(200)
  expect(cual(m.s.visto.at(-1))[0]).toEqual(expect.any(String))
  await m.fin()
})

test('en VS Code, que no usa la fuente, solo texto', async ($, on) => {
  const m = await escena($, on, { TERM_PROGRAM: 'vscode' })
  await m.reloj.advance(1000)
  expect(m.s.visto.every(x => x!.split('\n').length === 2)).toBe(true)
  await m.fin()
})

test('una pregunta tapa la status line: sale encima del cuadro', async ($, on) => {
  const m = await monta($, on)
  await m.pasa(300)
  const ui = await $.ui.mount(PREGUNTA)
  expect(await ui.find({ key: 'diva-cuadro' })).toBeDefined()
  expect(await ui.find({ key: 'cuadro' })).toBe(undefined)
  await ui.unmount()
  await m.recta()
})

test('nota lo que se escribe en el prompt y lo sigue con la mirada, y si no hay nada mejor que hacer lo lee', async ($, on) => {
  const m = await monta($, on)
  await m.pasa(500)
  await m.escribe('hola que tal estas')
  await m.pasa(1200)
  expect(cual(await m.cajon())[0]).toBe('mirar')
  await m.escribe('')
  await m.pasa(4500)
  expect(cual(await m.cajon())[0]).not.toBe('mirar')
  await m.recta()
})

test('la tocan con la ventana entera y responde en menos de 0,35 s; sin foco va a la mitad de imagenes', async ($, on) => {
  const m = await monta($, on)
  await m.pasa(3000)
  await m.raton('down', 6, 0)
  let ms = 0
  await m.pasa(1000, async () => {
    if (cual(await m.cajon())[0] !== 'toque') ms += 16
    else return
  })
  expect(ms <= 350).toBe(true)
  await m.pasa(4000)
  await m.foco(false)
  const vistas = new Set<string>()
  await m.pasa(1000, async () => vistas.add(await m.cajon()))
  expect(Math.abs(vistas.size - 15) <= 1).toBe(true)
  await m.recta()
})
