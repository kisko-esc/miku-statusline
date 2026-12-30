// Los textos de la status line: los datos de la sesion, a su lado.
import { expect, test } from 'claude-code/testing'
import { CUADROS, LINEAS } from './imagenes'
import { CABECERA, FIN, ORDEN, PIE, cabecera, cual, props, sesion } from './pruebas'

const VERDE = '\u001b[38;2;57;197;187m♪ '
const ROSA = '\u001b[38;2;230;60;120m♫ '
const GRIS = '\u001b[90m· '
const NOTAS = [VERDE + GRIS + ROSA + GRIS + FIN, GRIS + VERDE + GRIS + ROSA + FIN]

const QUIEN = '\u001b[01;32mana@pc-1\u001b[0m:\u001b[01;34m~/Obra/web\u001b[0m'
const MODELO = '\u001b[33m⎇ main\u001b[0m | \u001b[36mOpus 5.6\u001b[0m ⚡ · medium · auto'
const LIMITES = '7d \u001b[33m57%\u001b[0m · $1.50'
const CONTEXTO = 'ctx \u001b[31m85%\u001b[0m (850k/1000k)'

// Como queda con esa imagen de reposo y esos textos, repartidos segun las lineas que haya.
const lineas: number = LINEAS
const reparte = (notas: string, quien: string, modelo: string, limites: string, contexto: string) =>
  lineas === 5 ? [notas, quien, modelo, limites, contexto]
  : lineas === 4 ? [`${quien}  ${notas}`, modelo, limites, contexto]
  : [`${quien}  ${notas}`, modelo, [limites, contexto].filter(Boolean).join(' | ')]
