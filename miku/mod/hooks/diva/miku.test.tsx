// Lo que decide la segunda, sin dibujarla: que hace, cuanto tarda en dejarlo y que nunca da un salto. Va contando imagenes, asi que se miran todas.
import { expect, test } from 'claude-code/testing'
import { siembra } from '../azar'
import { NADA, type Hechos } from '../hechos'
import { largo, vaUnaVez } from './cinta'
import { FPS, PARTES, REJILLA, type Gesto } from './frames'
import * as mano from './mano'
import * as miku from './miku'

declare const console: { log: (que: string) => void } // para dejar escritas las medidas

siembra(7)
const RESPONDE = 0.35 * FPS // tics que tiene como mucho para hacer caso cuando la tocan
const GESTOS = (Object.keys(PARTES) as Gesto[]).filter(g => g !== 'mirar')
const { columnas: COLS, filas: FILS, ojos: OJOS } = REJILLA
const CENTRO = ((FILS - 1) / 2) * COLS + (COLS - 1) / 2

// En que punto del dibujo esta cada imagen: a cuantas esta de otra, siguiendo la cinta. El principio del reposo es el de todos los gestos.
const CASA = 'casa'
const JUNTO = new Map<string, Set<string>>()
const nudo = (g: Gesto, i: number) => `${g} ${i}`
const une = (a: string, b: string) => {
  for (const [x, y] of [[a, b], [b, a]] as const) JUNTO.set(x, (JUNTO.get(x) ?? new Set()).add(y))
}
for (const g of GESTOS) {
  const { entra, salidas } = PARTES[g], fin = largo(g)
  for (let i = 1; i < fin; i++) une(nudo(g, i - 1), nudo(g, i))
  if (!vaUnaVez(g)) une(nudo(g, fin - 1), nudo(g, entra))
  if (g !== 'asomar') une(CASA, nudo(g, 0))
  if (vaUnaVez(g) || !entra) une(CASA, nudo(g, fin - 1))
  let de = fin
  for (const [desde, cuantas] of salidas) {
    une(nudo(g, entra + desde), nudo(g, de))
    for (let k = 1; k < cuantas; k++) une(nudo(g, de + k - 1), nudo(g, de + k))
    de += cuantas
    une(nudo(g, de - 1), CASA)
  }
}
const lejos = new Map<string, Map<string, number>>()
function cuanto(a: string, b: string, tope = 14) {
  if (!lejos.has(a)) {
    const van = new Map([[a, 0]]), cola = [a]
    for (const x of cola) if (van.get(x)! < tope) for (const y of JUNTO.get(x) ?? []) if (!van.has(y)) van.set(y, van.get(x)! + 1), cola.push(y)
    lejos.set(a, van)
  }
  return lejos.get(a)!.get(b) ?? Infinity
}

let h: Hechos = NADA, n = 0
const sabe = (que: Partial<Hechos>) => miku.sabe((h = { ...h, ...que }))
const pide = (que: Gesto) => sabe({ suceso: [++n, que] })
const es = () => miku.imagen() as { gesto: Gesto; i: number }
// Un tic. Devuelve cuantas imagenes de la cinta ha avanzado: una es lo normal, y mas si tiene prisa.
function tic() {
  const a = es()
  miku.avanza()
  const b = es()
  if (a.gesto === 'mirar' || b.gesto === 'mirar') return 0 // esos van por casillas
  return cuanto(nudo(a.gesto, a.i), nudo(b.gesto, b.i)) - (a.gesto === b.gesto ? 0 : 1) // el principio del reposo solo es por donde se pasa
}
const hasta = (que: () => boolean, tope: number) => {
  let k = 0
  for (; !que(); k++) {
    if (k >= tope) throw new Error(`no llega: ${JSON.stringify(es())} despues de ${k}`)
    tic()
  }
  return k
}
const raton = (type: string, x: number, y: number) => miku.tocan({ type, x, y }, { x: 2 + x, y: 40 + y }, mano.CAJON)
const toca = (y = 0, x = 6) => raton('down', x, y)
const aparta = () => raton('leave', 0, 0)
// Que acabe con lo que tenga y se quede reposando.
const calma = () => {
  aparta()
  sabe({ turno: false, usos: [], espera: '', modo: 'requesting' })
  hasta(() => es().gesto === 'reposo' && es().i < 30, 20_000) // si le ha dado por dormir, tarda
}

