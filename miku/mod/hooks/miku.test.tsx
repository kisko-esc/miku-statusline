// Que hace Miku en cada momento: cada cosa que hace Claude, con su gesto. Aqui va en el texto, sin pantalla completa.
import { expect, test, type Engine } from 'claude-code/testing'
import type { On, RenderViewport, SessionMessage } from 'claude-code'
import { ENTRADA, type Gesto } from './frames'
import { CUADROS, LINEAS } from './imagenes'
import { PIE, PREGUNTA, VENTANA, cual, monta, props, sesion, suya } from './pruebas'

const CHARLA: SessionMessage[] = [{ role: 'user', text: 'hola', toolUses: [], toolResults: [] } as never]
const PRONTO = ENTRADA / 2 + 2 // decimas en las que ya se ve el gesto siguiente, si no espera a nada

// La misma sesion, con una forma corta de dejar pasar el tiempo.
const escena = async ($: Engine, on: On) => {
  const todo = sesion(on)
  const { s, reloj } = todo
  let ui = await $.ui.mount({ ...PIE, props: props() })
  await reloj.settle()
  return {
    ...todo,
    trabaja: async (isWorking: boolean, viewport?: RenderViewport) => {
      await ui.unmount()
      ui = await $.ui.mount({ ...PIE, props: props({ isWorking }), ...(viewport && { viewport }) })
    },
    indicador: async (mode: 'requesting' | 'responding' | 'thinking' | 'tool-input' | 'tool-use') =>
      (await $.ui.mount({ plugin: 'statusline', component: 'Spinner', requestId: 'spinner', surface: 'terminal', props: { word: 'x', message: null, suffix: '…', mode } })).unmount(),
    // Los gestos que se ven, sin repetir, mientras pasan esas decimas.
    pasan: async (decimas: number) => {
      const vistos: Gesto[] = []
      for (let k = 0; k < decimas; k++) {
        await reloj.advance(100)
        const [g] = cual(s.visto.at(-1))
        if (vistos.at(-1) !== g) vistos.push(g)
      }
      return vistos
    },
    imagen: () => cual(s.visto.at(-1)),
    fin: () => ui.unmount(),
    vuelve: async () => {
      ui = await $.ui.mount({ ...PIE, props: props({ isWorking: true }) })
    },
  }
}

test('todas las imagenes tienen sus filas y sus columnas', () => {
  for (const [, [cursiva, imagenes]] of Object.entries(CUADROS)) {
    expect([0, 1]).toContain(cursiva)
    expect([...new Set(imagenes.map(x => x.split('\n').length))]).toEqual([LINEAS])
    expect([...new Set(imagenes.flatMap(x => x.split('\n').map(l => [...l].length)))]).toEqual([{ 3: 10, 4: 13, 5: 16 }[LINEAS as number]!])
  }
})

test('un turno entero: recibe, piensa, canta la respuesta, celebra y descansa', async ($, on) => {
  const m = await escena($, on)
  await $.session.start({ cwd: 'C:\\x', surface: 'terminal', isInteractive: true })
  expect(await m.pasan(30)).toEqual(['saludar', 'reposo'])
  await $.turn.start({ text: 'hola', turnId: 't1' })
  await m.trabaja(true)
  await m.indicador('requesting')
  expect(await m.pasan(30)).toEqual(['reposo', 'recibir', 'pensar'])
  await m.indicador('thinking')
  expect(await m.pasan(40)).toEqual(['pensar'])
  await m.indicador('responding')
  expect(await m.pasan(40)).toEqual(['pensar', 'cantar'])
  await $.turn.complete({ answer: 'ya', durationMs: 1, isAborted: false, turnId: 't1', reason: 'answer' })
  await m.trabaja(false)
  expect(await m.pasan(40)).toEqual(['cantar', 'celebrar', 'reposo'])
  await m.fin()
})

