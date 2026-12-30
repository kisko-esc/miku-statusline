// Cogerla con el raton: sacarla de su cajon, llevarla colgando, soltarla en la raya o en su hueco, y lo que hace mientras esta fuera.
import { expect, test } from 'claude-code/testing'
import { NADA } from '../hechos'
import { azar, siembra } from '../azar'
import { BAILES, esBaile } from './bailes'
import { BAJA, FPS, LINEAS, MANO, type Escena } from './frames'
import * as fuera from './fuera'
import { LINEA } from './lineas'
import * as mano from './mano'
import * as miku from './miku'
import { cual, LINEAS_ESCRITAS, monta, VACIO, type Fuera, type Ventana } from './pruebas'
import { prompt } from './suelo'
import { VISTAS } from './vistas'

declare const console: { log: (que: string) => void }
fuera.trae(VISTAS, LINEA)

// ------------------------------------------------------------------ sin dibujarla: por donde pasa
const COLS = 200, FILAS = 50, SUELO = fuera.suelo(FILAS), PUNO = MANO.fila - 25, HUECO = fuera.suya
const ventana = { ...NADA, ventana: [COLS, FILAS] as [number, number], ancho: COLS }
type Ve = fuera.Va & { suelta: boolean }
// Una imagen, como en dibuja.tsx.
function tic(estan = true): Ve | undefined {
  mano.late(mano.CAJON)
  mano.late('ella')
  if (fuera.activa()) fuera.avanza()
  mano.avanza(ventana, estan)
  miku.avanza()
  const v = fuera.va()
  return v && { ...v, suelta: !mano.llevada() }
}
const raton = (tipo: string, x: number, y: number, donde = mano.CAJON) => miku.tocan({ type: tipo, x: x - 2, y: y - (FILAS - 1 - LINEAS) }, { x, y }, donde)
const deCajon = () => {
  if (mano.sitio() !== undefined) mano.pon(undefined)
  for (let k = 0; k < 400 && !(miku.imagen().gesto === 'reposo' && !miku.imagen().enPie && !fuera.activa()); k++) tic()
  expect([miku.imagen().enPie, fuera.activa()]).toEqual([false, false])
}
// La saca de su cajon por el camino que digan esos puntos (columna, fila y cuantas imagenes tarda en llegar a cada uno) y la suelta al final.
function lleva(puntos: [number, number, number][], mira: (v: Ve, puntero: [number, number]) => void = () => {}) {
  let x = 8, y = FILAS - 4
  raton('down', x, y)
  for (const [a, b, tics] of puntos) {
    const de = [x, y] as const
    for (let k = 1; k <= tics; k++) {
      const w = k / tics, s = w * w * (3 - 2 * w), nx = Math.round(de[0] + (a - de[0]) * s), ny = Math.round(de[1] + (b - de[1]) * s)
      if (nx !== x || ny !== y) raton('move', (x = nx), (y = ny))
      const v = tic()
      if (v) mira(v, [x, y])
    }
  }
  raton('up', x, y)
  for (let k = 0; k < 6 * FPS && mano.quiere(); k++) {
    const v = tic()
    if (v) mira(v, [x, y])
  }
  expect(mano.quiere()).toBe(false)
  return mano.sitio()
}

test('un toque es un toque; y si sale de su cajon con el boton pulsado, se la llevan', { timeoutMs: 30_000 }, () => {
  prompt.crece = 0
  siembra(5)
  for (let k = 0; k < 30; k++) tic()
  raton('down', 8, FILAS - 5)
  raton('move', 9, FILAS - 4)
  tic()
  raton('up', 9, FILAS - 4)
  let toca = 0
  for (let k = 0; k < 20; k++) toca += (tic(), miku.imagen().gesto === 'toque') ? 1 : 0
  expect([toca > 0, mano.quiere(), fuera.activa()]).toEqual([true, false, false])
  deCajon()
  raton('down', 8, FILAS - 4)
  raton('move', 9, FILAS - 7)
  expect(mano.quiere()).toBe(true)
  // La suelta de lo que hacia y la coge en unas pocas imagenes.
  let tarda = 0
  while (!fuera.activa() && tarda < 30) (tic(), tarda++)
  expect([tarda <= 6, fuera.va()?.escena]).toEqual([true, 'coger'])
  raton('up', 9, FILAS - 7)
  for (let k = 0; k < 4 * FPS && mano.quiere(); k++) tic()
  expect([mano.sitio(), miku.imagen().enPie]).toEqual([undefined, false]) // encima de su hueco: ha vuelto a caer dentro
})

