// En que idioma habla: el de Windows, que lo apunta instalar.ps1 en modelos.json, o el que se le pida con /miku english y /miku español. Entender, entiende siempre los dos.
import type { EngineInterface } from 'claude-code'

export type Idioma = 'es' | 'en'
let habla: Idioma = 'es'
export const enIngles = () => habla === 'en'
export const fijaIdioma = (i: Idioma) => (habla = i)
export const t = (es: string, en: string) => (habla === 'en' ? en : es)

// Sin acentos ni mayusculas.
export const llano = (texto: string) => texto.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim()

const de = (x: unknown): Idioma | undefined => (x === 'es' || x === 'en' ? x : undefined)
// `deWindows`: lo que ponga en modelos.json.
export async function aprende($: EngineInterface, deWindows: unknown) {
  habla = de(await $.store.get('idioma').catch(() => undefined)) ?? de(deWindows) ?? 'es'
}

// «/miku english», «/miku en español».
export function cualIdioma(args: string): Idioma | undefined {
  const es = llano(args).match(/^(?:(?:speak|talk|switch|to|in|en|a|habla|hablame|pon|ponte|cambia) )*(english|ingles|spanish|espanol|castellano)[.!]?$/)?.[1]
  return !es ? undefined : /^(english|ingles)$/.test(es) ? 'en' : 'es'
}
