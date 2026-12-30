// Lo de todos los ficheros que ha escrito el generador, junto. Lo escribe herramientas/modlista.py mirando cuantos hay.
import type { VistasLinea } from './frames'
import { LINEA as x1 } from './linea1'
import { LINEA as x2 } from './linea2'
import { LINEA as x3 } from './linea3'
import { LINEA as x4 } from './linea4'

export const LINEA = { ...x1, ...x2, ...x3, ...x4 } as Required<VistasLinea>