test('un turno largo se merece un aplauso, y dice lo que ha tardado', async ($, on) => {
  const m = await escena($, on)
  await $.turn.start({ text: 'hola', turnId: 't1' })
  await m.trabaja(true)
  await m.fin() // sin nadie que la dibuje, el tiempo pasa mas deprisa
  for (let k = 0; k < 25; k++) await m.reloj.advance(10_000)
  await m.vuelve()
  await $.turn.complete({ answer: 'ya', durationMs: 1, isAborted: false, turnId: 't1', reason: 'answer' })
  await m.trabaja(false)
  expect(await m.pasan(40)).toEqual(['pensar', 'aplaudir', 'reposo'])
  expect(m.s.visto.at(-1)).toContain('¡listo! 4 min')
  await m.pasan(60)
  expect(m.s.visto.at(-1)!.includes('listo')).toBe(false)
  await m.fin()
})

const HERRAMIENTAS: [string, object, Gesto][] = [
  ['Read', { file_path: 'a' }, 'buscar'],
  ['Grep', { pattern: 'a' }, 'buscar'],
  ['ToolSearch', { query: 'a' }, 'buscar'],
  ['WebSearch', { query: 'a' }, 'navegar'],
  ['WebFetch', { url: 'https://a.es', prompt: 'a' }, 'navegar'],
  ['mcp__cosas__mira', {}, 'navegar'],
  ['Edit', { file_path: 'a', old_string: 'a', new_string: 'b' }, 'editar'],
  ['Write', { file_path: 'a', content: 'b' }, 'editar'],
  ['Bash', { command: 'python a.py' }, 'comando'],
  ['Bash', { command: 'npm test' }, 'probar'],
  ['Bash', { command: 'npm install' }, 'instalar'],
  ['Bash', { command: 'ssh web uptime' }, 'llamar'],
  ['PowerShell', { command: 'git push' }, 'cohete'],
  ['Agent', { description: 'a', prompt: 'b' }, 'dirigir'],
  ['TaskCreate', { subject: 'a', description: 'b' }, 'anotar'],
  ['AskUserQuestion', { questions: [] }, 'preguntar'],
]
for (const [herramienta, datos, gesto] of HERRAMIENTAS)
  test(`mientras usa ${herramienta}${'command' in datos ? ` (${String(datos.command)})` : ''}: ${gesto}`, async ($, on) => {
    let acaba = () => {}
    const espera = new Promise<void>(r => (acaba = r))
    const dado = { ref: 7, result: { algo: [1, 2] }, text: 'bien' }
    on('tool.call', async () => (await espera, dado) as never)
    const m = await escena($, on)
    await m.trabaja(true)
    expect(await m.pasan(15)).toEqual(['pensar'])
    const uso = $.tool.call({ tool: herramienta, ...datos } as never)
    expect(await m.pasan(50)).toEqual(['pensar', gesto])
    acaba()
    expect(await uso).toMatchObject(dado) // el resultado pasa tal cual
    await m.indicador('requesting')
    expect((await m.pasan(30)).at(-1)).toBe('pensar')
    await m.fin()
  })

test('una herramienta de un instante tambien se ve, y las seguidas no parpadean', async ($, on) => {
  on('tool.call', () => ({ ref: 1, result: {}, text: '' }) as never)
  const m = await escena($, on)
  await m.trabaja(true)
  await m.pasan(15)
  await $.tool.call({ tool: 'Read', file_path: 'a' })
  const vistos: Gesto[] = []
  for (let k = 0; k < 40; k++) vistos.push((await m.pasan(1))[0]!)
  expect(vistos.filter(g => g === 'buscar').length >= 12).toBe(true)
  expect(vistos.at(-1)).toBe('pensar')
  // Una distinta cada dos decimas: cada gesto aguanta mas de un segundo.
  const cambios: Gesto[] = []
  for (let k = 0; k < 30; k++) {
    await $.tool.call(k % 2 ? { tool: 'Read', file_path: 'a' } : { tool: 'Bash', command: 'make' })
    cambios.push(...(await m.pasan(2)))
  }
  const tandas = cambios.filter((g, k) => g !== cambios[k - 1]).length
  expect(tandas <= 60 / 12 + 1).toBe(true)
  await m.fin()
})

