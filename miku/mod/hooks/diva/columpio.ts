// Como se columpia la diva cuando la llevan colgada de una mano. La mano va al puntero sin tirones y ella, de la mano para abajo, es un pendulo: se queda atras cuando la mano
// arranca, se adelanta cuando frena y, si la dejan quieta, se va parando sola. Los balanceos estan dibujados, de varios tamanos y cada uno con su ida y su vuelta: se ensena la
// imagen que va mas o menos por el mismo angulo, a la misma velocidad, y que sigue bien a la de antes. Todo en imagenes: 30 por segundo.
export const VUELTA = 58 // imagenes de una ida y una vuelta: lo que tarda alguien de su altura colgado de una mano
const MANO = 22 / 30 // lo deprisa que alcanza la mano al puntero
const PESA = 0.1933 // lo que tira de ella la gravedad, en columnas por imagen y por imagen
const NOTA = 0.3 // y la parte de los tirones de la mano que nota: con todos, a poco que se moviera el raton, daria la vuelta de campana
const FRENA = 0.1
const TROZOS = 4 // cada imagen se calcula en varios pasos

export type Mano = { x: number; vx: number; fila: number; vf: number } // donde va la mano, en columnas y filas de la ventana, y a que velocidad
export type Cuerpo = { an: number; va: number } // cuanto se ha ido hacia la derecha, en grados, y a que velocidad; medida tambien en grados: en un balanceo de 14, pasa por abajo a 14

const GIRA = (2 * Math.PI) / VUELTA, G = Math.PI / 180

// Una imagen mas: la mano va hacia (x, fila) y el cuerpo la sigue. `tope`: lo mas que se balancea.
export function lleva(m: Mano, c: Cuerpo, x: number, fila: number, tope: number) {
  const d = 1 / TROZOS
  for (let k = 0; k < TROZOS; k++) {
    const ax = MANO * (MANO * (x - m.x) - 2 * m.vx), af = MANO * (MANO * (fila - m.fila) - 2 * m.vf)
    m.vx += ax * d
    m.x += m.vx * d
    m.vf += af * d
    m.fila += m.vf * d
    c.va += GIRA * d * (-(Math.sin(c.an * G) + (NOTA * ax * Math.cos(c.an * G)) / PESA) / G - 2 * FRENA * c.va)
    c.an += GIRA * d * c.va
    const cuanto = Math.hypot(c.an, c.va)
    if (cuanto > tope) [c.an, c.va] = [(c.an * tope) / cuanto, (c.va * tope) / cuanto]
  }
}

// Que balanceo (por su orden) y que imagen; -1, colgada quieta. Los de `balanceos` son sus angulos.
export type Imagen = [balanceo: number, k: number]
const QUIETA = 2.6 // con menos que esto, se la ve parada
const SEGUIR = 0.7, VELOCIDAD = 0.2 // lo que importa seguir bien a la imagen de antes, y llevar la misma velocidad; lo demas es el angulo
const punto = (a: number, k: number): [number, number] => [a * Math.sin(k * GIRA), a * Math.cos(k * GIRA)]
const DERECHA = 0, IZQUIERDA = VUELTA / 2 // las imagenes en las que pasa por la vertical, y hacia donde va

export function elige(c: Cuerpo, balanceos: readonly number[], antes: Imagen): Imagen {
  const cuanto = Math.hypot(c.an, c.va), quieta = antes[0] < 0
  // Se para, y echa a andar, justo en la vertical: asi no se nota el cambio.
  if (quieta) {
    if (cuanto < QUIETA + 0.8) return [-1, antes[1] + 1]
    antes = [0, (Math.abs(c.va) > 1 ? c.va : c.an) > 0 ? DERECHA : IZQUIERDA]
  } else if (cuanto < QUIETA && antes[0] === 0 && [DERECHA, IZQUIERDA, VUELTA].some(k => Math.abs(antes[1] + 1 - k) < 1)) return [-1, 0]
  const [an, va] = punto(balanceos[antes[0]]!, antes[1]), espera = quieta ? 0 : an + va * GIRA // donde tocaria estar, siguiendo como iba
  let mejor: Imagen = [0, 0], menos = Infinity
  for (const [b, a] of balanceos.entries())
    for (let k = 0; k < VUELTA; k++) {
      const [x, v] = punto(a, k), cuesta = (x - c.an) ** 2 + VELOCIDAD * (v - c.va) ** 2 + SEGUIR * (x - espera) ** 2
      if (cuesta < menos) [mejor, menos] = [[b, k], cuesta]
    }
  return mejor
}
