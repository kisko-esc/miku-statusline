// Lo de todos los ficheros que ha escrito el generador, junto. Lo escribe herramientas/modlista.py mirando cuantos hay.
import type { Cuadros } from './frames'
import { CUADROS as x1 } from './imagenes1'
import { CUADROS as x2 } from './imagenes2'

export const CUADROS = { ...x1, ...x2 } as Required<Cuadros>