test('si algo falla se lleva la mano a la nuca; si se le niega, para', async ($, on) => {
  let texto = 'Exit code 1'
  on('tool.call', () => ({ ref: 1, result: {}, text: texto, isError: true }) as never)
  const m = await escena($, on)
  await m.trabaja(true)
  await m.pasan(15)
  expect((await $.tool.call({ tool: 'Bash', command: 'false' })).isError).toBe(true)
  expect(await m.pasan(25)).toContain('fallar')
  await m.pasan(30)
  texto = "The user doesn't want to proceed with this tool use."
  await $.tool.call({ tool: 'Bash', command: 'rm' })
  const vistos = await m.pasan(25)
  expect(vistos).toContain('parar')
  expect(vistos.includes('fallar')).toBe(false)
  await m.fin()
})

test('una herramienta que revienta no la deja colgada, y el error sigue su camino', async ($, on) => {
  on('tool.call', () => {
    throw new Error('zas')
  })
  const m = await escena($, on)
  await m.trabaja(true)
  await m.pasan(15)
  await $.tool.call({ tool: 'Bash', command: 'x' }).catch(() => undefined)
  expect((await m.pasan(60)).at(-1)).toBe('pensar')
  await m.fin()
})

test('pide permiso en el momento, pregunta cuando toca, y un menu abierto no es nada', async ($, on) => {
  const m = await escena($, on)
  await m.trabaja(true)
  await m.pasan(5)
  await $.session.state({ status: 'waiting', waitingFor: 'permission prompt' })
  expect(await m.pasan(PRONTO)).toEqual(['pensar', 'esperar'])
  await $.session.state({ status: 'busy' })
  expect((await m.pasan(20)).at(-1)).toBe('pensar')
  await $.session.state({ status: 'waiting', waitingFor: 'input needed' })
  expect((await m.pasan(20)).at(-1)).toBe('preguntar')
  await m.trabaja(false)
  await $.session.state({ status: 'idle' })
  expect((await m.pasan(20)).at(-1)).toBe('reposo')
  await $.session.state({ status: 'waiting', waitingFor: 'dialog open' })
  expect(await m.pasan(5)).toEqual(['reposo'])
  await m.fin()
})

test('al compactar ve estrellas, salvo si es por adelantado', async ($, on) => {
  let acaba = () => {}
  on('session.compact', async (_, e) => {
    await new Promise<void>(r => (acaba = r))
    return { messages: e.messages }
  })
  const m = await escena($, on)
  await m.trabaja(true)
  await m.pasan(15)
  const antes = $.session.compact({ trigger: 'precompute', messages: CHARLA })
  expect(await m.pasan(20)).toEqual(['pensar'])
  acaba()
  await antes
  const una = $.session.compact({ trigger: 'auto', messages: CHARLA })
  expect((await m.pasan(20)).at(-1)).toBe('compactar')
  acaba()
  await una
  expect((await m.pasan(30)).at(-1)).toBe('pensar')
  await m.fin()
})

test('con agentes por detras dirige, sin confundir lo que hacen ellos con lo suyo', async ($, on) => {
  const m = await escena($, on)
  await $.turn.start({ text: 'busca', turnId: 'a', agentId: 'ag1' })
  await $.turn.start({ text: 'busca', turnId: 'b', agentId: 'ag2' })
  expect((await m.pasan(20)).at(-1)).toBe('dirigir')
  await $.turn.complete({ answer: 'ya', durationMs: 1, isAborted: false, turnId: 'a', agentId: 'ag1', reason: 'answer' })
  expect(await m.pasan(20)).toEqual(['dirigir'])
  await $.turn.complete({ answer: 'ya', durationMs: 1, isAborted: false, turnId: 'b', agentId: 'ag2', reason: 'answer' })
  expect((await m.pasan(20)).at(-1)).toBe('reposo')
  // Uno del que nunca se oye el final: al quedarse parada la sesion se olvida.
  await $.turn.start({ text: 'busca', turnId: 'c', agentId: 'ag3' })
  expect((await m.pasan(20)).at(-1)).toBe('dirigir')
  await $.session.state({ status: 'idle' })
  expect((await m.pasan(20)).at(-1)).toBe('reposo')
  await m.fin()
})

