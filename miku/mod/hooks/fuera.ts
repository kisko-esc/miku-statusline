// Lo que hace Miku cuando sale de su cajon: salta fuera, corre por encima del prompt hasta donde hay sitio, hace algo de
// cuerpo entero y vuelve a meterse. Cuando sale lo deciden miku.ts y paseo.ts; dibuja.tsx pinta esto.
import { azar, bolsa } from './azar'
import { VISTAS as UNAS } from './escenas1'
import { VISTAS as OTRAS } from './escenas2'
import { enSuSitio, ocupadas, type Esquina } from './esquina'
import { estrena, hoy } from './fechas'
import { ANCLA, DURA, FPS, LIENZO, type Escena, type Vista as Imagen } from './frames'
import { LINEAS, SUYAS } from './imagenes'

export const VISTAS = { ...UNAS, ...OTRAS, ...SUYAS } as Record<Escena, [cursiva: number, imagenes: Imagen[]]>

const ACTOS: [Escena, number][] = [['baile1', 1], ['comba', 9], ['baile2', 1], ['guitarra', 4], ['baile3', 1], ['marcha', 6], ['baile4', 1], ['curiosear', 1]]
const acto = bolsa<Escena, [Escena, number]>(() => (estrena(hoy()) ? [...ACTOS, ['bengalas', 5], ['bengalas', 6], ['bengalas', 5]] : ACTOS))
let hecho: Escena | undefined

const DERRAPA = 4.6, LLEGA = 3.5 // a cuantas columnas de donde va empieza a frenar, a la ida y a la vuelta
const MEDIA = 6 // columnas que ocupa a cada lado de la suya
const LEJOS = 17 // y hasta donde llega, justo encima del prompt, al frenar o al dar un paso largo

// Va de una columna a otra en esos tics (hay FPS por segundo), pasando `ritmo` imagenes en cada uno.
type Paso = { escena: Escena; tics: number; ritmo: number; de: number; a: number; curva: (x: number) => number; atras: boolean }
let pasos: Paso[] = [], j = 0 // lo que le queda por hacer y por que tic va

const recta = (x: number) => x, entra = (x: number) => x * x, suave = (x: number) => x * x * (3 - 2 * x)
const hay = (e: Escena) => e in DURA
const quieta = (escena: Escena, en: number, veces = 1, atras = false): Paso =>
  ({ escena, tics: veces * DURA[escena], ritmo: 1, de: en, a: en, curva: recta, atras })
const mueve = (escena: Escena, de: number, a: number, tics: number, ritmo: number, curva = recta): Paso => ({ escena, tics: Math.max(1, Math.round(tics)), ritmo, de, a, curva, atras: false })

const actua = ([escena, veces]: [Escena, number], en: number): Paso[] => {
  const poner = `${escena}E` as Escena // las que se repiten tienen otra para empezar y, al reves, para acabar
  return hay(poner) ? [quieta(poner, en), quieta(escena, en, veces), quieta(poner, en, 1, true)] : [quieta(escena, en)]
}

const suya = 2 + ANCLA[LINEAS]! // la columna en la que esta ella dentro del cajon

export function sale(sitio: number) {
  const lejos = sitio - suya
  const v = Math.min(5, Math.max(2.5, lejos / 34)), zancada = v / 2.5, coge = 2.5 * v // corriendo: columnas por tic
  const uno = acto(hecho)
  hecho = uno[0]
  const vuelo = Math.min(2.2, Math.max(0.8, lejos / 75))
  j = 0
  pasos = [
    quieta('salir', suya),
    mueve('arrancarD', suya, suya + coge, DURA.arrancarD, 1, entra),
    mueve('correrD', suya + coge, sitio - DERRAPA, (lejos - DERRAPA - coge) / v, zancada),
    quieta('frenar', sitio),
    ...actua(uno, sitio),
    ...(azar(0, 1) < 0.35 ? actua(['saludo', 1], sitio) : []),
    ...(lejos < 400 && azar(0, 1) < 0.4
      ? [quieta('globosSube', sitio), mueve('globos', sitio, suya, lejos / vuelo, 1, suave), quieta('caer', suya)]
      : [mueve('arrancarI', sitio, sitio - coge, DURA.arrancarI, 1, entra), mueve('correrI', sitio - coge, suya + LLEGA, (lejos - LLEGA - coge) / v, zancada), quieta('volver', suya)]),
  ]
}

export const activa = () => pasos.length > 0
export const SEGUNDO = FPS // tics de un segundo

export function avanza() {
  if (pasos[0] && ++j >= pasos[0].tics) {
    pasos.shift()
    j = 0
  }
}

const columna = ({ de, a, curva, tics }: Paso) => Math.round(de + (a - de) * curva(j / tics))