test('la tocan en cualquier momento de cualquier gesto y responde en menos de 0,35 s, sin saltos', { timeoutMs: 60_000 }, () => {
  let peor = 0, mayor = 0, casos = 0
  for (const g of GESTOS) {
    if (g === 'toque' || g === 'asomar' || g === 'enfado') continue // aparte, mas abajo
    // Cada vez se la toca un poco mas adelante; las cosquillas y las caricias duran lo que la persona quiera, aqui se piden por su nombre.
    const total = largo(g), salto = total > 200 ? 7 : 3
    for (let i = 0; i < total; i += salto) {
      calma()
      if (g !== 'reposo') pide(g)
      hasta(() => es().gesto === g && es().i >= i, 1500)
      toca()
      let tics = 0
      while (es().gesto !== 'toque') {
        const paso = tic()
        tics += 1
        mayor = Math.max(mayor, paso)
        if (tics > RESPONDE) throw new Error(`${g} ${i}: lleva ${tics} y va por ${JSON.stringify(es())}`)
      }
      peor = Math.max(peor, tics)
      casos += 1
      if (casos % 3 === 0) hasta(() => es().gesto !== 'toque', 200)
      else if (hasta(() => es().gesto !== 'toque', 200) !== largo('toque')) throw new Error(`el toque no dura lo suyo despues de ${g} ${i}`)
    }
  }
  expect(casos > 1000).toBe(true)
  expect([peor <= RESPONDE, Number.isFinite(mayor)]).toEqual([true, true])
  $dice(`toques: ${casos} casos; el peor tarda ${peor} imagenes (${((peor * 1000) / FPS).toFixed(0)} ms); lo mas deprisa que pasa por un gesto, ${mayor} imagenes de golpe`)
})

test('en una salida tambien: si la tocan cuando ya estaba acabando, igual', { timeoutMs: 30_000 }, () => {
  for (const g of GESTOS.filter(g => !vaUnaVez(g) && g !== 'reposo'))
    for (let k = 0; k < 40; k += 3) {
      calma()
      pide(g)
      hasta(() => es().gesto === g && es().i > PARTES[g].entra, 1500)
      sabe({ turno: true, usos: [g === 'buscar' ? 'navegar' : 'buscar'] }) // le sale algo que hacer y lo deja
      hasta(() => es().gesto === g && es().i >= largo(g), 1500)
      for (let j = 0; j < k && es().gesto === g; j++) tic()
      toca()
      const tics = hasta(() => es().gesto === 'toque', 40)
      if (tics > RESPONDE) throw new Error(`${g} saliendo, ${k}: ${tics}`)
      sabe({ turno: false, usos: [] })
      hasta(() => es().gesto !== 'toque', 200)
    }
})

test('si la vuelven a tocar se sobresalta otra vez en seguida, y a la quinta en 3 segundos se enfada y no hace caso', () => {
  for (const cada of [6, 10, 15, 21]) {
    calma()
    for (let k = 0; k < 4 * FPS; k++) tic() // que se le olviden los de antes
    calma()
    toca()
    let van = hasta(() => es().gesto === 'toque', RESPONDE)
    for (let v = 0; v < 3; v++) {
      for (let k = 0; k < cada; k++) tic()
      toca()
      let arriba = 0
      while (es().i > 6 || es().i < 3) {
        tic()
        if (++arriba > RESPONDE) throw new Error(`cada ${cada}: tarda ${arriba} en volver a sobresaltarse`)
      }
      expect(es().gesto).toBe('toque')
      van += cada + arriba
    }
    for (let k = 0; k < cada; k++) tic()
    if (van + cada >= 3 * FPS) continue // mas despacio no se enfada
    toca()
    expect(hasta(() => es().gesto === 'enfado', RESPONDE) <= RESPONDE).toBe(true)
    let dura = 0
    while (es().gesto === 'enfado') {
      if (dura % 12 === 5) toca()
      tic()
      dura += 1
    }
    expect(dura).toBe(largo('enfado'))
    expect(es().gesto).not.toBe('toque')
  }
})