test('la llevan a cualquier sitio: la mano va con el puntero, no atraviesa el suelo y nunca da un salto', { timeoutMs: 60_000 }, () => {
  prompt.crece = 0
  let salto = 0, lejos = 0, alFinal = 0, n = 0
  for (let vez = 0; vez < 60; vez++) {
    siembra(vez * 31 + 7)
    deCajon()
    const puntos = Array.from({ length: 4 }, (): [number, number, number] => [Math.round(azar(20, COLS - 12)), Math.round(azar(2, SUELO)), Math.round(azar(6, 40))])
    puntos.push([...puntos.at(-1)!.slice(0, 2), 120] as [number, number, number])
    let antes: Ve | undefined, quieta = 0, ultimo: [number, number] = [0, 0]
    lleva(puntos, (v, p) => {
      if (p[0] === ultimo[0] && p[1] === ultimo[1]) quieta += 1
      else quieta = 0
      ultimo = p
      // Los pies, en la raya como mucho; menos encima de su hueco, por donde sale y entra.
      if (Math.abs(v.x - HUECO) > 7 && v.escena !== 'coger') expect(v.baja <= 0).toBe(true)
      if (v.escena !== 'coger') expect(SUELO + PUNO + v.baja >= 0).toBe(true)
      if (!v.suelta && quieta > 110 && v.escena !== 'coger') {
        // Con el puntero parado, la mano esta en el, o tan abajo como puede.
        lejos = Math.max(lejos, Math.abs(v.x - p[0]))
        const fila = SUELO + PUNO + v.baja
        alFinal = Math.max(alFinal, fila < p[1] && v.baja < 0 ? p[1] - fila : 0)
      }
      if (antes && !v.suelta) salto = Math.max(salto, Math.abs(v.x - antes.x))
      antes = v
      n += 1
    })
  }
  console.log(`llevandola, ${n} imagenes: con el puntero parado la mano queda a ${lejos} columnas como mucho, y a ${alFinal} filas; en una imagen avanza hasta ${salto} columnas`)
  expect([lejos <= 1, alFinal <= 1]).toEqual([true, true])
})

test('al soltarla cae con su peso, sin saltos, y queda de pie en la raya; o dentro de su hueco, si esta debajo', { timeoutMs: 60_000 }, () => {
  prompt.crece = 0
  const filasDe = (v: Ve) => v.baja + (BAJA[v.escena]?.filas[v.k] !== undefined ? MANO.bajan[(v.escena.startsWith('suelta') ? 'suelta' : v.escena) as keyof typeof MANO.bajan]![v.k]! - BAJA[v.escena]!.filas[v.k]! : 0)
  const vistas = new Set<string>()
  let peor = 0, casos = 0, dentro = 0, tardo = 0
  for (let alto = 0; alto <= 24; alto++)
    for (const x of [9, 13, 24, 60, 120, 190]) {
      siembra(alto * 100 + x)
      deCajon()
      const cae: Ve[] = []
      const queda = lleva([[x, SUELO, 14], [x, Math.max(1, SUELO + PUNO - alto), 24], [x + Math.round(azar(-3, 3)), Math.max(1, SUELO + PUNO - alto), 40]], v => void (v.suelta && cae.push(v)))
      casos += 1
      for (const v of cae) vistas.add(v.escena)
      if (Math.abs(x - HUECO) <= 7) {
        expect([x, queda, cae.at(-1)!.escena]).toEqual([x, undefined, 'alHueco'])
        dentro += 1
        continue
      }
      expect([x, typeof queda]).toEqual([x, 'number'])
      expect(['posa', 'cae', 'caeAlto']).toContain(cae.at(-1)!.escena)
      expect([cae.at(-1)!.baja, cae.at(-1)!.x]).toEqual([0, queda])
      // Cada imagen baja un poco mas que la de antes, como lo que cae: lo que se aparte de eso, en filas.
      const aire = cae.slice(0, cae.findIndex(v => v.baja === 0 && !/^suelta|cayendo/.test(v.escena)) + 1), h = -aire[0]!.baja
      const de = cae.findIndex((v, k) => k > 0 && filasDe(v) > filasDe(cae[0]!) + 0.01) - 1, tics = Math.sqrt(h / MANO.peso)
      if (h > 5) aire.slice(de).forEach((v, k) => (peor = Math.max(peor, Math.abs(filasDe(v) + h - Math.min(h, MANO.peso * k * k * (tics / Math.round(tics)) ** 2)))))
      tardo = Math.max(tardo, cae.length / FPS)
    }
  console.log(`${casos} caidas, ${dentro} en su hueco: se apartan de una caida de verdad ${peor.toFixed(2)} filas como mucho; la mas larga, ${tardo.toFixed(1)} s hasta estar quieta; escenas: ${[...vistas].join(' ')}`)
  expect(peor < 1.2).toBe(true)
  for (const e of ['suelta', 'cayendo', 'cae', 'caeAlto', 'posa', 'alHueco']) expect([...vistas]).toContain(e)
})

