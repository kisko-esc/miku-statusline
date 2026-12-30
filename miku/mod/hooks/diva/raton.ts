// Lo que le hacen a la diva con el raton, y a donde mira. Las reglas son las de la clasica (../raton.ts); lo que cambia es la mirada: con mas
// sitios, pasa de uno a otro por los de en medio, y al parpadear los ojos pasan por medio cerrados.
import { azar } from '../azar'
import { largo } from './cinta'
import { FPS, REJILLA, type Gesto } from './frames'

const { columnas: COLS, filas: FILS, ojos: OJOS } = REJILLA
const CENTRO = [(COLS - 1) / 2, (FILS - 1) / 2] as const
const ATENTA = 6 * FPS // imagenes que sigue mirando un puntero que ya no se mueve
const LEE = 2.5 * FPS // y lo que escribe la persona
const GUSTO = 3 * FPS // lo que le dura el gusto cuando dejan de acariciarla
const RISA = 3 * FPS // y la risa cuando dejan de hacerle cosquillas
const PARPADEO = [1, 2, 2, 1, 1] // los ojos en cada imagen: a medias, cerrados y, que es mas lento, otra vez a medias hasta abrirlos
const MUELLE = 10 / FPS // lleva la mirada sin tirones: arranca y frena
const EMPIEZA = 10 // tics que tarda como mucho en hacer caso cuando la tocan

let t = 0
let va: [number, number] = [...CENTRO], esta: [number, number] = [...CENTRO], v: [number, number] = [0, 0] // casilla a la que mira, por la que va y a que velocidad
let mira = -Infinity, lee = -Infinity // hasta cuando mira el puntero, y el prompt
let guino = 3 * FPS // cuando parpadea
let vuelve = 0 // con prisa por ponerse de frente: tics que le quedan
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
    enfadada = t + EMPIEZA + largo('enfado')
    return 'enfado'
  }
  if (e.type !== 'move' && e.type !== 'enter') return undefined
  // Con el boton pulsado llega tambien lo que hace fuera. A eso atiende menos: si lo sueltan alli, puede que nadie lo diga.
  mira = t + (e.x < 0 || e.y < 0 || e.x >= ancho || e.y >= alto ? FPS / 2 : ATENTA)
  const dentro = (n: number, tope: number) => Math.min(tope - 1, Math.max(0, n))
  va = [dentro(((e.x + 0.5) / ancho) * COLS - 0.5, COLS), dentro(((e.y + 0.5) / alto) * (FILS + 0.8) - 0.9, FILS)]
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

// No era un toque, que se la llevan.
export function cogen() {
  toques.pop()
  mira = lee = caricia = risa = -Infinity
  antesX = undefined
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
    v[k] = vuelve ? falta / vuelve : v[k] + MUELLE * (MUELLE * falta - 2 * v[k])
    if (Math.abs(falta) < 0.05 && Math.abs(v[k]) < 0.05) [esta[k], v[k]] = [va[k], 0]
    else esta[k] += v[k]
  }
  if (vuelve) vuelve -= 1
  if (t >= guino + PARPADEO.length) guino = t + azar(2, 5) * FPS
}

// La imagen de mirar que toca: en cada casilla, una por cada apertura de los ojos.
const ojos = () => PARPADEO[Math.floor(t - guino)] ?? 0
const casilla = () => [Math.round(esta[0]), Math.round(esta[1])] as const
export const imagen = () => (casilla()[1] * COLS + casilla()[0]) * OJOS + ojos()
export const deFrente = () => casilla()[0] === CENTRO[0] && casilla()[1] === CENTRO[1] && ojos() === 0
// Va a dejar de mirar. `tics`: si tiene prisa, en cuantos.
export function deVuelta(tics = 0) {
  va = [...CENTRO]
  if (!tics || (vuelve && vuelve <= tics)) return
  vuelve = tics
  if (guino > t) guino = Math.max(guino, t + tics + 1) // y sin ponerse a parpadear ahora
}
export function empieza() {
  esta = [...CENTRO]
  v = [0, 0]
  vuelve = 0
}
