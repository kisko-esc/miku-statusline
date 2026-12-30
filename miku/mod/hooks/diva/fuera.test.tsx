// Los paseos de la segunda, sin dibujarlos: por donde pasa, cuanto avanza y donde se pone.
import { expect, test } from 'claude-code/testing'
import type { Beneath } from 'claude-code'
import { siembra } from '../azar'
import type { Esquina } from '../esquina'
import { fija } from '../fechas'
import { BAILES } from './bailes'
import { ANCLA, AVANZA, DURA, FPS, LIENZO, type Escena } from './frames'
import * as fuera from './fuera'
import { DOS_LINEAS, ESQUINA, RAYA } from './pruebas'
import { LINEA } from './lineas'
import { VISTAS } from './vistas'

declare const console: { log: (que: string) => void } // para dejar escritas las medidas
fuera.trae(VISTAS, LINEA)
const DE_LA_MANO = /^(aparece|coger|alzar|colgada|mece|suelta|cayendo|cae$|caeAlto|posa|alHueco|frenarI)/ // esas no son de los paseos desde su cajon
const SUYA = 2 + ANCLA // la columna en la que esta en su cajon
const BAJAN = ['salir', 'volver', 'caer']
const MAS = 14 // lo que ocupan de mas los bailes que mas se mueven
const ACTOS = [...BAILES, 'comba', 'guitarra', 'marcha', 'curiosear', 'bengalas']
// Que puede ir detras de cada escena.
const DETRAS: Record<string, string[]> = {
  salir: ['arrancarD'], arrancarD: ['correrD', 'frenar'], correrD: ['frenar'], frenar: ACTOS.map(a => (`${a}E` in DURA ? `${a}E` : a)),
  arrancarI: ['correrI', 'volver'], correrI: ['volver'], globosSube: ['globos'], globos: ['caer'], volver: [], caer: [],
}
const VUELVE = ['saludo', 'arrancarI', 'globosSube']
for (const a of ACTOS) [DETRAS[`${a}E`], DETRAS[a], DETRAS[`${a}S`]] = [[a], `${a}S` in DURA ? [`${a}S`] : VUELVE, VUELVE]
DETRAS.saludo = ['arrancarI', 'globosSube']

type Imagen = { escena: Escena; k: number; x: number }
function pasea(sitio: number, mira?: (v: Imagen) => void, pedido?: Escena) {
  const van: Imagen[] = []
  fuera.sale(sitio, pedido)
  for (; fuera.activa(); fuera.avanza()) {
    if (van.length > 60 * FPS) throw new Error('no acaba')
    van.push(fuera.va()!)
    mira?.(van.at(-1)!)
  }
  return van
}
const tandas = (van: Imagen[]) => van.reduce<{ escena: Escena; van: Imagen[] }[]>((r, v) => (r.at(-1)?.escena === v.escena ? r.at(-1)!.van.push(v) : r.push({ escena: v.escena, van: [v] }), r), [])

test('cada paseo sale, corre, frena, hace algo y vuelve, y cada escena se ve entera y en su orden', { timeoutMs: 60_000 }, () => {
  const hechas = new Set<string>()
  fija(new Date(2027, 0, 1, 12)) // con bengalas
  for (let vez = 0; vez < 240; vez++) {
    siembra(vez * 1000 + 1)
    const sitio = 40 + ((vez * 37) % 330), van = pasea(sitio), partes = tandas(van)
    expect(partes[0]!.escena).toBe('salir')
    for (const [n, p] of partes.entries()) {
      hechas.add(p.escena)
      expect([p.escena, p.van.every((v, k) => v.k === k % DURA[p.escena]), p.van.length % DURA[p.escena]]).toEqual([p.escena, true, 0])
      const luego = partes[n + 1]
      if (luego) expect(DETRAS[p.escena]).toContain(luego.escena)
      else expect(['volver', 'caer']).toContain(p.escena)
    }
    // Hace lo suyo donde se le ha dicho, y vuelve justo a su cajon.
    const acto = partes.find(p => ACTOS.some(a => p.escena === a || p.escena === `${a}E`))!
    expect([acto.van[0]!.x, van[0]!.x, Math.abs(van.at(-1)!.x - SUYA) <= 1]).toEqual([sitio, SUYA, true])
    expect(van.length > 8 * FPS && van.length < 45 * FPS).toBe(true) // curiosear cerca, lo mas corto
  }
  for (const e of Object.keys(VISTAS)) if (e !== 'humo' && !DE_LA_MANO.test(e)) expect([...hechas]).toContain(e)
  fija()
})

