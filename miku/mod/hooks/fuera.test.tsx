// Lo que hace Miku por pasar el rato, en su cajon y fuera de el, sin dibujarlo.
import { expect, test } from 'claude-code/testing'
import { siembra } from './azar'
import { fija } from './fechas'
import { CALMAS, FPS, LARGO, LIENZO, type Escena, type Gesto } from './frames'
import * as fuera from './fuera'
import { NADA, type Hechos } from './hechos'
import { LINEAS, SUYAS } from './imagenes'
import * as miku from './miku'
import { DOS_LINEAS, ESQUINA, RAYA, esquina, raya } from './pruebas'

const MINUTO = 60 * FPS
type Tanda = { que: string; de: number; a: number; cuanto: number; cuando: number }
// Lo que hace mientras pasan esas imagenes, junto lo seguido.
function mira(imagenes: number) {
  const tandas: Tanda[] = []
  for (let k = 0; k < imagenes; k++) {
    miku.avanza()
    const { gesto, i } = miku.imagen(), u = tandas.at(-1)
    if (u?.que === gesto) Object.assign(u, { a: i, cuanto: u.cuanto + 1 })
    else tandas.push({ que: gesto, de: i, a: i, cuanto: 1, cuando: k })
  }
  return tandas
}
let sucesos = 0
const pasa = (que: Gesto, mas: Partial<Hechos> = {}) => miku.sabe({ ...NADA, ...mas, suceso: [++sucesos, que] })
// Trabaja un momento, para que empiece otra vez a no tener nada que hacer.
const despierta = (hasta: Date) => {
  fija(hasta)
  miku.sabe({ ...NADA, turno: true })
  mira(3 * FPS)
  miku.sabe(NADA)
  mira(FPS)
}

test('sin nada que hacer hace un poco de todo, con descansos, y baila solo a ratos', () => {
  siembra(7)
  despierta(new Date(2027, 2, 9, 17))
  const tandas = mira(30 * MINUTO)
  const cuanto = (g: string) => tandas.filter(x => x.que === g).reduce((n, x) => n + x.cuanto, 0)
  expect(new Set(tandas.map(x => x.que)).size).toBe(15) // los 13 de la bolsa, reposar y dormir
  expect(cuanto('baile') > 0 && cuanto('baile') < 30 * MINUTO * 0.12).toBe(true)
  const actos = tandas.filter(x => x.que !== 'reposo').map(x => x.que)
  expect(actos.some((x, k) => x === actos[k + 1])).toBe(false)
  for (const [k, x] of tandas.entries()) {
    if (k && x.que !== 'reposo' && tandas[k - 1]!.que !== 'dormir') expect(tandas[k - 1]!.que).toBe('reposo')
    if (k && x.que === 'reposo' && k < tandas.length - 1) expect(x.cuanto >= 2.8 * FPS && x.cuanto <= 6.5 * FPS).toBe(true)
    // El baile, de un momento de calma al siguiente.
    if (x.que === 'baile') expect([CALMAS.includes(x.de), CALMAS.includes((x.a + 1) % LARGO.baile)]).toEqual([true, true])
    if (x.que === 'dormir') expect([x.cuando > 7.9 * MINUTO, tandas[k + 1]?.que ?? 'estirar']).toEqual([true, 'estirar'])
  }
})

test('en las fiestas y de noche hace tambien lo suyo, y a las doce menos dos toma las uvas', () => {
  const hace = (d: Date, minutos: number) => {
    siembra(5)
    despierta(d)
    mira(6 * MINUTO) // para que se acabe lo que quedara de otro dia
    despierta(d)
    return new Set(mira(minutos * MINUTO).map(x => x.que))
  }
  const FIESTAS = ['navidad', 'brindis', 'cumple', 'uvas']
  const fiestas = (d: Date) => FIESTAS.filter(x => hace(d, 7).has(x))
  expect(fiestas(new Date(2027, 2, 9, 17))).toEqual([])
  expect(fiestas(new Date(2026, 11, 28, 12))).toEqual(['navidad'])
  expect(fiestas(new Date(2027, 0, 6, 12))).toEqual(['navidad'])
  expect(fiestas(new Date(2027, 0, 7, 12))).toEqual([])
  expect(fiestas(new Date(2026, 11, 31, 22))).toEqual(['navidad', 'brindis'])
  expect(fiestas(new Date(2027, 0, 1, 12))).toEqual(['navidad', 'brindis'])
  expect(fiestas(new Date(2027, 7, 31, 12))).toEqual(['cumple'])
  siembra(9)
  despierta(new Date(2026, 11, 31, 23, 50))
  mira(FPS)
  fija(new Date(2026, 11, 31, 23, 58))
  expect(mira(4 * FPS).at(-1)!.que).toBe('uvas')
  fija(new Date(2027, 0, 1, 0, 1))
  expect(mira(40 * FPS).at(-1)!.que === 'uvas').toBe(false)
  fija()
})

