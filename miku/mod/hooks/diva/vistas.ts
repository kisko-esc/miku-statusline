// Lo de todos los ficheros que ha escrito el generador, junto. Lo escribe herramientas/modlista.py mirando cuantos hay.
import type { Vistas } from './frames'
import { VISTAS as x1 } from './escenas1'
import { VISTAS as x2 } from './escenas2'
import { VISTAS as x3 } from './escenas3'
import { VISTAS as x4 } from './escenas4'

export const VISTAS = { ...x1, ...x2, ...x3, ...x4 } as Required<Vistas>
