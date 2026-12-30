// Los paseos: cuando le apetece salir, mira la ventana con el sensor; si hay sitio, pide las piezas en las que se la dibuja por
// delante de todo; y cuando estan, sale. Si alguna falla, se queda en su cajon.
import type { Piezas } from '../types'
import { azar } from './azar'
import { mirada } from './esquina'
import { FPS } from './frames'
import * as fuera from './fuera'
import type { Hechos } from './hechos'
import * as miku from './miku'

let t = 0
let piezas: Piezas = '', desde = 0 // lo que ha pedido, y cuando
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
  if (que === 'mira') mirada.esquina = undefined
}

// Lo deja, y no lo vuelve a intentar hasta dentro de esos segundos.
function deja(segundos: number) {
  pon('')
  proximo = t + segundos * FPS
  miku.noPasea()
}

function falla() {
  fallos += 1
  deja(60)
}

// `estan`: si estan puestas todas las piezas que se piden para salir.
export function avanza(h: Hechos, estan: boolean) {
  t += 1
  if (piezas === 'fuera') {
    if (!va) {
      if (!miku.libre() || h.leyendo) deja(3)
      else if (estan) {
        miku.pasea(sitio)
        va = 'sale'
      } else if (t - desde > 1.5 * FPS) falla()
    } else if (va === 'sale') {
      if (fuera.activa()) va = 'anda'
      else if (!miku.pasear() || t - desde > 6 * FPS) {
        miku.recoge() // se ha entretenido con otra cosa
        deja(3)
      }
    } else if (!fuera.activa()) deja(azar(150, 300)) // ya ha vuelto
    else {
      faltan = estan ? 0 : faltan + 1
      if (h.leyendo || faltan > 3) {
        // Ya no se la puede ver entera.
        miku.recoge(true)
        if (h.leyendo) deja(60)
        else falla()
      } else if (mirada.esquina && !fuera.sigue(mirada.esquina)) miku.recoge()
    }
  } else if (piezas === 'mira') {
    if (!miku.libre()) deja(3)
    else if (mirada.esquina) {
      const donde = fuera.busca(mirada.esquina, h.ancho)
      if (donde === undefined) deja(30)
      else {
        sitio = donde
        pon('fuera')
      }
    } else if (t - desde > 3 * FPS) deja(60) // no contesta: ahora no se puede
  } else if (miku.libre() && !h.leyendo && h.ventana[0] && (miku.laMandan() || (!h.quieta && t >= proximo))) pon('mira')
}
