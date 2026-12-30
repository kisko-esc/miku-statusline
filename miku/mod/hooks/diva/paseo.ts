// Cuando sale la diva de paseo: igual que la clasica (../paseo.ts), con su reloj. Mira la ventana con el sensor; si hay sitio, pide las piezas en
// las que se la dibuja por delante de todo; y cuando estan, sale. Si alguna falla, se queda en su cajon. Si la cogen con el raton, o la dejan en la raya, de eso se ocupa mano.ts.
import type { Piezas } from '../../types'
import { azar } from '../azar'
import { mirada } from '../esquina'
import type { Hechos } from '../hechos'
import { FPS } from './frames'
import * as fuera from './fuera'
import * as mano from './mano'
import * as miku from './miku'

let t = 0
let piezas: Piezas = '', desde = 0 // lo que ha pedido, y cuando
let mirando = -Infinity // hasta cuando ha tenido puesto el sensor
let sitio = 0 // la columna a la que va
let va: '' | 'sale' | 'anda' = '' // si ya va para alla o ya esta fuera
let faltan = 0 // imagenes que lleva sin alguna pieza
let proximo = 0 // cuando puede volver a intentarlo
let fallos = 0

export const pide = () => piezas
export const cuantosFallos = () => fallos

function pon(que: Piezas) {
  piezas = que
  desde = t
  va = ''
  faltan = 0
  if (que === 'mira' && t - mirando > FPS / 2) mirada.esquina = undefined // si es de hace nada, vale: el sensor aun no se ha quitado, y solo vuelve a contestar si cambia algo
}

// Lo deja por ahora, y ella sola no lo vuelve a intentar hasta dentro de esos segundos. Lo que le hayan pedido sigue en pie: sale a hacerlo en cuanto este libre.
function luego(segundos: number) {
  pon('')
  proximo = t + segundos * FPS
}

// O es que no puede salir, y entonces tampoco a lo que le han pedido.
function deja(segundos: number) {
  luego(segundos)
  miku.noPasea()
}

// `estan`: si estan puestas todas las piezas que se piden para salir.
export function avanza(h: Hechos, estan: boolean) {
  t += 1
  if (piezas || mano.pide()) mirando = t
  if (mano.suelta()) {
    if (piezas) pon('')
    proximo = Math.max(proximo, t + 30 * FPS)
    return
  }
  if (piezas === 'fuera') {
    if (!va) {
      if (h.leyendo) deja(3)
      else if (!miku.libre()) luego(3)
      else if (estan) {
        miku.pasea(sitio)
        va = 'sale'
      } else if (t - desde > 1.5 * FPS) {
        fallos += 1
        deja(60)
      }
    } else if (va === 'sale') {
      if (fuera.activa()) va = 'anda'
      else if (!miku.pasear() || t - desde > 6 * FPS) {
        miku.recoge() // se ha entretenido con otra cosa
        luego(3)
      }
    } else if (!fuera.activa()) luego(azar(150, 300)) // ya ha vuelto
    else {
      faltan = estan ? 0 : faltan + 1
      if (h.leyendo || faltan > 3) {
        // Ya no se la puede ver entera. Si es porque ha cambiado lo de abajo, a lo que le pidan entonces si puede salir.
        miku.recoge(true)
        if (!h.leyendo) fallos += 1
        luego(60)
      } else if (mirada.esquina && !fuera.sigue(mirada.esquina)) miku.recoge()
    }
  } else if (piezas === 'mira') {
    if (!miku.libre()) luego(3)
    else if (mirada.esquina) {
      const donde = fuera.busca(mirada.esquina, h.ancho, miku.lePiden())
      if (donde !== undefined) {
        sitio = donde
        pon('fuera')
      } else if (!miku.laMandan() || t - desde > 1.5 * FPS) deja(30) // al que acaba de pedirselo aun se le esta cerrando el menu de las ordenes
    } else if (t - desde > 3 * FPS) deja(60) // no contesta: ahora no se puede
  } else if (miku.libre() && !h.leyendo && h.ventana[0] && (miku.laMandan() || (!h.quieta && t >= proximo))) pon('mira')
}