test('el baile que le piden es el que hace, vaya a su sitio o este ya en la raya; y si no le piden ninguno, no repite hasta que los ha hecho todos', { timeoutMs: 60_000 }, () => {
  for (const [k, b] of BAILES.entries()) {
    siembra(k * 31 + 7)
    const partes = tandas(pasea(150, undefined, b)).map(p => p.escena)
    expect([b, partes.slice(partes.indexOf('frenar') + 1, partes.indexOf('frenar') + 4)]).toEqual([b, [`${b}E`, b, `${b}S`]])
    fuera.actua(60, 200, true, b)
    const hace: string[] = []
    let sitio = 0, tics = 0
    for (; fuera.activa(); fuera.avanza(), tics++) {
      const v = fuera.va()!
      if (hace.at(-1) !== v.escena) hace.push(v.escena)
      sitio = v.x
    }
    expect([b, hace, sitio, tics > 6 * FPS && tics < 20 * FPS]).toEqual([b, [`${b}E`, b, `${b}S`], 60, true])
  }
  const van: Escena[] = []
  let paseos = 0
  for (; van.length < 2 * BAILES.length - 1 && paseos < 500; paseos++) van.push(...tandas(pasea(150)).map(p => p.escena).filter(e => BAILES.includes(e)))
  expect([new Set(van).size, van.some((e, i) => e === van[i - 1]), paseos > 1.5 * van.length && paseos < 2.6 * van.length]).toEqual([BAILES.length, false, true])
})

test('corriendo avanza lo que dicen los datos, repartiendo lo que falte: nunca patina ni da un salto', { timeoutMs: 60_000 }, () => {
  let peor = 1, salto = 0
  const estira: number[] = []
  for (let sitio = 60; sitio <= 370; sitio++) {
    siembra(sitio)
    const van = pasea(sitio)
    van.forEach((v, k) => (salto = Math.max(salto, k ? Math.abs(v.x - van[k - 1]!.x) : 0)))
    for (const p of tandas(van)) {
      if (!/^correr/.test(p.escena)) continue
      const anda = Math.abs(p.van.at(-1)!.x - p.van[0]!.x), justo = (Math.abs(AVANZA[p.escena].total) / DURA[p.escena]) * (p.van.length - 1), r = anda / justo
      estira.push(Math.max(r, 1 / r))
      peor = Math.max(peor, r, 1 / r)
    }
  }
  estira.sort((a, b) => a - b)
  console.log(`corriendo, cuanto se estira cada paso sin elegir el sitio: la mitad de las veces menos del ${((estira[estira.length >> 1]! - 1) * 100).toFixed(0)} %, y como mucho el ${((peor - 1) * 100).toFixed(0)} %; ${salto} columnas por imagen como mucho`)
  expect([peor < 1.4, salto <= 4]).toEqual([true, true])
})

