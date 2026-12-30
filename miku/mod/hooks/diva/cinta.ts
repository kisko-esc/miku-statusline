// Las imagenes de un gesto van seguidas, como en una cinta: la entrada, la vuelta y las salidas. Cada salida se coge en un momento de la
// vuelta, uno en el que esta mas quieta, y acaba en el principio del reposo, que es de donde salen todos los gestos. Los que van una vez
// empiezan y acaban ahi. Aqui se dice que imagen toca y, si hay prisa, por donde se llega antes a ese principio; nunca se da un salto.
// Hay dos juegos: el de su cajon y el de cuerpo entero, de pie en la raya. Se cambia de uno a otro cuando no esta en ninguno.
import { PARTES, PARTES_LINEA, UNA_VEZ, type EnLinea, type Gesto } from './frames'

export const FIN = -1 // ya esta en el principio del reposo: puede empezar otra cosa
export const vaUnaVez = (g: Gesto) => UNA_VEZ.includes(g)

// La primera imagen de cada salida y la que va detras de su ultima.
type Partes = Partial<Record<Gesto, (typeof PARTES)[Gesto]>>
type Tramo = { desde: number; de: number; a: number }
const juego = (partes: Partes) => ({
  partes,
  tramos: Object.fromEntries(
    Object.entries(partes).map(([g, { entra, vuelta, salidas }]) => {
      let de = entra + vuelta
      return [g, salidas.map(([desde, cuantas]) => ({ desde: entra + desde, de, a: (de += cuantas) }))]
    }),
  ) as Partial<Record<Gesto, Tramo[]>>,
})
const CAJON = juego(PARTES), RAYA = juego(PARTES_LINEA)
let puesto = CAJON
export const enRaya = (si: boolean) => void (puesto = si ? RAYA : CAJON)
export const seHaceEnRaya = (g: Gesto): g is EnLinea => g in PARTES_LINEA
const parte = (g: Gesto) => puesto.partes[g]!, tramos = (g: Gesto) => puesto.tramos[g]!

export const entrada = (g: Gesto) => parte(g).entra
export const vuelta = (g: Gesto) => parte(g).vuelta
export const largo = (g: Gesto) => entrada(g) + vuelta(g) // imagenes de verlo entero una vez

// La siguiente si no tiene prisa. Si quiere dejarlo, coge la primera salida que venga. En una salida ya no se puede volver atras.
export function sigue(g: Gesto, i: number, deja: boolean): number {
  const entra = entrada(g), fin = largo(g)
  if (i >= fin) return tramos(g).some(s => s.a === i + 1) ? FIN : i + 1
  const salida = deja ? tramos(g).find(s => s.desde === i) : undefined
  if (salida) return salida.de
  if (i + 1 < fin) return i + 1
  return vaUnaVez(g) || (deja && !entra) ? FIN : entra // el final del reposo es su principio
}

const seguidas = (de: number, a: number) => Array.from({ length: Math.abs(a - de) }, (_, k) => de + Math.sign(a - de) * (k + 1)) // sin la primera
const masCorto = (caminos: number[][]) => caminos.reduce((a, b) => (b.length < a.length ? b : a))

// Todas las imagenes que hay hasta el principio del reposo, por el camino mas corto. `atras`: tambien vale deshacer lo hecho.
export function hastaElFin(g: Gesto, i: number, atras = true): number[] {
  const entra = entrada(g), fin = largo(g), vuelve = atras && g !== 'asomar' // al asomarse, antes no estaba
  if (i >= fin) return seguidas(i, tramos(g).find(s => i < s.a)!.a - 1)
  if (i < entra) return seguidas(i, 0)
  const caminos: number[][] = []
  const llega = (a: number, sigue: number[]) => {
    // Por la vuelta, que es redonda.
    caminos.push([...(a >= i ? seguidas(i, a) : [...seguidas(i, fin - 1), ...seguidas(entra - 1, a)]), ...sigue])
    if (vuelve && a !== i) caminos.push([...(a <= i ? seguidas(i, a) : [...seguidas(i, entra), ...seguidas(fin, a)]), ...sigue])
  }
  if (vaUnaVez(g) || !entra) {
    caminos.push(seguidas(i, fin - 1))
    if (vuelve) caminos.push(seguidas(i, entra))
  } else if (vuelve) caminos.push([...seguidas(i, entra), ...seguidas(entra, 0)], [...seguidas(i, fin - 1), entra, ...seguidas(entra, 0)]) // la entrada, al reves
  if (!vaUnaVez(g)) for (const s of tramos(g)) llega(s.desde, seguidas(s.de - 1, s.a - 1))
  return masCorto(caminos)
}

// De un camino, las que se ven si va a `ritmo` imagenes por tic, o mas deprisa si no llega en `tope` tics. La ultima, siempre.
export function deprisa(camino: number[], ritmo: number, tope: number): number[] {
  const n = Math.min(tope, Math.ceil(camino.length / ritmo))
  return Array.from({ length: n }, (_, k) => camino[Math.ceil(((k + 1) * camino.length) / n) - 1]!)
}