test('los gestos entran, se repiten sin la entrada y salen al reves; las reacciones salen enteras', () => {
  despierta(new Date(2027, 2, 9, 17))
  miku.sabe({ ...NADA, turno: true })
  const pensando = mira(4 * FPS).at(-1)!
  expect([pensando.que, pensando.de]).toEqual(['pensar', 0])
  const vistas: [string, number][] = []
  const pasos = (n: number) => Array.from({ length: n }, () => (miku.avanza(), vistas.push([miku.imagen().gesto, miku.imagen().i]), miku.imagen().i))
  // Al llegar al final vuelve justo detras de la entrada.
  const vuelta = pasos(2 * LARGO.pensar)
  const fin = vuelta.indexOf(LARGO.pensar - 1)
  expect(vuelta[fin + 1]).toBe(6)
  miku.sabe(NADA)
  const salida = pasos(6)
  expect(salida).toEqual([5, 4, 3, 2, 1, 0])
  miku.avanza()
  expect(miku.imagen()).toEqual({ gesto: 'reposo', i: 0 })
  mira(FPS)
  pasa('saludar')
  const saluda = mira(8 * FPS).find(x => x.que === 'saludar')!
  expect([saluda.de, saluda.a, saluda.cuanto]).toEqual([0, LARGO.saludar - 1, LARGO.saludar])
})

test('lo que se le pide con /miku lo hace en cuanto puede, y lo que ya paso no lo repite', () => {
  siembra(3)
  despierta(new Date(2027, 2, 9, 17))
  pasa('te')
  const te = mira(15 * FPS).find(x => x.que === 'te')!
  expect(te.cuanto >= 9 * FPS && te.cuanto <= 14 * FPS).toBe(true)
  // Trabajando, cuando acabe.
  despierta(new Date(2027, 2, 9, 17))
  miku.sabe({ ...NADA, turno: true })
  mira(2 * FPS)
  pasa('baile', { turno: true })
  expect(mira(3 * FPS).map(x => x.que)).toEqual(['pensar'])
  miku.sabe({ ...NADA, suceso: [sucesos, ''] })
  const baile = mira(30 * FPS).find(x => x.que === 'baile')!
  expect(baile.cuanto).toBe(LARGO.baile) // entero
  miku.sabe({ ...NADA, suceso: [sucesos, 'baile'] }) // el mismo aviso otra vez
  expect(mira(4 * FPS).some(x => x.que === 'baile' && x.cuando > 5)).toBe(false)
})

const ESCENAS = new Map(Object.entries(fuera.VISTAS).flatMap(([e, [, c]]) => c.map(([f, , t]) => [e in SUYAS ? t : t.split('\n').slice(0, LIENZO.arriba - f).join('\n'), e as Escena] as const)))

test('cada paseo empieza saliendo del cajon y acaba dentro, sin salirse de la ventana, sin dar saltos ni cortar la raya', { timeoutMs: 60_000 }, () => {
  const hechas = new Set<Escena>()
  fija(new Date(2027, 0, 1, 12)) // con bengalas
  for (let vez = 0; vez < 60; vez++) {
    siembra(vez * 1000 + 1)
    const columnas = [90, 130, 200, 380][vez % 4]!, filas = [30, 50][vez % 2]!, sitio = columnas - 25 - (vez % 9)
    fuera.sale(sitio)
    const pasan: Escena[] = [], enCasa: boolean[] = []
    let antes: number | undefined
    while (fuera.activa()) {
      const v = fuera.vista(columnas, filas)!, lineas = v.texto.split('\n')
      expect(v.x >= 0 && v.y >= 0 && v.y + lineas.length <= filas && lineas.every(l => v.x + [...l].length <= columnas)).toBe(true)
      const e = ESCENAS.get(v.texto)
      if (e && pasan.at(-1) !== e) pasan.push(e)
      if (e && !(e in SUYAS)) expect(v.y + lineas.length <= fuera.suelo(filas)).toBe(true)
      enCasa.push(fuera.enCasa())
      if (antes !== undefined) expect(Math.abs(v.x - antes) <= 20).toBe(true)
      antes = v.x
      fuera.avanza()
    }
    pasan.forEach(e => hechas.add(e))
    expect(pasan[0]).toBe('salir')
    expect(['volver', 'caer']).toContain(pasan.at(-1))
    expect(enCasa.length > 8 * FPS && enCasa.length < 40 * FPS).toBe(true)
    // Al salir y al volver, un momento en los dos sitios; en medio, el cajon vacio.
    expect([enCasa.indexOf(false), enCasa.length - 1 - enCasa.lastIndexOf(false)]).toEqual([2, 5])
    expect(enCasa.slice(2, -5).includes(true)).toBe(false)
  }
  fija()
  for (const e of Object.keys(fuera.VISTAS)) if (e !== 'humo') expect([...hechas]).toContain(e)
})