const esquina = (hay: Beneath[] = ESQUINA, cambios = {}): Esquina => ({ columnas: 40, filas: 20, alcance: 8, foco: true, quieta: false, hay: hay.map(b => [b.x, b.y, b.columns, b.rows]), ...cambios })
test('de paseo por la raya va corriendo, hace algo y vuelve justo a donde estaba, sin salirse de la ventana', { timeoutMs: 60_000 }, () => {
  for (let k = 0; k < 400; k++) {
    siembra(k + 1)
    const ancho = 60 + (k * 7) % 180, sitio = 6 + (k * 31) % (ancho - 13), derecha = ancho - 7 - sitio
    if (!fuera.pasea(sitio, ancho)) {
      expect([derecha < 28 + MAS, sitio - 6 < 28 + MAS]).toEqual([true, true])
      continue
    }
    const pasan: string[] = []
    let antes = sitio, dentro = true, salto = 0, ultima = sitio
    while (fuera.activa()) {
      const { escena, x, baja, corta } = fuera.va()!
      if (pasan.at(-1) !== escena) pasan.push(escena)
      dentro &&= x >= 6 && x <= ancho - 7 && baja === 0 && corta === 'suelo'
      salto = Math.max(salto, Math.abs(x - antes))
      antes = ultima = x
      fuera.avanza()
    }
    const [va, vuelve] = pasan[0] === 'arrancarD' ? ['D', 'I'] : ['I', 'D'], frena = (l: string) => (l === 'D' ? 'frenar' : 'frenarI')
    expect([dentro, salto <= 3, ultima, va === 'D' || derecha < 28 + MAS]).toEqual([true, true, sitio, true]) // a la derecha, si cabe
    expect([pasan[0], pasan.at(-1), pasan.includes(frena(va!)), pasan.includes(`arrancar${vuelve}`)]).toEqual([`arrancar${va}`, frena(vuelve!), true, true])
    expect(pasan.some(e => /^(salir|volver|globos|caer)/.test(e))).toBe(false)
  }
})

test('entre los sitios que tapan lo mismo elige uno al que llegue con sus pasos justos', () => {
  let peor = 0
  const sinAviso = [ESQUINA[0]!, ...ESQUINA.slice(2)]
  for (let columnas = 80; columnas <= 400; columnas++) {
    siembra(columnas)
    const sitio = fuera.busca(esquina(sinAviso), columnas)!
    expect(sitio > columnas - 40 && sitio < columnas).toBe(true)
    peor = Math.max(peor, fuera.esfuerzo(sitio))
  }
  console.log(`eligiendo el sitio, lo que se estira la ida mas lo de la vuelta: como mucho el ${((Math.exp(peor) - 1) * 100).toFixed(1)} %`)
  expect(peor < 0.2).toBe(true)
})

test('busca donde menos texto tape, no se pone detras de los avisos y, si no puede, no sale', () => {
  for (let k = 1; k < 60; k++) {
    siembra(k * 99)
    fuera.sale(150) // cada vez va a hacer una cosa, y segun lo que ocupe
    const { que } = fuera.prepara(), lejos = fuera.alcance(que), tope = 200 - 40 + 22 - lejos - 1 // a la izquierda del aviso que empieza en la 22
    const libre = fuera.busca(esquina(), 200)!
    expect([libre <= tope, libre >= Math.min(160, tope)]).toEqual([true, true])
    // Con texto a la izquierda y sin aviso, a la derecha: donde no lo tape o, si no cabe, todo lo que pueda.
    const medio = fuera.busca(esquina([ESQUINA[0]!, ...ESQUINA.slice(2), { x: 0, y: RAYA - 7, columns: 20, rows: 6, kind: 'conversation' }]), 200)!
    expect([que, medio >= Math.min(180 + 6, 199 - fuera.ancho(que)[1])]).toEqual([que, true])
  }
  const lejos = fuera.alcance(fuera.prepara().que)
  const conAviso = (x: number) => fuera.busca(esquina([ESQUINA[0]!, ...ESQUINA.slice(2), { x, y: RAYA - 1, columns: 40 - x, rows: 1, kind: 'interface' }]), 200)!
  expect([conAviso(6), conAviso(3), conAviso(0)]).toEqual([160 + 6 - lejos - 1, 160 + 3 - lejos - 1, 100 - lejos - 1])
  expect(fuera.busca(esquina(ESQUINA, { foco: false }), 200)).toBe(undefined)
  expect(fuera.busca(esquina(ESQUINA, { quieta: true }), 200)).toBe(undefined)
  expect(fuera.busca(esquina(), 70)).toBe(undefined)
  expect(fuera.busca(esquina(DOS_LINEAS), 200)).toBe(undefined) // el prompt tiene dos lineas
})

