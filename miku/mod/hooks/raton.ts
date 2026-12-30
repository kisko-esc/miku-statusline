// Lo que le hacen con el raton, y a donde mira. Solo lo hay a pantalla completa: miku.ts cuenta aqui lo que toca su cajon.
import { azar } from './azar'
import { FPS, LARGO, REJILLA, type Gesto } from './frames'

const { columnas: COLS, filas: FILS } = REJILLA
const CENTRO = [(COLS - 1) / 2, (FILS - 1) / 2] as const
const ATENTA = 6 * FPS // imagenes que sigue mirando un puntero que ya no se mueve
const LEE = 2.5 * FPS // y lo que escribe la persona
const GUSTO = 3 * FPS // lo que le dura el gusto cuando dejan de acariciarla
const RISA = 3 * FPS // y la risa cuando dejan de hacerle cosquillas

let t = 0
let va: [number, number] = [...CENTRO], esta: [number, number] = [...CENTRO] // casilla a la que mira y por la que va
let mira = -Infinity, lee = -Infinity // hasta cuando mira el puntero, y el prompt
let guino = 3 * FPS // cuando parpadea
// Acariciar es pasar el raton por la cabeza de un lado a otro: cada pasada cuenta en cuanto recorre un par de columnas, que si no
// bastaria con que temblara el pulso.
let antesX: number | undefined, lado = 0, giro = 0, cuenta = false, pasadas: number[] = [], caricia = -Infinity
let toques: number[] = [], enfadada = -Infinity
let risa = -Infinity // hasta cuando le duran las cosquillas
let mimos = 0, ultimo = -Infinity // cuantas veces lo ha dicho, y cuando la ultima

export const cuantosMimos = () => mimos

// El raton ha hecho algo encima de su cajon. Devuelve lo que le provoca, si es algo.
export function pasa(e: { type: string; x: number; y: number }, ancho: number, alto: number): Gesto | undefined {
  if (e.type === 'leave') {
    antesX = undefined
    mira = Math.min(mira, t + FPS / 2)
    return undefined
  }
  const enCabeza = e.y < alto / 2
  if (e.type === 'down') {
    if (t < enfadada) return undefined
    toques = [...toques.filter(x => t - x < 3 * FPS), t]
    caricia = -Infinity
    risa = enCabeza || toques.length >= 5 ? -Infinity : t + RISA
    if (toques.length < 5) return enCabeza ? 'toque' : 'cosquillas'
    toques = []
    enfadada = t + LARGO.enfado
    return 'enfado'
  }
  if (e.type !== 'move' && e.type !== 'enter') return undefined
  mira = t + ATENTA
  // Con el boton pulsado llega tambien lo que hace fuera.
  const dentro = (n: number, tope: number) => Math.min(tope - 1, Math.max(0, n))
  va = [dentro(((e.x + 0.5) / ancho) * COLS - 0.5, COLS), dentro(((e.y + 0.5) / alto) * (FILS + 0.6) - 0.5, FILS)]
  if (antesX !== undefined && e.x !== antesX && enCabeza) {
    const hacia = Math.sign(e.x - antesX)
    if (hacia !== lado) [lado, giro, cuenta] = [hacia, antesX, true]
    if (cuenta && Math.abs(e.x - giro) >= 2) [pasadas, cuenta] = [[...pasadas.filter(x => t - x < 2.5 * FPS), t], false]
    if (t < caricia) caricia = t + GUSTO // mientras sigan
    else if (pasadas.length >= 3 && t - pasadas[0]! < 2.5 * FPS && t >= enfadada) {
      pasadas = []
      caricia = t + GUSTO
    }
  }
  antesX = e.x
  if (t < risa && !enCabeza) risa = t + RISA // mientras le sigan haciendo cosquillas, se sigue riendo
  return undefined
}

// La persona escribe en el prompt, que esta encima.
export function escribe(x: number) {
  lee = t + LEE
  if (t >= mira) va = [CENTRO[0] + x * CENTRO[0], 0.4]
}

// Lo que le pide el cuerpo: dejarse acariciar, reirse o mirar. Si solo es por lo que escriben, `lee`: tiene menos importancia.
export const quiere = (): { gesto: Gesto; lee: boolean } | undefined =>
  t < caricia ? { gesto: 'caricia', lee: false } : t < risa ? { gesto: 'cosquillas', lee: false } : t < mira ? { gesto: 'mirar', lee: false } : t < lee ? { gesto: 'mirar', lee: true } : undefined

export function avanza() {
  t += 1
  if ((t >= mira && t >= lee) || t < caricia || t < risa) va = [...CENTRO] // si la acarician no persigue el puntero: lo disfruta
  // Lo dice cada poco, mientras le dura.
  if (t < caricia && t - ultimo >= 2.5 * FPS) [mimos, ultimo] = [mimos + 1, t]
  for (const k of [0, 1] as const) {
    const falta = va[k] - esta[k]
    esta[k] += Math.abs(falta) < 0.1 ? falta : Math.sign(falta) * Math.min(1, Math.max(0.12, Math.abs(falta) * 0.3))
  }
  if (t > guino + 3) guino = t + azar(2, 5) * FPS
}

// La imagen de mirar que toca: en cada casilla hay dos, con los ojos abiertos y cerrados.
export const imagen = () => (Math.round(esta[1]) * COLS + Math.round(esta[0])) * 2 + (t >= guino ? 1 : 0)
export const deFrente = () => Math.round(esta[0]) === CENTRO[0] && Math.round(esta[1]) === CENTRO[1] && t < guino
export const deVuelta = () => (va = [...CENTRO]) // va a dejar de mirar
export const empieza = () => (esta = [...CENTRO])
