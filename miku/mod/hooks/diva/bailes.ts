// Los bailes que se sabe, en su orden. Se le puede pedir uno por su nombre, en cualquiera de los dos idiomas, o por su numero, que es el sitio en el que esta: /miku baila macarena, /miku baila 5.
// De quien es cada uno y con que permiso, en CREDITS.md. Solo van los que se pueden repartir.
import { azar } from '../azar'
import { llano, t } from '../idioma'
import { DURA, FPS, type Escena } from './frames'

// Como se llama en cada idioma y con que otras palabras se le conoce.
const SON: readonly [baile: Escena, es: string, en: string, tambien?: string][] = [
  ['macarena', 'Macarena', 'Macarena'],
  ['charles', 'Charlestón', 'Charleston', 'charles'],
  ['pollo', 'Baile del pollo', 'Chicken dance', 'pajaritos gallina birdie'],
  ['twist2', 'Twist', 'Twist'],
  ['egipcio', 'Paso egipcio', 'Egyptian walk', 'egipcia egipto egypt'],
  ['m39', '39 (San-kyū)', '39 (San-kyū)', 'sankyu sankyuu'],
  ['hand', 'Hand in Hand', 'Hand in Hand'],
  ['gomen', 'Kawaikute Gomen', 'Kawaikute Gomen', 'kawaii'],
  ['snow', 'Snow halation', 'Snow halation', 'nieve'],
  ['wave5', 'WAVEFILE: brazos y rodilla', 'WAVEFILE: arms and knee'],
  ['wave6', 'WAVEFILE: pasos y vuelta entera', 'WAVEFILE: steps and a full turn'],
  ['wave7', 'WAVEFILE: zancadas señalando', 'WAVEFILE: strides and pointing', 'zancada'],
  ['wave8', 'WAVEFILE: el más movido', 'WAVEFILE: the liveliest', 'movida lively'],
  ['wave9', 'WAVEFILE: tranquilo, brazos en alto', 'WAVEFILE: calm, arms high', 'tranquila'],
  ['baile1', 'WAVEFILE: brazos al aire', 'WAVEFILE: arms in the air'],
  ['baile2', 'WAVEFILE: manos a la cara', 'WAVEFILE: hands to the face'],
  ['baile3', 'WAVEFILE: manos juntas y brazos abiertos', 'WAVEFILE: hands together, arms wide'],
  ['baile4', 'WAVEFILE: el corto, de lado a lado', 'WAVEFILE: the short one, side to side', 'corta'],
]
export const BAILES = SON.map(([b]) => b)
export function nombreDe(baile: string) {
  const s = SON.find(([b]) => b === baile)
  return s && t(s[1], s[2])
}
export const lista = () => `${t(`Me sé ${SON.length} bailes de cuerpo entero. Pídeme uno por su nombre o por su número: /miku baila macarena, /miku baila 5.`, `I know ${SON.length} full-body dances. Ask for one by its name or by its number: /miku dance macarena, /miku dance 5.`)}\n${BAILES.map((b, i) => `${String(i + 1).padStart(4)}  ${nombreDe(b)}`).join('\n')}`
export const esBaile = (e: string) => BAILES.includes(e.replace(/[ES]$/, '') as Escena) // tambien al entrar en el y al salir

// Cuantos segundos baila cada vez, mas o menos, que acaba siempre la vuelta. El que se repite a cada momento cansa antes.
export const DE_PASO = 8, SIN_PRISA = 13
export const rato = (b: Escena, segundos: number) => (DURA[b] < 2.5 * FPS ? Math.min(DE_PASO, segundos) : segundos)

// Lo que se le pide, en palabras: sin acentos, sin signos y sin las que no dicen cual.
const palabras = (texto: string) => llano(texto).split(/[^a-z0-9]+/).filter(Boolean)
const SOBRAN = new Set('baila bailar baile bailes bailate bailame baileis danza danzar miku el la lo los las un una uno y e en a al de del otro otra vez mas algo por para favor porfa con ya que numero cancion conmigo ahora venga anda quieres puedes me te tu nos sabes'.split(' ')
  .concat('dance dances dancing the an one another again please some can could you do your to of and in with song number go come on now know that this'.split(' ')))
const DICEN = SON.map(([, es, en, tambien = '']) => palabras(`${es} ${en} ${tambien}`))
// Cuanto casan dos palabras: si no son la misma, algo menos, que «hand in hand» no es lo de «hands to the face».
const casa = (pide: string, suya: string, entero: boolean) => (suya === pide ? 1 : (!entero && pide.length > 2 && suya.startsWith(pide)) || (suya.length > 3 && pide === `${suya}s`) ? 0.9 : 0)

// Que baile es: ese; la lista de los que hay; uno que no se sabe; o nada, y entonces el que le apetezca. Entre los que casen igual de bien, el que se diga (wavefile 3) o cualquiera.
// `entero`: que casen todas las palabras, y del todo, para cuando no han dicho que baile.
export function cualBaila(texto: string, entero = false): Escena | 'lista' | 'ninguno' | undefined {
  const todas = palabras(texto)
  if (!entero && todas.some(p => /^(bailes|cuales|lista|dances|which|list)$/.test(p))) return 'lista'
  const pide = todas.filter(p => !SOBRAN.has(p)), numero = Number(pide.at(-1))
  if (!pide.length) return entero ? 'ninguno' : undefined
  if (pide.length === 1 && SON[numero - 1]) return SON[numero - 1]![0]
  const casan = DICEN.map(suyas => pide.reduce((suma, p) => suma + Math.max(...suyas.map(s => casa(p, s, entero))), 0)), mas = Math.max(...casan)
  if (!mas || (entero && Math.ceil(mas) < pide.length)) return 'ninguno'
  const valen = SON.filter((_, i) => casan[i] === mas)
  return (valen[numero - 1] ?? valen[Math.floor(azar(0, valen.length))]!)[0]
}
