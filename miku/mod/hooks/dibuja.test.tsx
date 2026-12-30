// A pantalla completa: se la dibuja aparte, a 20 imagenes por segundo, y nota el raton y lo que se escribe.
import { expect, test } from 'claude-code/testing'
import { FPS, LARGO, REJILLA, type Gesto } from './frames'
import { COLUMNAS, LINEAS } from './imagenes'
import { FIN, TIC, cual, fueraYa, monta, suya, type Ventana } from './pruebas'

const { columnas: COLS } = REJILLA
const CENTRO = ((REJILLA.filas - 1) / 2) * COLS + (COLS - 1) / 2
const gesto = async (m: Ventana) => cual(await m.cajon())[0]
const casilla = async (m: Ventana) => {
  const [g, i] = cual(await m.cajon())
  return g === 'mirar' ? [Math.floor(i / 2) % COLS, Math.floor(i / 2 / COLS)] : undefined
}
// Los gestos que se ven, sin repetir, mientras pasa ese tiempo.
const pasan = async (m: Ventana, ms: number) => {
  const vistos: Gesto[] = []
  for (let k = 0; k < ms; k += 50) {
    await m.pasa(50)
    const g = await gesto(m)
    if (vistos.at(-1) !== g) vistos.push(g)
  }
  return vistos
}

test('se mueve sola, y la status line solo cambia una vez por segundo, con ella quieta debajo', async ($, on) => {
  const m = await monta($, on)
  await m.pasa(1000)
  const antes = m.s.visto.length, vistas = new Set<string>()
  for (let k = 0; k < 2 * FPS; k++) {
    await m.pasa(50)
    vistas.add(await m.cajon())
  }
  expect(vistas.size).toBe(2 * FPS)
  expect(m.s.visto.length - antes).toBe(2)
  expect(cual(m.s.visto.at(-1))).toEqual(['reposo', 0])
  expect(m.s.visto.at(-1)!.split('\n').every(l => l.startsWith(FIN))).toBe(true)
  await m.recta()
})

test('si Claude rechaza lo que guarda, porque aun esta dibujando, lo repite: no se queda quieta', async ($, on) => {
  let rechaza = 6
  on('state.set', { plugin: 'statusline' }, (_, e, next) => {
    if (e.key !== 'imagen' && rechaza-- > 0) return { deny: 'se esta dibujando' } as never
    return next(e)
  })
  const m = await monta($, on)
  await m.pasa(1000)
  expect(rechaza < 0).toBe(true)
  const antes = await m.cajon()
  await m.pasa(50)
  expect(await m.cajon()).not.toBe(antes)
  await m.recta()
})

test('hace lo mismo que Claude', async ($, on) => {
  let acaba = () => {}
  on('tool.call', async () => (await new Promise<void>(r => (acaba = r)), { ref: 1, result: {}, text: '' }) as never)
  const m = await monta($, on)
  await $.turn.start({ text: 'hola', turnId: 't1' })
  await m.trabaja(true)
  expect(await pasan(m, 3000)).toEqual(['reposo', 'recibir', 'pensar'])
  const uso = $.tool.call({ tool: 'Bash', command: 'npm test' })
  expect(await pasan(m, 1500)).toEqual(['pensar', 'probar'])
  acaba()
  await uso
  await $.turn.complete({ answer: 'ya', durationMs: 1, isAborted: false, turnId: 't1', reason: 'answer' })
  await m.trabaja(false)
  expect(await pasan(m, 5000)).toEqual(['probar', 'celebrar', 'reposo'])
  await m.recta()
})

test('sigue el raton con la vista, poco a poco, y se cansa si no se mueve', async ($, on) => {
  const m = await monta($, on)
  await m.pasa(1000)
  await m.raton('enter', COLUMNAS - 1, 0)
  await m.raton('move', COLUMNAS - 1, 0)
  const pasos: number[][] = []
  for (let k = 0; k < 30; k++) {
    await m.pasa(50)
    const c = await casilla(m)
    if (c) pasos.push(c)
  }
  expect(pasos[0]).toEqual([(COLS - 1) / 2, (REJILLA.filas - 1) / 2]) // empieza de frente
  expect(pasos.at(-1)).toEqual([COLS - 1, 0])
  for (const [k, [x, y]] of pasos.entries()) if (k) expect(Math.abs(x! - pasos[k - 1]![0]!) + Math.abs(y! - pasos[k - 1]![1]!) <= 2).toBe(true)
  await m.raton('move', 0, LINEAS - 1)
  await m.pasa(1200)
  expect(await casilla(m)).toEqual([0, REJILLA.filas - 1])
  const luego = await pasan(m, 7000)
  expect([luego[0], luego.length > 1, luego.at(-1) === 'mirar']).toEqual(['mirar', true, false])
  // Arrastrando, el raton sale del cajon y ella lo sigue hasta donde puede.
  await m.raton('move', COLUMNAS + 40, -30)
  await m.pasa(1200)
  expect(await casilla(m)).toEqual([COLS - 1, 0])
  await m.raton('move', -40, 30)
  await m.pasa(1200)
  expect(await casilla(m)).toEqual([0, REJILLA.filas - 1])
  await m.raton('leave', 5, 2)
  expect((await pasan(m, 1500)).at(-1) === 'mirar').toBe(false)
  await m.recta()
})

