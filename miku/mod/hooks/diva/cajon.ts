// Lo que se ve en el cajon de la diva: ella o, si ha salido o la han sacado, nada.
import type { Cuadro } from '../cajon'
import { CUADROS } from './cuadros'
import { COLUMNAS, LINEAS } from './frames'
import * as fuera from './fuera'
import { imagen } from './miku'

export const VACIO = Array(LINEAS).fill(' '.repeat(COLUMNAS)).join('\n')
export const QUIETA: Cuadro = { texto: CUADROS.reposo[1][0]!, cursiva: CUADROS.reposo[0] === 1 }

export function cuadro(): Cuadro {
  const { gesto, i, enPie } = imagen()
  if (enPie || gesto === 'fuera' || gesto === 'mano') return (fuera.activa() ? fuera.enCasa() : !enPie) ? QUIETA : { texto: VACIO, cursiva: false }
  const [cursiva, imagenes] = CUADROS[gesto]
  return { texto: imagenes[i]!, cursiva: cursiva === 1 }
}