test('sin prisa no se salta ninguna imagen, y lo que va una vez se ve entero', { timeoutMs: 30_000 }, () => {
  calma()
  const vistas = new Map<Gesto, number>()
  let seguidos = 0
  for (let k = 0; k < 20 * 60 * FPS; k++) {
    const antes = es().gesto, paso = tic(), g = es().gesto
    if (paso > 1) throw new Error(`salta ${paso} al pasar de ${antes} a ${JSON.stringify(es())}`)
    if (g === antes) seguidos += 1
    else {
      if (vaUnaVez(antes) && antes !== 'reposo' && seguidos !== largo(antes)) throw new Error(`${antes} solo dura ${seguidos}`)
      vistas.set(antes, Math.max(vistas.get(antes) ?? 0, seguidos))
      seguidos = 1
    }
  }
  // En veinte minutos hace de todo, y lo que se repite dura mas o menos lo que en la clasica: entre 4 y 27 segundos.
  expect(vistas.size >= 12).toBe(true)
  for (const g of ['te', 'leer', 'jugar', 'musica', 'comer'] as Gesto[]) {
    const s = (vistas.get(g) ?? 0) / FPS
    if (vistas.has(g)) expect([g, s > 4 && s < 28]).toEqual([g, true])
  }
})

test('hace lo mismo que Claude: lo nuevo se ve en menos de 2 segundos, y cada cosa un rato aunque el vaya mas deprisa', { timeoutMs: 30_000 }, () => {
  const TRABAJO: Gesto[] = ['pensar', 'buscar', 'navegar', 'editar', 'comando', 'probar', 'instalar', 'llamar', 'anotar']
  let peor = 0
  for (const a of TRABAJO)
    for (const b of TRABAJO) {
      if (a === b) continue
      for (const k of [40, 71, 113]) {
        calma()
        sabe({ turno: true, usos: [a] })
        hasta(() => es().gesto === a, 3 * FPS)
        for (let j = 0; j < k; j++) if (tic() > 1) throw new Error('salta')
        sabe({ usos: [b] })
        let tics = 0
        while (es().gesto !== b) {
          if (tic() > 1) throw new Error(`salta al dejar ${a}`)
          tics += 1
        }
        peor = Math.max(peor, tics)
        sabe({ turno: false, usos: [] })
      }
    }
  $dice(`de una herramienta a otra: como mucho ${(peor / FPS).toFixed(1)} s`)
  expect(peor / FPS < 3.5).toBe(true)
})

test('cuando Claude espera a la persona, deja lo que hacia y lo dice en menos de segundo y medio', () => {
  let peor = 0
  for (const g of ['pensar', 'editar', 'buscar', 'cantar', 'dirigir'] as Gesto[])
    for (let k = 0; k < largo(g); k += 5) {
      calma()
      sabe({ turno: true, usos: [g] })
      hasta(() => es().gesto === g && es().i >= k, 600)
      sabe({ espera: 'esperar' })
      peor = Math.max(peor, hasta(() => es().gesto === 'esperar', 200))
      sabe({ espera: '', turno: false, usos: [] })
    }
  $dice(`esperar: como mucho ${(peor / FPS).toFixed(1)} s`)
  expect(peor / FPS <= 1.5).toBe(true)
})