// Cuantos segundos se ve cada gesto, mientras pasa ese tiempo y con el raton haciendo algo en cada imagen.
const duran = async (m: Ventana, ms: number, mueve: (k: number) => Promise<void> = async () => {}) => {
  const vistos: [Gesto, number][] = []
  for (let k = 0; k * 50 < ms; k++) {
    await mueve(k)
    await m.pasa(50)
    const g = await gesto(m)
    if (vistos.at(-1)?.[0] !== g) vistos.push([g, 0])
    vistos.at(-1)![1] += 1 / FPS
  }
  return vistos
}
const cuanto = (vistos: [Gesto, number][], g: Gesto) => vistos.filter(v => v[0] === g).reduce((s, v) => s + v[1], 0)
// Como en la realidad: el raton llega, pulsa y sigue encima, moviendose un poco.
const pulsa = async (m: Ventana, x: number, y: number) => {
  await m.raton('move', x, y)
  await m.raton('down', x, y)
  await m.raton('up', x, y)
}
const tiembla = (m: Ventana, x: number, y: number) => (k: number) => (k % 3 ? Promise.resolve() : m.raton('move', x + (Math.floor(k / 3) % 2), y))

test('le gusta que la acaricien, y lo dice: empieza mientras la acarician y le dura al parar', async ($, on) => {
  const m = await monta($, on)
  await m.pasa(1000)
  // De un lado a otro de la cabeza sin parar, una columna por imagen.
  const vaiven = (k: number) => m.raton('move', 2 + Math.abs(((k + 8) % 16) - 8), 0)
  const mientras = await duran(m, 5000, vaiven)
  expect(mientras.at(-1)![0]).toBe('caricia')
  expect(cuanto(mientras, 'caricia') >= 3).toBe(true)
  expect(m.s.visto.at(-1)).toContain('♥')
  const luego = await duran(m, 5000)
  expect(luego.map(v => v[0])).toEqual(['caricia', 'mirar']) // el raton sigue ahi
  expect(luego[0]![1] >= 2.9).toBe(true)
  await m.recta()
})

test('tambien si la acarician despacio, pero no por pasar por encima', async ($, on) => {
  const m = await monta($, on)
  await m.pasa(1000)
  expect(cuanto(await duran(m, 3000, k => (k < 8 ? m.raton('move', 2 + k, 1) : Promise.resolve())), 'caricia')).toBe(0)
  await m.raton('leave', 12, 1)
  await m.pasa(3000)
  // Casi un segundo en cada direccion.
  expect(cuanto(await duran(m, 5000, k => (k % 2 ? Promise.resolve() : m.raton('move', 2 + Math.abs(((k / 2 + 8) % 16) - 8), 0))), 'caricia') >= 1.5).toBe(true)
  await m.recta()
})

test('lo que le provocan al tocarla se ve entero, aunque el puntero siga encima', async ($, on) => {
  const m = await monta($, on)
  await m.pasa(1000)
  // En la cabeza: un respingo.
  await pulsa(m, 6, 0)
  const toque = await duran(m, 5000, tiembla(m, 6, 0))
  expect(toque.map(v => v[0])).toEqual(['reposo', 'toque', 'mirar'])
  expect(toque[0]![1] <= 0.21).toBe(true) // reacciona en el momento
  expect(Math.abs(cuanto(toque, 'toque') - LARGO.toque / FPS) < 0.11 && LARGO.toque / FPS >= 2.5).toBe(true)
  // En el cuerpo: cosquillas, mientras siga y un rato mas.
  await m.raton('leave', 6, 3)
  await m.pasa(4000)
  await pulsa(m, 6, LINEAS - 1)
  const uno = await duran(m, 5000)
  expect(cuanto(uno, 'cosquillas') >= 3).toBe(true)
  expect(uno.at(-1)![0]).toBe('mirar')
  await pulsa(m, 6, LINEAS - 1)
  const mas = await duran(m, 6000, tiembla(m, 6, LINEAS - 1))
  expect(cuanto(mas, 'cosquillas') >= 5.5).toBe(true)
  await m.recta()
})