test('si la sueltan en marcha vuela un poco hacia alli, y si se esta columpiando se suelta sin un tiron', { timeoutMs: 60_000 }, () => {
  prompt.crece = 0
  const sueltas = new Set<string>()
  const GRADOS: Partial<Record<Escena, (k: number) => number>> = Object.fromEntries(MANO.balanceos.map((a, i) => [`mece${i + 1}`, (k: number) => a * Math.sin((2 * Math.PI * k) / 58)]))
  let tiron = 0, casos = 0
  for (let vez = 0; vez < 120; vez++) {
    siembra(vez * 17 + 3)
    deCajon()
    const x = Math.round(azar(60, 130)), hacia = azar(0, 1) < 0.5 ? -1 : 1, anda = Math.round(azar(8, 60)), tics = Math.round(azar(6, 24)), espera = Math.round(azar(0, 40))
    const van: Ve[] = []
    let suelto = 0
    lleva([[x, 14, 20], [x, 14, 30], [x + hacia * anda, 14, tics], ...(espera ? [[x + hacia * anda, 14, espera] as [number, number, number]] : [])], v => {
      van.push(v)
      if (!v.suelta) suelto = v.x
    })
    const k = van.findIndex((v, i) => i > 0 && /^suelta/.test(v.escena) && /^mece|^colgada/.test(van[i - 1]!.escena))
    if (k < 0) continue
    casos += 1
    const antes = van[k - 1]!, a = GRADOS[antes.escena]?.(antes.k) ?? 0, b = MANO.suelta[van[k]!.escena as keyof typeof MANO.suelta]
    sueltas.add(van[k]!.escena)
    tiron = Math.max(tiron, Math.abs(a - b))
    if (!espera && anda > 30 && tics < 12) expect(Math.sign(mano.sitio()! - suelto) === hacia || mano.sitio() === suelto).toBe(true)
  }
  console.log(`soltandola en marcha, ${casos} veces: como mucho cambia ${tiron.toFixed(1)} grados de una imagen a otra; ${[...sueltas].join(' ')}`)
  expect([tiron <= 8, casos > 90]).toEqual([true, true])
})

test('si desaparece la pieza que tiene el raton, no se queda colgando para siempre', () => {
  prompt.crece = 0
  deCajon()
  raton('down', 8, FILAS - 4)
  for (let k = 0; k < 30; k++) (raton('move', 8 + 2 * k, 20), tic())
  expect(mano.llevada()).toBe(true)
  let k = 0
  for (; k < 6 * FPS && mano.quiere(); k++) {
    if (fuera.activa()) fuera.avanza()
    mano.avanza(ventana, true)
    miku.avanza()
  }
  expect([mano.quiere(), mano.sitio() !== undefined, k < 4 * FPS]).toEqual([false, true, true])
  mano.pon(undefined)
  for (let j = 0; j < 60; j++) tic()
})

// ------------------------------------------------------------------ con la ventana entera
const BAILA = new RegExp(`^(${BAILES.join('|')})$`)
const coge = async (m: Ventana, x: number, y: number) => {
  await m.raton('down', 6, 1)
  await m.pasa(48)
  await m.raton('move', 6, -2)
  await m.pasa(200)
  await m.mide()
  for (let k = 1; k <= 10; k++) {
    await m.raton('move', Math.round(6 + ((x - 8) * k) / 10), Math.round(-2 + ((y - m.cajonEn + 2) * k) / 10))
    await m.pasa(48)
  }
}
const suelta = async (m: Ventana, x: number, y: number) => m.raton('up', x - 2, y - m.cajonEn)
const reposa = async (m: Ventana, tope = 4000) => {
  let f: Fuera | undefined
  for (let k = 0; k < tope && !(f = await m.fuera())?.escena.startsWith('de pie'); k += 48) await m.pasa(48)
  return f
}