test('a tiras se la ve entera, y solo tapa lo que hay debajo de ella', () => {
  for (const semilla of [3, 4, 5]) {
    siembra(semilla)
    fuera.sale(170)
    for (let k = 0; fuera.activa(); k++, fuera.avanza()) {
      const { x, y, texto } = fuera.vista(200, 50)!, tiras = fuera.tiras(200, 50)
      const filas = texto.split('\n').map(() => [] as string[])
      for (const t of tiras) {
        expect([t.texto, [...t.texto].length]).toEqual([t.texto.trim(), t.largo])
        const fila = filas[t.y - y]!, hueco = t.x - x - fila.length
        expect([/ {3}/.test(t.texto), !fila.length || hueco > 2]).toEqual([false, true])
        fila.push(...Array(hueco).fill(' '), ...t.texto)
      }
      expect(filas.map(f => f.join(''))).toEqual(texto.split('\n').map(l => l.trimEnd()))
    }
  }
})

test('busca donde menos texto tape, y si no puede no sale', () => {
  for (let k = 1; k < 40; k++) {
    siembra(k * 99)
    const libre = fuera.busca(esquina(), 200)!
    expect(libre).toBe(164) // entera, a la izquierda del aviso
    const conTexto = fuera.busca(esquina([...ESQUINA, { x: 0, y: RAYA - 7, columns: 12, rows: 6, kind: 'conversation' }]), 200)!
    expect(conTexto).toBe(164) // antes por delante del texto que por detras del aviso
    const medio = fuera.busca(esquina([ESQUINA[0]!, ...ESQUINA.slice(2), { x: 0, y: RAYA - 7, columns: 20, rows: 6, kind: 'conversation' }]), 200)!
    expect(medio >= 186).toBe(true) // sin aviso, donde no hay texto
    const lleno = fuera.busca(esquina([...ESQUINA, { x: 0, y: RAYA - 8, columns: 40, rows: 7, kind: 'conversation' }]), 200)!
    expect(lleno).toBe(164) // va por delante: el texto no la para
  }
  const conAviso = (x: number) => fuera.busca(esquina([ESQUINA[0]!, ...ESQUINA.slice(2), { x, y: RAYA - 1, columns: 40 - x, rows: 1, kind: 'interface' }]), 200)
  expect([conAviso(21), conAviso(20), conAviso(3), conAviso(0)]).toEqual([163, 162, 145, 82])
  expect(fuera.busca(esquina(ESQUINA, { foco: false }), 200)).toBe(undefined)
  expect(fuera.busca(esquina(ESQUINA, { quieta: true }), 200)).toBe(undefined)
  expect(fuera.busca(esquina(), 70)).toBe(undefined)
  expect(fuera.busca(esquina(DOS_LINEAS), 200)).toBe(undefined) // el prompt tiene dos lineas
  expect(fuera.busca(esquina([ESQUINA[0]!, raya(RAYA - 1), raya(RAYA + 1)]), 200)).toBe(undefined) // el cajon no esta donde deberia
})

test('justo encima del prompt, donde salen los avisos, no llega mas alla de lo que se le deja', () => {
  for (const [escena, [, imagenes]] of Object.entries(fuera.VISTAS))
    for (const [f, c, texto] of imagenes) {
      const fila = [...(texto.split('\n')[LIENZO.arriba - 1 - f] ?? '')]
      const suyas = fila.flatMap((l, x) => (l === ' ' ? [] : [Math.abs(c + x - LIENZO.antes)]))
      expect(escena in SUYAS || Math.max(0, ...suyas) <= 17).toBe(true)
    }
  expect(LINEAS >= 3 && LINEAS <= 5).toBe(true)
})
