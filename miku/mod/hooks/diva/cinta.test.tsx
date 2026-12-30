// Las imagenes de cada gesto: por donde se sigue y por donde se sale. Se miran todas, una por una, que es donde se escaparia un salto.
import { expect, test } from 'claude-code/testing'
import { deprisa, FIN, hastaElFin, largo, sigue, vaUnaVez } from './cinta'
import { CUADROS } from './cuadros'
import { PARTES, REJILLA, type Gesto } from './frames'

const GESTOS = (Object.keys(PARTES) as Gesto[]).filter(g => g !== 'mirar')
const todas = (g: Gesto) => largo(g) + PARTES[g].salidas.reduce((n, [, k]) => n + k, 0)

// Las imagenes que van seguidas en el dibujo. El principio del reposo es el FIN de los demas.
function vecinas(g: Gesto): Set<string> {
  const { entra, salidas } = PARTES[g], fin = largo(g), pares = new Set<string>()
  const une = (a: number, b: number) => (pares.add(`${a} ${b}`), pares.add(`${b} ${a}`))
  for (let i = 1; i < fin; i++) une(i - 1, i)
  if (!vaUnaVez(g)) une(fin - 1, entra)
  let de = fin
  for (const [desde, cuantas] of salidas) {
    une(entra + desde, de)
    for (let k = 1; k < cuantas; k++) une(de + k - 1, de + k)
    de += cuantas
  }
  return pares
}

test('hay tantas imagenes como dicen las cuentas', () => {
  for (const g of GESTOS) expect([g, CUADROS[g][1].length]).toEqual([g, todas(g)])
  expect(CUADROS.mirar[1].length).toBe(REJILLA.columnas * REJILLA.filas * REJILLA.ojos)
})

test('si no tiene prisa pasa por todas, sin saltarse ninguna, y el que se repite vuelve a empezar', () => {
  for (const g of GESTOS) {
    const vistas = [0]
    while (vistas.length <= 2 * largo(g)) {
      const i = sigue(g, vistas.at(-1)!, false)
      if (i === FIN) break
      vistas.push(i)
    }
    const una = Array.from({ length: largo(g) }, (_, i) => i)
    expect([g, vistas.slice(0, largo(g))]).toEqual([g, una])
    if (vaUnaVez(g)) expect([g, vistas.length]).toEqual([g, largo(g)])
    else expect([g, vistas[largo(g)]]).toEqual([g, PARTES[g].entra])
  }
})

test('si quiere dejarlo coge la primera salida que viene y la hace entera', () => {
  for (const g of GESTOS.filter(g => !vaUnaVez(g))) {
    const { entra, vuelta, salidas } = PARTES[g]
    for (let i = 0; i < entra + vuelta; i++) {
      const van: number[] = []
      for (let k = i; k !== FIN; k = sigue(g, k, true)) {
        van.push(k)
        if (van.length > 1000) throw new Error(`${g} no acaba desde ${i}`)
      }
      // Los pasos que da en la vuelta antes de salir son los que faltan hasta la salida mas cercana, o hasta el final del reposo.
      const fuera = van.findIndex(k => k >= entra + vuelta), dentro = fuera < 0 ? van.length : fuera
      const faltan = salidas.map(([d]) => (entra + d >= i ? entra + d - i : entra + d - i + vuelta))
      if (!entra) faltan.push(vuelta - 1 - i)
      expect([g, i, dentro - 1]).toEqual([g, i, Math.min(...faltan)])
      const cual = salidas.find(([d]) => entra + d === van[dentro - 1])
      expect([g, i, fuera < 0 ? 0 : van.length - fuera]).toEqual([g, i, fuera < 0 ? 0 : cual![1]])
    }
  }
})

test('desde cualquier imagen llega al principio del reposo sin saltos, y en menos de lo que tardaria por las buenas', () => {
  for (const g of GESTOS) {
    const junto = vecinas(g), { entra } = PARTES[g]
    // De donde se puede pasar al principio del reposo: de la primera de la entrada, de la ultima de cada salida y de los dos extremos de los que van una vez.
    const finales = new Set([entra ? 0 : -1, ...(vaUnaVez(g) || !entra ? [0, largo(g) - 1] : [])])
    let de = largo(g)
    for (const [, k] of PARTES[g].salidas) finales.add((de += k) - 1)
    let peor = 0
    for (let i = 0; i < todas(g); i++) {
      const camino = hastaElFin(g, i), pasos = [i, ...camino]
      const saltos = camino.filter((k, n) => !junto.has(`${pasos[n]} ${k}`))
      if (saltos.length || !finales.has(pasos.at(-1)!)) throw new Error(`${g} desde ${i}: ${pasos.join(' ')}`)
      let sinPrisa = 0
      for (let k = sigue(g, i, true); k !== FIN; k = sigue(g, k, true)) sinPrisa += 1
      expect([g, i, camino.length <= sinPrisa]).toEqual([g, i, true])
      peor = Math.max(peor, camino.length)
    }
    expect([g, peor <= 90]).toEqual([g, true])
  }
})

test('al asomarse no se deshace: antes no estaba', () => {
  for (let i = 0; i < largo('asomar'); i++) expect(hastaElFin('asomar', i).every((k, n, van) => k > (n ? van[n - 1]! : i))).toBe(true)
})

test('con prisa ve las que le da tiempo, repartidas, y siempre la ultima', () => {
  const camino = Array.from({ length: 40 }, (_, k) => k)
  expect(deprisa(camino, 2, Infinity)).toEqual(camino.filter(k => k % 2))
  for (const [n, ritmo, tope] of [[40, 2, 9], [7, 3, 9], [1, 2, 9], [90, 2, 8], [16, 2, 8]] as const) {
    const van = deprisa(camino.concat(camino).concat(camino).slice(0, n).map((_, k) => k), ritmo, tope)
    expect([n, van.length <= Math.min(tope, Math.ceil(n / ritmo)), van.at(-1)]).toEqual([n, true, n - 1])
    const pasos = van.map((k, i) => k - (i ? van[i - 1]! : -1))
    expect(Math.max(...pasos) - Math.min(...pasos) <= 1).toBe(true)
  }
  expect(deprisa([], 2, 9)).toEqual([])
})