test('la saca de su cajon, la lleva colgando y la suelta en la raya: se queda ahi, y baila', { timeoutMs: 90_000 }, async ($, on) => {
  const m = await monta($, on)
  await m.sale('u1', true)
  await m.pasa(500)
  await coge(m, 90, 8)
  await m.pasa(1500)
  const colgada = (await m.fuera())!
  expect([colgada.escena, Math.abs(colgada.x - 90) <= 1, await m.cajon()]).toEqual([expect.stringMatching(/^(colgada|mece\d)$/), true, VACIO])
  await suelta(m, 90, 8)
  const pasan: string[] = []
  await m.pasa(2500, async () => {
    const f = await m.fuera()
    expect([f !== undefined, await m.cajon()]).toEqual([true, VACIO])
    if (f && pasan.at(-1) !== f.escena) pasan.push(f.escena)
  })
  expect([pasan[0]!.startsWith('suelta'), pasan.at(-1)]).toEqual([true, 'de pie: reposo'])
  const quieta = (await m.fuera())!
  expect(Math.abs(quieta.x - 90) <= 9).toBe(true) // si se esta columpiando, cae donde este su cuerpo
  expect(quieta.y).toBe(m.raya - 25)
  // Lo primero, un baile. Y sigue ahi.
  await m.pasa(3000)
  expect([(await m.fuera())!.escena, esBaile((await m.fuera())!.escena)]).toEqual([expect.any(String), true])
  expect(await m.dondeAsa()).toEqual({ x: quieta.x - 5, y: m.raya - 14, ancho: 11, alto: 13 })
  await m.recta()
})

test('de pie en la raya hace lo mismo que Claude, sin irse cuando empieza ni cuando acaba el turno', { timeoutMs: 90_000 }, async ($, on) => {
  const m = await monta($, on)
  await m.sale('u1', true)
  await m.pasa(500)
  await coge(m, 70, 9)
  await suelta(m, 70, 9)
  await reposa(m)
  await m.empieza()
  const pasan: string[] = []
  const mira = async () => {
    const f = await m.fuera()
    if (!f) throw new Error(`no se la ve en ningun sitio; antes, ${pasan.at(-1)}`)
    expect(await m.cajon()).toBe(VACIO)
    if (pasan.at(-1) !== f.escena) pasan.push(f.escena)
  }
  await m.pasa(4500, mira)
  expect(pasan).toContain('de pie: pensar')
  await m.acaba('u2')
  await m.pasa(3000, mira)
  expect(pasan).toContain('de pie: celebrar')
  await m.recta()
})

test('la cogen de la raya y la sueltan en su hueco: cae dentro y todo queda como estaba', { timeoutMs: 90_000 }, async ($, on) => {
  const m = await monta($, on)
  await m.sale('u1', true)
  await m.pasa(500)
  await coge(m, 60, 9)
  await suelta(m, 60, 9)
  const f = (await reposa(m))!
  await m.pasa(300)
  // Un toque: responde ahi mismo.
  await m.asa('down', f.x, m.raya - 12)
  await m.asa('up', f.x, m.raya - 12)
  await m.pasa(500)
  expect((await m.fuera())!.escena).toBe('de pie: toque')
  await m.asa('down', f.x, m.raya - 6)
  for (let k = 1; k <= 12; k++) {
    await m.asa('move', Math.round(f.x + ((8 - f.x) * k) / 12), Math.round(m.raya - 6 - (6 * k) / 12))
    await m.pasa(48)
  }
  await m.pasa(700)
  expect([(await m.fuera())!.x, (await m.fuera())!.escena]).toEqual([8, expect.stringMatching(/^(colgada|mece\d)$/)])
  await m.asa('up', 8, m.raya - 12)
  const pasan: string[] = []
  let vacio = 0 // imagenes en las que no esta en ningun sitio: cuando ya se ha metido y todavia no asoma
  await m.pasa(3000, async () => {
    const pueden = await m.pueden(), es = pueden.find(e => e === pasan.at(-1)) ?? pueden[0]
    if (es && pasan.at(-1) !== es) pasan.push(es)
    if (!es && (await m.cajon()) === VACIO) vacio += 1
  })
  expect([pasan.at(-1), vacio <= 6]).toEqual(['alHueco', true])
  expect([await m.fuera(), cual(await m.cajon())[0]]).toEqual([undefined, 'reposo'])
  await m.pasa(2500)
  expect([await m.vacia(), await m.sensor()]).toEqual([true, false])
  await m.recta()
})

