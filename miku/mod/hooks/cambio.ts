// Cambiar de una Miku a la otra. Las dos usan los mismos signos con fuentes distintas, asi que solo puede haber una puesta: la que dicen a la vez
// la letra de Windows Terminal («face») y el fichero fuente-activa, que es el que miran todas las sesiones. Para que nadie vea signos con la
// fuente de la otra, primero se avisa a todas de que dejen de dibujarla, despues se cambia la letra y al final se dice cual queda.
import type { EngineInterface } from 'claude-code'
import { t } from './idioma'

export type Cual = 'clasica' | 'diva'
export const esta: { puesta: Cual | '' } = { puesta: '' } // de cual es la fuente que hay ahora; vacio, de ninguna
export const CADA = 1500 // ms: cada cuanto mira cada sesion cual esta puesta
const CALLAN = CADA + 1000 // en lo que todas la quitan
const CARGA = 1000 // lo que tarda el terminal en poner otra letra; medido, menos de 0,4 s
const ABANDONADO = 12_000 // un cambio que lleva tanto a medias es que se cerro la sesion que lo hacia: lo acaba otra

// Lo escribe instalar.ps1: los ajustes de cada terminal, el idioma de Windows y, de cada una, lo que va en fuente-activa («4 Miku...») y sus ficheros.
export type Modelos = { ajustes: string[]; idioma?: string } & Partial<Record<Cual, { activa: string; fuentes: string[] }>>
export function fichero($: EngineInterface) {
  return `${$.plugin.root}/fuente-activa`
}
export async function modelos($: EngineInterface) {
  return JSON.parse(String(await $.fs.read(`${$.plugin.root}/modelos.json`)).replace(/^\ufeff/, '')) as Modelos
}

export const linea = (texto: string) => texto.split('\n')[0]!.trim()
export const aMedias = (texto: string) => {
  const es = linea(texto).match(/^cambia (clasica|diva) (\d+)$/)
  return es ? { cual: es[1] as Cual, desde: Number(es[2]) } : undefined
}
export async function abandonado($: EngineInterface, desde: number) {
  return Math.abs((await $.clock.now()) - desde) > ABANDONADO
}

const familias = (activa: string) => activa.replace(/^\d+\s+/, '')
const enLista = (activa: string) => new RegExp(familias(activa).split(/,\s*/).map(x => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join(',\\s*'), 'g')

// Lo que impide el cambio, si es algo.
export async function impide($: EngineInterface, cual: Cual): Promise<string | undefined> {
  const instala = t(`Se instala con instalar.ps1 -Modelo ${cual}, que está al lado de la carpeta ${$.plugin.root}`, `Install it with instalar.ps1 -Modelo ${cual}, next to the folder ${$.plugin.root}`)
  const m = await modelos($).catch(() => undefined), suyo = m?.[cual]
  if (!m || !suyo) return `${t('Esa no está instalada.', 'That one is not installed.')} ${instala}`
  const estan = await Promise.all(suyo.fuentes.map(f => $.fs.exists(f).catch(() => false)))
  if (!suyo.fuentes.length || estan.includes(false)) return `${t('Falta su fuente.', 'Its font is missing.')} ${instala}`
  const textos = await Promise.all(m.ajustes.map(f => $.fs.read(f).then(String, () => '')))
  const listas = (['clasica', 'diva'] as const).flatMap(x => (m[x] ? [enLista(m[x].activa)] : []))
  return textos.some(suyos => listas.some(r => suyos.search(r) >= 0)) ? undefined : `${t('No encuentro mi fuente en los ajustes de Windows Terminal.', "I can't find my font in the Windows Terminal settings.")} ${instala}`
}

// Pone la fuente de esa en unos ajustes. Si alguien los cambia a la vez, lo intenta otra vez.
async function ponLetra($: EngineInterface, ajustes: string, m: Modelos, cual: Cual) {
  for (let k = 0; k < 4; k++) {
    const { version } = await $.fs.stat(ajustes), hay = String(await $.fs.read(ajustes))
    if (!hay.trimEnd().endsWith('}')) await $.clock.sleep(200) // a medio escribir
    else {
      const otra = m[cual === 'diva' ? 'clasica' : 'diva'], nuevo = otra ? hay.replace(enLista(otra.activa), familias(m[cual]!.activa)) : hay
      if (nuevo === hay) return hay.search(enLista(m[cual]!.activa)) >= 0
      await $.fs.write(`${ajustes}.antes-de-cambiar`, hay)
      if (version !== undefined && (await $.fs.write(ajustes, nuevo, { ifVersion: version })).isSet) return true
    }
  }
  return false
}

// La letra y, cuando ya esta, el aviso a todas.
export async function acaba($: EngineInterface, cual: Cual) {
  const m = await modelos($), estan = await Promise.all(m.ajustes.map(f => ponLetra($, f, m, cual).catch(() => false)))
  if (!estan.includes(true)) throw new Error(t('no he podido cambiar la letra de Windows Terminal', 'could not change the Windows Terminal font'))
  await $.clock.sleep(CARGA)
  await $.fs.write(fichero($), `${m[cual]!.activa}\n`)
}

// Que todas la quiten. Devuelve lo que decia, por si hay que dejarlo como estaba.
export async function avisa($: EngineInterface, cual: Cual) {
  const antes = String(await $.fs.read(fichero($)).catch(() => ''))
  await $.fs.write(fichero($), `cambia ${cual} ${await $.clock.now()}\n`)
  return antes
}

export async function cambia($: EngineInterface, cual: Cual, antes: string) {
  try {
    await $.clock.sleep(CALLAN)
    await acaba($, cual)
  } catch (e) {
    await $.fs.write(fichero($), antes)
    throw e
  }
}