test('si no paran se enfada, y tambien se ve entero; si le dan en otro sitio, cambia', async ($, on) => {
  const m = await monta($, on)
  await m.pasa(1000)
  for (let k = 0; k < 5; k++) {
    await pulsa(m, 6, 0)
    await m.pasa(200)
    if (k < 4) expect(await gesto(m)).toBe('toque') // cada toque se nota
  }
  const enfado = await duran(m, 6000, async k => {
    await tiembla(m, 6, 0)(k)
    if (k === 20) await pulsa(m, 6, 0) // y ahora no hace caso
  })
  expect(Math.abs(cuanto(enfado, 'enfado') - LARGO.enfado / FPS) < 0.3 && LARGO.enfado / FPS >= 4).toBe(true)
  await m.raton('leave', 6, 0)
  await m.pasa(4000)
  await pulsa(m, 6, 0)
  await m.pasa(800)
  await pulsa(m, 6, LINEAS - 1)
  expect((await duran(m, 1500)).map(v => v[0])).toEqual(['toque', 'cosquillas'])
  await pulsa(m, 6, 0)
  expect((await duran(m, 1500)).map(v => v[0])).toEqual(['cosquillas', 'toque'])
  await m.recta()
})

test('la tocan mientras Claude trabaja: reacciona y sigue con lo suyo', async ($, on) => {
  const m = await monta($, on)
  await m.pasa(1000)
  await $.turn.start({ text: 'hola', turnId: 't1' })
  await m.trabaja(true)
  await m.pasa(3000)
  expect(await gesto(m)).toBe('pensar')
  await pulsa(m, 6, 0)
  await m.raton('leave', 6, 0)
  const vistos = await duran(m, 5000)
  expect(vistos.map(v => v[0])).toEqual(['pensar', 'toque', 'pensar'])
  expect(cuanto(vistos, 'toque') >= LARGO.toque / FPS - 0.11).toBe(true)
  await m.recta()
})

test('mira lo que se escribe en el prompt, si no esta trabajando', async ($, on) => {
  const m = await monta($, on)
  await m.pasa(1000)
  const mira = async (texto: string) => {
    await m.escribe(texto)
    await m.pasa(1800)
    return casilla(m)
  }
  const cerca = (await mira('ho'))!, lejos = (await mira('hola, que tal estas hoy, que tengo aqui una cosa'))!
  expect([cerca[1], lejos[1], cerca[0]! < lejos[0]!, lejos[0]]).toEqual([0, 0, true, COLS - 1])
  expect((await pasan(m, 3500)).at(-1) === 'mirar').toBe(false) // deja de escribir
  await m.escribe('')
  await m.trabaja(true)
  await m.pasa(1500)
  await m.escribe('otra cosa')
  expect(await pasan(m, 1500)).toEqual(['pensar'])
  await m.recta()
})

test('con la ventana detras de otra se mueve igual, con la mitad de imagenes', async ($, on) => {
  const m = await monta($, on)
  await m.pasa(1000)
  await m.foco(false)
  const vistas: number[] = []
  for (let k = 0; k < 20; k++) {
    await m.pasa(50)
    vistas.push(cual(await m.cajon())[1])
  }
  expect(new Set(vistas).size >= 10 && new Set(vistas).size <= 11).toBe(true)
  expect(vistas.at(-1)! - vistas[0]! >= 18).toBe(true)
  await m.recta()
})

test('si se quita y se pone otra vez sigue por donde iba, sin repetir lo que ya paso', async ($, on) => {
  const m = await monta($, on)
  await $.session.start({ cwd: 'C:\\x', surface: 'terminal', isInteractive: true })
  expect(await pasan(m, 3000)).toEqual(['reposo', 'saludar', 'reposo'])
  const [g, i] = cual(await m.cajon())
  await m.quita('pie')
  await m.vuelvePie()
  await m.pasa(50)
  const [g2, i2] = cual(await m.cajon())
  expect([g2, i2 >= i && i2 < i + 5]).toEqual([g, true])
  await m.pasa(1000)
  await m.quita('pie')
  await m.pasa(5000)
  await m.vuelvePie()
  expect((await pasan(m, 2000)).includes('saludar')).toBe(false)
  await m.recta()
})

test('al dejar la pantalla completa sigue en el texto', async ($, on) => {
  const m = await monta($, on)
  await m.pasa(1000)
  await m.enPequeno()
  const vistas = new Set<string>()
  for (let k = 0; k < 10; k++) {
    await m.reloj.advance(100)
    vistas.add(suya(m.s.visto.at(-1)))
  }
  expect(vistas.size >= 9).toBe(true)
  await m.pasa(100)
  expect(await m.hay('caja')).toBe(false)
  await m.recta()
})

test('paseando no se queja nadie: cada pieza oye su reloj entre imagen e imagen', { timeoutMs: 30_000 }, async ($, on) => {
  const m = await monta($, on)
  await m.sale('u1', true)
  await fueraYa(m)
  await m.pasa(3000)
  expect(await m.escena()).toEqual(expect.any(String))
  expect(TIC < 1000 / FPS).toBe(true)
  expect(CENTRO % 1).toBe(0)
  await m.recta()
})