test('si el prompt crece, sube con la raya; y si no se la puede ver, espera en su cajon y vuelve', { timeoutMs: 120_000 }, async ($, on) => {
  const m = await monta($, on)
  await m.sale('u1', true)
  await m.pasa(500)
  await coge(m, 60, 9)
  await suelta(m, 60, 9)
  const { x } = (await reposa(m))!
  await m.mide(LINEAS_ESCRITAS(4))
  await m.pasa(200)
  expect((await m.fuera())!.y).toBe(m.raya - 3 - 25)
  await m.mide(LINEAS_ESCRITAS(1))
  await m.pasa(200)
  expect((await m.fuera())!.y).toBe(m.raya - 25)
  // Sube a leer.
  await m.capa(200, true)
  await m.pasa(700)
  expect([await m.fuera(), cual(await m.cajon())[0] !== undefined]).toEqual([undefined, true])
  await m.capa(200, false)
  await m.pasa(700)
  const vuelve = (await m.fuera())!
  expect([vuelve.escena, vuelve.x, await m.cajon()]).toEqual([expect.stringMatching(/^(aparece|de pie)/), x, VACIO])
  await m.recta()
})

test('pulsan en su hueco, o le dicen que se quede quieta, y vuelve por su pie', { timeoutMs: 120_000 }, async ($, on) => {
  const m = await monta($, on)
  await m.sale('u1', true)
  for (const llama of [async () => (await m.raton('down', 6, 1, 'diva-hueco'), await m.raton('up', 6, 1, 'diva-hueco')), async () => void (await m.pide('quieta'))]) {
    await m.pasa(500)
    await coge(m, 90, 9)
    await suelta(m, 90, 9)
    await reposa(m)
    await llama()
    const pasan: string[] = []
    for (let k = 0; k < 400 && (await m.cajon()) === VACIO; k++) {
      await m.pasa(48)
      const f = await m.fuera()
      if (!f) throw new Error(`desaparece despues de ${pasan.at(-1)}`)
      if (pasan.at(-1) !== f.escena) pasan.push(f.escena)
    }
    expect(['volver', 'caer']).toContain(pasan.at(-1))
    await m.pasa(3000)
    expect([await m.fuera(), await m.vacia()]).toEqual([undefined, true])
  }
  await m.recta()
})

test('bailando en la raya, que pase el raton por encima le da igual; una caricia, no', { timeoutMs: 90_000 }, async ($, on) => {
  const m = await monta($, on)
  await m.sale('u1', true)
  await m.pasa(500)
  await coge(m, 60, 9)
  await suelta(m, 60, 9)
  const { x } = (await reposa(m))!
  await m.pide('baila')
  for (let k = 0; k < 60 && !esBaile((await m.fuera())!.escena); k++) await m.pasa(48)
  await m.asa('enter', x - 5, m.raya - 13)
  for (let k = -4; k <= 5; k++) await m.asa('move', x + k, m.raya - 13), await m.pasa(48)
  await m.pasa(700)
  expect(esBaile((await m.fuera())!.escena)).toBe(true)
  for (let k = 0; k < 40; k++) await m.asa('move', x - 3 + Math.abs(((k + 6) % 12) - 6), m.raya - 13), await m.pasa(48)
  const f = (await m.fuera())!
  expect([f.escena, f.x]).toEqual(['de pie: caricia', x])
  await m.recta()
})