test('se pone donde cabe entera lo que va a hacer, y donde la han dejado elige algo que quepa', { timeoutMs: 60_000 }, () => {
  const seCorta = (columnas: number) => {
    const { escena, k, x } = fuera.va()!, [, c, t] = VISTAS[escena][1][k]!, de = x - LIENZO.antes + c
    return de < 0 || de + Math.max(...t.split('\n').map(l => [...l].length)) > columnas
  }
  const cortadas = new Set<string>()
  const mira = (columnas: number) => {
    for (; fuera.activa(); fuera.avanza()) {
      const e = fuera.va()!.escena
      if (ACTOS.some(a => e.replace(/[ES]$/, '') === a) && seCorta(columnas)) cortadas.add(`${e} en ${columnas}`)
    }
  }
  for (let vez = 0; vez < 150; vez++) {
    siembra(vez * 131 + 5)
    const columnas = 80 + ((vez * 53) % 220), pedido = vez % 3 ? undefined : BAILES[(vez / 3) % BAILES.length]
    const sitio = fuera.busca(esquina([ESQUINA[0]!, ...ESQUINA.slice(2)]), columnas, pedido)!
    fuera.sale(sitio, pedido)
    mira(columnas)
    fuera.actua(columnas - 14, columnas, vez % 2 === 0)
    mira(columnas)
  }
  expect([...cortadas]).toEqual([])
})

test('no se sale de la ventana, no corta la raya y, a tiras, se la ve entera', { timeoutMs: 60_000 }, () => {
  for (let vez = 0; vez < 40; vez++) {
    siembra(vez * 77 + 3)
    const columnas = [90, 130, 200, 380][vez % 4]!, filas = [34, 50][vez % 2]!
    pasea(columnas - 25 - (vez % 9), v => {
      const { x, y, texto } = fuera.vista(columnas, filas)!, lineas = texto.split('\n')
      expect(x >= 0 && y >= 0 && y + lineas.length <= filas && lineas.every(l => x + [...l].length <= columnas)).toBe(true)
      if (!BAJAN.includes(v.escena)) expect(y + lineas.length <= fuera.suelo(filas)).toBe(true)
      if (vez > 3) return
      const juntas = lineas.map(() => [] as string[])
      for (const t of fuera.tiras(columnas, filas)) {
        expect([...t.texto].length).toBe(t.largo)
        const fila = juntas[t.y - y]!
        fila.push(...Array(t.x - x - fila.length).fill(' '), ...t.texto)
      }
      expect(juntas.map(f => f.join('').trimEnd())).toEqual(lineas.map(l => l.trimEnd()))
    })
  }
})

test('si la interrumpen, donde se la ve sale la nube y, si aun no ha saltado o ya se ha metido, no', { timeoutMs: 60_000 }, () => {
  for (let k = 0; k < 24 * FPS; k++) {
    siembra(11)
    fuera.sale(120)
    for (let n = 0; n < k; n++) fuera.avanza()
    const antes = fuera.va(), [f] = antes ? VISTAS[antes.escena][1][antes.k]! : [99]
    if (!antes) break
    const seVe = f < LIENZO.arriba + LIENZO.prompt - 1, ya = fuera.interrumpe()
    if (seVe) expect([ya, fuera.va()]).toEqual([false, { escena: 'humo', k: 0, x: antes.x, baja: 0, corta: 'suelo' }])
    if (ya) expect(fuera.activa()).toBe(false)
    for (let n = 0; n < DURA.humo; n++) fuera.avanza()
    expect(fuera.activa()).toBe(false)
  }
})

test('el cajon se queda vacio justo mientras esta fuera', () => {
  for (const semilla of [1, 2, 3, 4, 5, 6, 7, 8]) {
    siembra(semilla)
    const enCasa: boolean[] = []
    pasea(150, () => enCasa.push(fuera.enCasa()))
    const de = enCasa.indexOf(false), a = enCasa.lastIndexOf(false)
    expect([de, enCasa.slice(de, a).includes(true)]).toEqual([3, false])
    expect(enCasa.length - 1 - a >= 7 && enCasa.length - 1 - a <= 8).toBe(true)
  }
})
