// La esquina de abajo a la derecha de la ventana: su tamano, cuantas filas alcanza por encima del prompt y que rectangulos
// estan ocupados (columna, fila, ancho y alto). La mira sensor.tsx y la lee paseo.ts.
export type Esquina = { columnas: number; filas: number; alcance: number; foco: boolean; quieta: boolean; hay: number[][] }

export function ocupadas(e: Esquina) {
  const ocupada = Array.from({ length: e.filas }, () => new Array<boolean>(e.columnas).fill(false))
  for (const [x, y, ancho, alto] of e.hay as [number, number, number, number][])
    for (let f = Math.max(0, y); f < Math.min(e.filas, y + alto); f++) ocupada[f]!.fill(true, Math.max(0, x), Math.max(0, x + ancho))
  return ocupada
}

// Si el prompt es de una linea y esta donde siempre, encima de la status line; `raya` es la fila de la de encima, y la de
// debajo va dos mas abajo.
export function enSuSitio(ocupada: boolean[][], raya: number) {
  const llena = (f: number) => ocupada[f]?.every(Boolean) === true
  return llena(raya) && !llena(raya + 1) && llena(raya + 2) && !llena(raya + 3)
}

export const mirada: { esquina?: Esquina } = {} // lo ultimo que ha visto el sensor