const casilla = () => {
  const { gesto, i } = es()
  return gesto === 'mirar' ? { x: Math.floor(i / OJOS) % COLS, y: Math.floor(i / OJOS / COLS), ojos: i % OJOS } : undefined
}
test('sigue el puntero deslizando la mirada por las casillas de en medio, y parpadea pasando por medio cerrados', { timeoutMs: 30_000 }, () => {
  calma()
  raton('move', 6, 2)
  expect(hasta(() => es().gesto === 'mirar', 20) <= 14).toBe(true)
  expect(Math.floor(es().i / OJOS)).toBe(CENTRO)
  let antes = casilla()!, parpadeos = 0, mayor = 0
  const PASEA = [[0, 0], [12, 3], [0, 3], [12, 0], [6, 1], [0, 1], [12, 2]] as const
  for (let k = 0; k < 40 * FPS; k++) {
    const [x, y] = PASEA[Math.floor(k / 25) % PASEA.length]!
    raton('move', x, y < 2 ? 2 : y) // por debajo de la cabeza, que si no la acaricia
    tic()
    const ahora = casilla()!
    mayor = Math.max(mayor, Math.abs(ahora.x - antes.x), Math.abs(ahora.y - antes.y))
    if (Math.abs(ahora.ojos - antes.ojos) > 1) throw new Error(`los ojos pasan de ${antes.ojos} a ${ahora.ojos}`)
    if (antes.ojos === 1 && ahora.ojos === 2) parpadeos += 1
    antes = ahora
  }
  $dice(`mirada: como mucho ${mayor} casillas por imagen; ${parpadeos} parpadeos en 40 s`)
  expect(mayor <= 2).toBe(true)
  expect(parpadeos >= 7 && parpadeos <= 20).toBe(true)
})

test('si con el boton pulsado se van lejos, no se queda mirando a donde ya no hay nada', () => {
  calma()
  raton('move', 6, 2)
  hasta(() => es().gesto === 'mirar', 20)
  // Lo que hace lejos tambien llega, y puede que no se sepa ni que sueltan el boton ni que se han ido.
  for (let k = 1; k <= 10; k++) {
    raton('move', 6 + 5 * k, 2 - 2 * k)
    tic()
  }
  expect(es().gesto).toBe('mirar')
  expect(hasta(() => es().gesto !== 'mirar', 10 * FPS) <= 1.5 * FPS).toBe(true)
})

test('llega a mirar a las esquinas, y cuando se va el puntero vuelve a ponerse de frente', () => {
  for (const [x, y, cx] of [[0, 3, 0], [12, 3, COLS - 1]] as const) {
    calma()
    raton('move', x, y)
    for (let k = 0; k < 2 * FPS; k++) tic()
    expect([casilla()!.x, casilla()!.y >= FILS - 2]).toEqual([cx, true])
    aparta()
    hasta(() => es().gesto !== 'mirar', 3 * FPS)
  }
})

test('la tocan mientras mira a cualquier sitio y tambien responde en menos de 0,35 s, pasando por el centro', () => {
  let peor = 0
  for (let x = 0; x < 13; x++)
    for (const y of [2, 3])
      for (const k of [20, 33, 47, 60]) {
        calma()
        raton('move', x, y)
        hasta(() => es().gesto === 'mirar', 20)
        for (let j = 0; j < k; j++) tic()
        toca(0, x)
        let ultima = casilla()
        const tics = hasta(() => ((ultima = casilla() ?? ultima), es().gesto === 'toque'), 30)
        if (Math.abs(ultima!.x - (COLS - 1) / 2) > 1 || Math.abs(ultima!.y - (FILS - 1) / 2) > 1) throw new Error(`salta desde ${JSON.stringify(ultima)}`)
        peor = Math.max(peor, tics)
        hasta(() => es().gesto !== 'toque', 200)
      }
  $dice(`tocarla mientras mira: como mucho ${peor} imagenes`)
  expect(peor <= RESPONDE).toBe(true)
})

test('si le acarician la cabeza se deja, y le dura un poco; y con cosquillas se rie', () => {
  calma()
  const roza = (tics: number) => {
    for (let k = 0; k < tics; k++) {
      raton('move', 2 + Math.abs((Math.floor(k / 2) % 16) - 8), 0)
      tic()
    }
  }
  roza(5 * FPS)
  expect(es().gesto).toBe('caricia')
  const sigue = hasta(() => es().gesto !== 'caricia', 6 * FPS) / FPS
  expect([sigue > 2.5, sigue < 5]).toEqual([true, true])
  calma()
  toca(3)
  expect(hasta(() => es().gesto === 'cosquillas', 30) <= 14).toBe(true)
  const rie = hasta(() => es().gesto !== 'cosquillas', 8 * FPS) / FPS
  expect([rie > 2, rie < 5]).toEqual([true, true])
})

const dichos: string[] = []
function $dice(que: string) {
  dichos.push(que)
}
test('medidas', () => {
  console.log(dichos.join('\n'))
})