test('no celebra si quedan agentes, ni saluda al aviso de que han acabado', async ($, on) => {
  const m = await escena($, on)
  await m.trabaja(true)
  await m.pasan(20)
  await $.turn.start({ text: 'busca', turnId: 'a', agentId: 'ag1' })
  await $.turn.complete({ answer: 'en ello', durationMs: 1, isAborted: false, turnId: 't', reason: 'answer' })
  await m.trabaja(false)
  expect(await m.pasan(30)).toEqual(['pensar', 'dirigir'])
  await $.turn.complete({ answer: 'ya', durationMs: 1, isAborted: false, turnId: 'a', agentId: 'ag1', reason: 'answer' })
  await $.turn.start({ text: '<task-notification>\n<status>completed</status>', turnId: 't2' })
  await m.trabaja(true)
  expect(await m.pasan(20)).toEqual(['dirigir', 'pensar'])
  await $.turn.complete({ answer: 'listo', durationMs: 1, isAborted: false, turnId: 't2', reason: 'answer' })
  await m.trabaja(false)
  expect(await m.pasan(40)).toEqual(['pensar', 'celebrar', 'reposo'])
  await m.fin()
})

test('en un permiso sale al final de la conversacion, y al contestar no deja nada', async ($, on) => {
  const m = await monta($, on)
  await m.trabaja(true)
  await m.pasa(1500)
  await $.session.state({ status: 'waiting', waitingFor: 'permission prompt' })
  await m.pasa(100)
  expect(m.puestas.length).toBe(1)
  await m.abre(m.puestas[0]!)
  await m.pasa(1000)
  expect(cual(await m.enCuadro())[0]).toBe('esperar')
  await m.cierra()
  await m.abre('otra')
  expect(await m.enCuadro()).toBe(undefined)
  await m.cierra()
  await $.session.state({ status: 'busy' })
  await m.pasa(100)
  await m.abre(m.puestas[0]!)
  expect(await m.enCuadro()).toBe(undefined)
  await m.cierra()
  // El siguiente permiso, en una fila nueva; un cambio de motivo sin contestar, en la misma.
  await m.pasa(500)
  await $.session.state({ status: 'waiting', waitingFor: 'permission prompt' })
  await $.session.state({ status: 'waiting', waitingFor: 'sandbox request' })
  await m.pasa(100)
  expect([new Set(m.puestas).size, m.puestas.length]).toEqual([2, 2])
  await m.recta()
})

test('sin pantalla completa no pone nada en la conversacion', async ($, on) => {
  let puestas = 0
  on('ui.place', () => ((puestas += 1), { value: { isPlaced: true } }) as never)
  const m = await escena($, on)
  await m.trabaja(true, { columns: 120, rows: 40, isFullscreen: false })
  await m.pasan(5)
  await $.session.state({ status: 'waiting', waitingFor: 'permission prompt' })
  await m.pasan(5)
  expect(puestas).toBe(0)
  await m.fin()
})