test('de pie en la raya la mandan de paseo: corre, hace algo y vuelve al mismo sitio; y si hay trabajo, lo deja', { timeoutMs: 120_000 }, async ($, on) => {
  const m = await monta($, on)
  await m.sale('u1', true)
  await m.pasa(500)
  await coge(m, 60, 9)
  await suelta(m, 60, 9)
  const { x } = (await reposa(m))!, pasan: string[] = [], xs: number[] = []
  const mira = async () => {
    const f = await m.fuera()
    if (!f) throw new Error(`desaparece despues de ${pasan.at(-1)}`)
    expect(await m.cajon()).toBe(VACIO)
    xs.push(f.x)
    if (pasan.at(-1) !== f.escena) pasan.push(f.escena)
  }
  expect((await m.pide('pasea'))!.text).toContain('Voy')
  await m.pasa(1500, mira)
  expect([pasan.includes('arrancarD'), Math.max(...xs) >= x + 13]).toEqual([true, true])
  for (let k = 0; k < 600 && pasan.at(-1) !== 'frenarI'; k++) await m.pasa(48, mira)
  await m.pasa(1000, mira)
  expect([pasan.at(-1)!.startsWith('de pie'), xs.at(-1), await m.vacia()]).toEqual([true, x, false])
  // Otra vez, y Claude se pone a trabajar cuando ya esta lejos: se esfuma alli y sigue donde la dejaron.
  pasan.length = 0
  await m.pide('pasea')
  for (let k = 0; k < 200 && !pasan.includes('frenar'); k++) await m.pasa(48, mira)
  await m.pasa(1200, mira)
  await m.empieza()
  await m.pasa(5000, mira)
  expect([pasan.includes('humo'), pasan.includes('aparece'), pasan.at(-1), xs.at(-1)]).toEqual([true, true, 'de pie: pensar', x])
  await m.recta()
})

test('lo que le piden en la raya no se pierde: ni en mitad de un baile ni si Claude se cruza un momento', { timeoutMs: 120_000 }, async ($, on) => {
  const m = await monta($, on)
  await m.sale('u1', true)
  await m.pasa(500)
  await coge(m, 60, 9)
  await suelta(m, 60, 9)
  const { x } = (await reposa(m))!
  const pasan: string[] = []
  const mira = async () => {
    const f = await m.fuera()
    if (!f) throw new Error(`desaparece despues de ${pasan.at(-1)}`)
    if (pasan.at(-1) !== f.escena) pasan.push(f.escena)
  }
  const hasta = async (que: RegExp, tope = 700) => {
    pasan.length = 0
    for (let k = 0; k < tope && !que.test(pasan.at(-1) ?? ''); k++) await m.pasa(48, mira)
    return que.test(pasan.at(-1) ?? '')
  }
  // Baila porque acaban de dejarla ahi, y la mandan de paseo: deja el baile y va.
  expect(await hasta(BAILA)).toBe(true)
  await m.pasa(600, mira)
  await m.pide('pasea')
  expect([await hasta(/^arrancar/, 40), pasan.includes('aparece')]).toEqual([true, true])
  // Ya va: que se lo vuelvan a pedir no la hace volver a empezar.
  expect(await hasta(/^frenar$/)).toBe(true)
  await m.pide('pasea')
  expect([await hasta(/^frenarI$/), pasan.includes('aparece')]).toEqual([true, false])
  await m.pasa(1000, mira)
  expect([pasan.at(-1)!.startsWith('de pie'), (await m.fuera())!.x]).toEqual([true, x])
  // Le piden un baile en concreto: hace ese, y alli mismo.
  expect((await m.pide('baila snow'))!.text).toContain('Snow halation')
  expect([await hasta(/^snow$/), pasan, (await m.fuera())!.x]).toEqual([true, expect.arrayContaining(['snowE']), x])
  expect(await hasta(/^de pie/)).toBe(true)
  // Le piden que baile y a la vez pasa por ella algo de Claude: baila despues.
  await m.pide('baila')
  await m.pasa(48, mira)
  await m.empieza()
  await m.pasa(400, mira)
  await m.acaba('u2')
  expect(await hasta(BAILA)).toBe(true)
  await m.recta()
})

test('en una ventana baja no cabe colgada: no se la llevan', { timeoutMs: 60_000 }, async ($, on) => {
  const m = await monta($, on, { filas: 20 })
  await m.sale('u1', true)
  await m.pasa(500)
  await m.raton('down', 6, 1)
  await m.pasa(200)
  await m.mide()
  for (let k = 0; k < 10; k++) {
    await m.raton('move', 6 + 3 * k, -3)
    await m.pasa(48)
  }
  await m.raton('up', 40, -3)
  await m.pasa(500)
  expect(await m.fuera()).toBe(undefined)
  await m.recta()
})