// Si se la ve en su sitio: al empezar a salir, y ya metida del todo.
const DENTRO: Partial<Record<Escena, (j: number) => boolean>> = { salir: j => j < 6, volver: j => j >= 25, caer: j => j >= 14 }
const dentro = () => !pasos[0] || DENTRO[pasos[0].escena]?.(j) === true

// Si el cajon lo pinta la status line. Al salir y al volver lo hace un momento a la vez que esto, para que no parpadee.
export function enCasa() {
  const p = pasos[0]
  return !p || (p.escena === 'salir' ? j < 2 : (p.escena === 'volver' || p.escena === 'caer') && j >= p.tics - 5)
}

// Deja lo que este haciendo: si esta fuera, desaparece en una nube. Dice si ya estaba en su sitio.
export function interrumpe() {
  const p = pasos[0], ya = dentro()
  pasos = p && !ya ? [quieta('humo', columna(p))] : []
  j = 0
  return ya
}

export function olvida() {
  pasos = []
}

// Lo que se ve ahora en una ventana de ese tamano: donde y que texto. El suelo es la raya de encima del prompt.
export type Vista = { x: number; y: number; cursiva: boolean; texto: string }
export function vista(columnas: number, filas: number): Vista | undefined {
  const p = pasos[0]
  if (!p) return undefined
  const [cursiva, imagenes] = VISTAS[p.escena]
  const i = Math.floor(j * p.ritmo + 1e-6) % imagenes.length
  const [f, c, texto] = imagenes[p.atras ? imagenes.length - 1 - i : i]!
  const x = columna(p) - LIENZO.antes + c, y = suelo(filas) - LIENZO.arriba + f
  // Lo que se sale de la ventana, fuera; y si esta de pie en la raya, las puntas que la cortarian.
  const hasta = Math.min(filas - y, p.escena in SUYAS ? Infinity : LIENZO.arriba - f)
  const lineas = texto.split('\n').slice(Math.max(0, -y), Math.max(0, hasta))
  const caben = lineas.map(l => (x < 0 || x + l.length > columnas ? [...l].slice(Math.max(0, -x), Math.max(0, columnas - x)).join('') : l))
  return { x: Math.max(0, x), y: Math.max(0, y), cursiva: cursiva === 1, texto: caben.join('\n') }
}

// Lo mismo a tiras: los huecos no se dibujan, que borrarian lo que tuvieran debajo; menos los mas pequenos, que solo dejarian
// ver letras sueltas.
export type Tira = { x: number; y: number; largo: number; cursiva: boolean; texto: string }
export function tiras(columnas: number, filas: number): Tira[] {
  const v = vista(columnas, filas), salen: Tira[] = []
  for (const [i, linea] of (v?.texto.split('\n') ?? []).entries()) {
    let x = v!.x
    for (const texto of linea.split(/(^ +| {3,})/)) {
      const largo = [...texto].length
      if (texto.trim()) salen.push({ x, y: v!.y + i, largo, cursiva: v!.cursiva, texto })
      x += largo
    }
  }
  return salen
}

// La fila de la raya de encima del prompt.
export const suelo = (filas: number) => filas - 1 - LINEAS - LIENZO.prompt

export const sigue = (e: Esquina) => enSuSitio(ocupadas(e), suelo(e.filas))

// La columna de la ventana en la que se pone, si se puede: donde menos texto tape. Lo unico que iria por delante de ella son
// los avisos que salen justo encima del prompt, a la derecha; si no dejan sitio, a su izquierda.
export function busca(e: Esquina, columnas: number): number | undefined {
  const ocupada = ocupadas(e), raya = suelo(e.filas)
  if (!enSuSitio(ocupada, raya) || e.quieta || !e.foco || columnas < 80 || raya < e.alcance) return undefined
  const cerca = ocupada.slice(raya - e.alcance, raya), aviso = ocupada[raya - 1]!, antes = columnas - e.columnas
  const tapa = (fila: boolean[], x: number, lado: number) => fila.slice(Math.max(0, x - lado), x + lado + 1).filter(Boolean).length
  const sitios: [number, number][] = [] // cuantas celdas tapa y en que columna
  for (let x = MEDIA; x < e.columnas - MEDIA; x++) if (!tapa(aviso, x, LEJOS)) sitios.push([cerca.reduce((n, fila) => n + tapa(fila, x, MEDIA), 0), x])
  // Si el aviso llega hasta el borde de lo que se mira, no se sabe donde empieza.
  if (!sitios.length) return (aviso[0] ? Math.round(columnas / 2) : antes + aviso.indexOf(true)) - LEJOS - 1
  const menos = Math.min(...sitios.map(([n]) => n))
  const buenos = sitios.filter(([n]) => n === menos)
  return antes + buenos[Math.floor(azar(0, buenos.length))]![1]
}