test('en una pregunta sale encima del cuadro, que queda entero', async ($, on) => {
  const m = await escena($, on)
  await m.trabaja(true)
  await m.pasan(5)
  await $.session.state({ status: 'waiting', waitingFor: 'input needed' })
  await m.pasan(10)
  const [g, i] = m.imagen()
  expect(g).toBe('preguntar')
  for (const surface of ['terminal', 'desktop'] as const) {
    const ui = await $.ui.mount({ ...PREGUNTA, surface })
    const texto = JSON.stringify(await ui.drawn())
    expect(texto.split('"type":"engine"').length).toBe(2) // el cuadro del motor, una vez
    expect(texto.includes(JSON.stringify(CUADROS.preguntar[1][i]!).slice(1, -1))).toBe(surface === 'terminal')
    await ui.unmount()
  }
  await m.fin()
})

test('a pantalla completa, en una pregunta sale encima de ella, y si despues viene un permiso, en su fila', async ($, on) => {
  const m = await monta($, on)
  await m.trabaja(true)
  await m.pasa(1500)
  await $.session.state({ status: 'waiting', waitingFor: 'input needed' })
  await m.pasa(100)
  await m.quita('pie')
  const cuadro = await $.ui.mount({ ...PREGUNTA, viewport: VENTANA })
  for (let k = 0; k < 40; k++) {
    await cuadro.advance(40)
    await m.pasa(50)
  }
  expect(cual(JSON.parse(JSON.stringify((await cuadro.find({ type: 'Text', in: 'cuadro' }))!.text)))[0]).toBe('preguntar')
  await m.abre(m.puestas[0]!)
  expect(await m.enCuadro()).toBe(undefined) // en un sitio, no en los dos
  await cuadro.unmount()
  await $.session.state({ status: 'waiting', waitingFor: 'permission prompt' })
  await m.pasa(1500)
  expect(cual(await m.enCuadro())[0]).toBe('esperar')
  await m.recta()
})

test('al pararla levanta las manos una sola vez', async ($, on) => {
  const m = await escena($, on)
  await m.trabaja(true)
  await m.pasan(20)
  await $.session.stop({ isTurnRunning: true })
  await $.turn.complete({ answer: '', durationMs: 1, isAborted: true, turnId: 't', reason: 'aborted' })
  await m.trabaja(false)
  expect(await m.pasan(40)).toEqual(['pensar', 'parar', 'reposo'])
  await m.fin()
})

test('escribir un archivo largo es teclear; una orden corta, no', async ($, on) => {
  const m = await escena($, on)
  await m.trabaja(true)
  await m.indicador('thinking')
  await m.pasan(20)
  await m.indicador('tool-input')
  expect(await m.pasan(8)).toEqual(['pensar'])
  expect((await m.pasan(20)).at(-1)).toBe('editar')
  await m.fin()
})

test('cuando ya casi no cabe la conversacion se agobia, una vez', async ($, on) => {
  const m = await escena($, on)
  await m.pasan(10)
  m.s.uso = { ...m.s.uso, context: { window: 1_000_000, tokens: 920_000, percent: 92 } }
  expect(await m.pasan(100)).toContain('agobio')
  expect(m.s.visto.at(-1)).toContain('/compact')
  await m.pasan(30)
  expect((await m.pasan(120)).includes('agobio')).toBe(false)
  expect(suya(m.s.visto.at(-1)).length > 0).toBe(true)
  await m.fin()
})

test('/miku: lo hace, lo dice al lado y ensena lo que sabe hacer', async ($, on) => {
  const m = await escena($, on)
  await m.pasan(5)
  const pide = (args: string) => $.command.run({ command: 'miku', args, origin: { kind: 'composer' }, presentation: { isFullscreen: false, columns: 120 } } as never) as Promise<{ text?: string }>
  expect((await pide('')).text).toContain('/miku baila')
  expect((await pide('el pino')).text).toContain('no lo sé hacer')
  expect((await pide('beso')).text).toBe('♥')
  expect(await m.pasan(35)).toContain('beso')
  expect(m.s.visto.at(-1)).toContain('♥')
  expect((await pide('pasea')).text).toContain('/tui fullscreen')
  await m.fin()
  await m.pasan(1).catch(() => undefined)
})
