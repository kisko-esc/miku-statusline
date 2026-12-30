// Lo que se ve en el cajon de Miku: ella o, si ha salido, nada.
import * as fuera from './fuera'
import { COLUMNAS, CUADROS, LINEAS } from './imagenes'
import { imagen } from './miku'

export type Cuadro = { texto: string; cursiva: boolean }
export const VACIO = Array(LINEAS).fill(' '.repeat(COLUMNAS)).join('\n')
export const QUIETA: Cuadro = { texto: CUADROS.reposo[1][0]!, cursiva: CUADROS.reposo[0] === 1 }

export function cuadro(): Cuadro {
  const { gesto, i } = imagen()
  if (gesto === 'fuera') return fuera.enCasa() ? QUIETA : { texto: VACIO, cursiva: false }
  const [cursiva, imagenes] = CUADROS[gesto]
  return { texto: imagenes[i]!, cursiva: cursiva === 1 }
}
