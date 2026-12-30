// A que altura esta la raya de encima del prompt, que es el suelo de la diva. Cuando la persona escribe varias lineas, el prompt crece hacia arriba y la raya sube con el. Lo mira
// sensor.tsx en la esquina de abajo a la derecha de la ventana.
import type { Beneath } from 'claude-code'
import { LINEAS } from './frames'

export const prompt: { crece?: number } = {} // cuantas filas mas arriba que con una sola linea; si no se sabe, es que ahi abajo hay otra cosa

// Las dos rayas del prompt ocupan la fila entera; lo que se escribe entre ellas es de otra clase, y no llega de lado a lado. La de abajo no se mueve.
export function cuantoCrece(hay: readonly Beneath[], columnas: number, filas: number): number | undefined {
  const raya = (f: number) => {
    const llena = new Array<boolean>(columnas).fill(false)
    for (const b of hay) if (b.kind === 'conversation' && f >= b.y && f < b.y + b.rows) llena.fill(true, Math.max(0, b.x), Math.max(0, b.x + b.columns))
    return llena.every(Boolean)
  }
  const abajo = filas - 2 - LINEAS
  if (!raya(abajo) || raya(abajo + 1)) return undefined
  for (let f = abajo - 2; f >= 0; f--) if (raya(f)) return abajo - 2 - f
  return undefined
}