const [cursiva, reposo] = CUADROS.reposo
const pinta = (imagen: number, texto: string[]) =>
  reposo[imagen]!.split('\n').map((c, i) => `${FIN}${cursiva ? `\u001b[3m${c}\u001b[23m` : c}  ${texto[i]}`).join('\n')

test('pinta a Miku con los datos de la sesion y la mueve cada decima', async ($, on) => {
  const { s, reloj } = sesion(on)
  const ui = await $.ui.mount({ ...PIE, props: props() })
  await reloj.settle()
  expect(s.visto.at(-1)).toBe(pinta(0, reparte(NOTAS[0]!, QUIEN, MODELO, LIMITES, CONTEXTO)))
  await reloj.advance(100)
  const [, i] = cual(s.visto.at(-1))
  expect(i <= 2).toBe(true)
  expect(s.visto.at(-1)).toBe(pinta(i, reparte(NOTAS[0]!, QUIEN, MODELO, LIMITES, CONTEXTO)))
  await reloj.advance(1000)
  expect(s.visto.at(-1)).toBe(pinta(i + 20, reparte(NOTAS[1]!, QUIEN, MODELO, LIMITES, CONTEXTO)))
  await ui.unmount()
})

test('si la fuente puesta es la de otro tamano, solo texto', async ($, on) => {
  const { s, reloj } = sesion(on)
  s.activa = s.activa.replace(/^\d/, d => (d === '4' ? '3' : '4'))
  const ui = await $.ui.mount({ ...PIE, props: props() })
  await reloj.advance(1000)
  expect(s.visto).toEqual([`${QUIEN}\n${MODELO} | ${LIMITES} | ${CONTEXTO}`])
  await ui.unmount()
})

test('lo que falta no se inventa: sin git, sin limites, sin contexto ni coste', async ($, on) => {
  const { s, reloj } = sesion(on)
  s.copia = null
  s.ajustes = {}
  s.uso = { startedAt: 0, context: { window: 200_000 }, rateLimits: [] }
  const ui = await $.ui.mount({ ...PIE, props: props() })
  await reloj.settle()
  expect(s.visto.at(-1)).toBe(pinta(0, reparte(NOTAS[0]!, QUIEN, '\u001b[36mOpus 5.6\u001b[0m ⚡ · default · auto', '7d –', '')))
  await ui.unmount()
})

test('la rama: worktree, HEAD suelto y nombres de modelo', async ($, on) => {
  const { s, reloj } = sesion(on)
  const linea = async () => {
    const ui = await $.ui.mount({ ...PIE, props: props() })
    await reloj.advance(5000)
    await ui.unmount()
    return s.visto.at(-1)!.split('\n')[lineas === 5 ? 2 : 1]!.replace(/^.*?  (?=\u001b\[3[36]m)/, '')
  }
  s.copia = { ...s.copia!, mainRoot: 'C:/Users/Ana/Obra/principal', branch: 'arreglo-1' }
  expect(await linea()).toBe('\u001b[33m⎇ arreglo-1 (wt:web)\u001b[0m | \u001b[36mOpus 5.6\u001b[0m ⚡ · medium · auto')
  s.copia = { ...s.copia!, mainRoot: null, branch: null }
  s.modelo = 'claude-sonnet-4-20250514'
  expect(await linea()).toBe('\u001b[33m⎇ abcdef1\u001b[0m | \u001b[36mSonnet 4\u001b[0m ⚡ · medium · auto')
  s.copia = null
  s.modelo = 'us.anthropic.claude-haiku-5-5-v1:0'
  expect(await linea()).toBe('\u001b[36mHaiku 5.5\u001b[0m ⚡ · medium · auto')
  s.modelo = 'otro-modelo'
  expect(await linea()).toBe('\u001b[36motro-modelo\u001b[0m ⚡ · medium · auto')
})

test('sin la fuente o en una ventana pequena: dos lineas de texto y ningun redibujo', async ($, on) => {
  const { s, reloj } = sesion(on)
  const dos = `${QUIEN}\n${MODELO} | ${LIMITES} | ${CONTEXTO}`
  for (const [activa, p] of [
    ['', {}],
    [`${LINEAS} Miku Status Line 0000\n`, {}], // las imagenes son ya de otra fuente
    [s.activa, { maxRows: LINEAS - 1 }],
  ] as [string, object][]) {
    s.activa = activa
    s.visto.length = 0
    const ui = await $.ui.mount({ ...PIE, props: props(p) })
    await reloj.advance(1000)
    expect(s.visto).toEqual([dos])
    await ui.unmount()
  }
})

test('en VS Code, que no usa la fuente, solo texto', async ($, on) => {
  const { s, reloj } = sesion(on, { TERM_PROGRAM: 'vscode' })
  const ui = await $.ui.mount({ ...PIE, props: props() })
  await reloj.advance(1000)
  expect(s.visto).toEqual([`${QUIEN}\n${MODELO} | ${LIMITES} | ${CONTEXTO}`])
  await ui.unmount()
})

test('no toca la que ponga la organizacion', async ($, on) => {
  const { s, reloj } = sesion(on)
  const ui = await $.ui.mount({ ...PIE, props: props({ isManaged: true, text: 'suya' }) })
  await reloj.advance(1000)
  expect(s.visto).toEqual(['suya'])
  await ui.unmount()
})

test('mira los datos cada 5 segundos, y no en cada imagen', async ($, on) => {
  const { s, reloj } = sesion(on)
  const ui = await $.ui.mount({ ...PIE, props: props() })
  await reloj.advance(4900)
  expect(s.lecturas).toBe(1)
  s.uso = { ...s.uso, cost: { usd: 2 } }
  await reloj.advance(100)
  expect(s.lecturas).toBe(2)
  expect(s.visto.at(-1)).toContain('$2.00')
  await ui.unmount()
})

test('el contexto se mide hasta donde compacta Claude, que se pregunta cada minuto y al acabar el turno', async ($, on) => {
  const { s, reloj } = sesion(on)
  on('session.measure', (_, e) => ({ changed: e.changed }))
  s.tope = 400_000
  s.uso = { ...s.uso, context: { window: 1_000_000, tokens: 43_613, percent: 4 } }
  const ui = await $.ui.mount({ ...PIE, props: props() })
  await reloj.advance(20_000)
  expect(s.visto.at(-1)).toContain('ctx \u001b[32m11%\u001b[0m (44k/1000k)')
  expect(s.desgloses).toBe(1)
  await reloj.advance(45_000)
  expect(s.desgloses).toBe(2)
  s.tope = 80_000
  await $.session.measure({ context: s.uso.context, rateLimits: [], changed: ['context'] })
  await reloj.advance(100)
  expect(s.visto.at(-1)).toContain('ctx \u001b[33m55%\u001b[0m (44k/1000k)')
  expect(s.desgloses).toBe(3)
  await ui.unmount()
})

test('el esfuerzo sale de la cabecera, de /effort y del final de cada turno', async ($, on) => {
  const { s, reloj } = sesion(on)
  on('command.run', { command: 'effort' }, () => ({}))
  on('classic.Stop', () => ({}))
  const ui = await $.ui.mount({ ...PIE, props: props() })
  const nivel = async () => {
    await reloj.advance(100)
    return s.visto.at(-1)!.match(/⚡ · (\S+) ·/)?.[1]
  }
  expect(await nivel()).toBe('medium')
  const c = await $.ui.mount({ ...CABECERA, props: cabecera('Opus 5.6 with max effort') })
  expect(await nivel()).toBe('max')
  await c.unmount()
  const copia = await $.ui.mount({ ...CABECERA, props: cabecera('Opus 5.6 with low effort', false) })
  expect(await nivel()).toBe('max')
  await copia.unmount()
  await $.command.run({ ...ORDEN, command: 'effort', args: 'xhigh' })
  expect(await nivel()).toBe('xhigh')
  s.ajustes = { effortLevel: 'high' }
  await $.command.run({ ...ORDEN, command: 'effort', args: '' })
  expect(await nivel()).toBe('high')
  await $.classic.Stop({ stop_hook_active: false, effort: { level: 'low' } })
  expect(await nivel()).toBe('low')
  await ui.unmount()
})

test('cargado a media sesion, el esfuerzo es el de la ultima respuesta', async ($, on) => {
  const { s, reloj } = sesion(on)
  s.transcripcion = `{"effort":"low"}\n${'x'.repeat(1_000_000)}\n{"effort":"high"}\n{"effort":"max"}\n{"text":"\\"effort\\":\\"low\\""}\n`
  const ui = await $.ui.mount({ ...PIE, props: props() })
  await reloj.settle()
  expect(s.visto.at(-1)).toContain('⚡ · max · auto')
  await ui.unmount()
})

test('se mueve siempre, aunque la sesion lleve mas de una hora parada, y vuelve al caber de nuevo', { timeoutMs: 60_000 }, async ($, on) => {
  const { s, reloj } = sesion(on)
  // Lo monta, deja pasar el tiempo, cuenta cuantas veces se redibuja y lo desmonta (sin montar, el tiempo pasa mas deprisa).
  const redibujos = async (ms: number, cambios = {}) => {
    const ui = await $.ui.mount({ ...PIE, props: props(cambios) })
    await reloj.settle()
    const antes = s.visto.length
    await reloj.advance(ms)
    await ui.unmount()
    return s.visto.length - antes
  }
  expect(await redibujos(1000)).toBe(10)
  for (let i = 0; i < 65; i++) await reloj.advance(60_000)
  expect(await redibujos(1000)).toBe(10)
  expect(await redibujos(1000, { maxRows: LINEAS - 1 })).toBe(0)
  expect(await redibujos(1000)).toBe(10)
  expect(await redibujos(1000, { isWorking: true })).toBe(10)
})

test('al empezar saluda, y al rato vuelven las notas', async ($, on) => {
  const { s, reloj } = sesion(on)
  const ui = await $.ui.mount({ ...PIE, props: props() })
  await $.session.start({ cwd: 'C:\\x', surface: 'terminal', isInteractive: true })
  await reloj.advance(500)
  expect(s.visto.at(-1)).toMatch(/\u001b\[38;2;57;197;187m¡[^♪]+!\u001b\[0m/)
  await reloj.advance(9000)
  expect(s.visto.at(-1)).toMatch(/♪.*♫|♫.*♪/)
  await ui.unmount()
})
