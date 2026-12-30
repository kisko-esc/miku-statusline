// Las dos en el mismo mod: la clasica (register.tsx) y la diva (diva/register.tsx). Cada una es una status line entera; las dos se enteran de lo que
// pasa, pero solo dibuja la que esta puesta, que es la que dice fuente-activa. La clasica no sabe que hay otra: cuando no le toca, aqui se le
// cuenta que no hay sitio (una ventana minuscula) o que no es cosa suya, y detras de ella se deja todo como venia.
import type { EngineInterface, Register, Timer } from 'claude-code'
import { abandonado, acaba, aMedias, avisa, CADA, cambia, esta, fichero, impide, linea, modelos, type Cual } from './cambio'
import * as suyo from './diva/frames'
import { ordena, register as diva } from './diva/register'
import { FUENTES } from './frames'
import type { Dice } from './hechos'
import { aprende, cualIdioma, fijaIdioma, llano, t } from './idioma'
import { LINEAS } from './imagenes'
import { descripcion, entiende } from './orden'
import { register as clasica } from './register'

const FUENTE: Record<Cual, string> = { clasica: `${LINEAS} ${FUENTES[LINEAS]}`, diva: `${suyo.LINEAS} ${suyo.FUENTES}` }
const nombre = (cual: Cual) => (cual === 'diva' ? t('la diva', 'the diva') : t('la clásica', 'the classic one'))
const MODELO = { plugin: 'statusline', key: 'modelo' } as const
const CAJA = { plugin: 'statusline', key: 'caja' } as const
const PIEZAS = { plugin: 'statusline', key: 'piezas' } as const

let visto: string | undefined // lo que decia fuente-activa la ultima vez
let reloj: Timer | undefined, mirando = false, veces = 0
let dormida = true // la clasica no se esta dibujando
let quieta: boolean | undefined // lo ultimo que se le ha pedido en esta sesion, a cualquiera de las dos

const oye = async ($: EngineInterface) => aprende($, (await modelos($).catch(() => undefined))?.idioma)

// Mira cual esta puesta.
async function lee($: EngineInterface) {
  if (visto === undefined) await oye($) // la primera vez, antes de que ninguna salude
  visto = String(await $.fs.read(fichero($)).catch(() => ''))
  esta.puesta = (['clasica', 'diva'] as const).find(x => FUENTE[x] === linea(visto!)) ?? ''
}

// Cada poco, por si la han cambiado desde aqui o desde otra sesion. Lo que hubiera dibujado de la de antes se quita en el momento.
async function vigila($: EngineInterface) {
  if (mirando) return
  mirando = true
  try {
    const antes = esta.puesta
    await lee($)
    if (esta.puesta !== antes) {
      if (antes === 'clasica') await Promise.all([$.state.set(CAJA, false), $.state.set(PIEZAS, '')])
      await $.state.set(MODELO, ++veces)
    }
    const medias = aMedias(visto!)
    if (medias && (await abandonado($, medias.desde))) await acaba($, medias.cual)
  } catch {
    // La proxima vez sera.
  } finally {
    mirando = false
  }
}

// «/miku diva», «/miku clásica», «/miku classic»; con «música clásica» lo que quiere es oir musica.
export function cualPide(args: string): Cual | undefined {
  const es = llano(args).match(/^(?:(?:pon|ponme|ponte|cambia|a|la|use|put|show|switch|to|the) )*(diva|clasica|classic)[.!]?$/)?.[1]
  return !es ? undefined : es === 'diva' ? 'diva' : 'clasica'
}

const di = (text: string) => ({ text, isTextDisplayOnly: true as const })

// La orden, con su descripcion en el idioma en que habla. Si ya estaba, la cambia.
const apunta = ($: EngineInterface) =>
  $.command
    .register({ name: 'miku', description: `${descripcion()}; ${t('«diva» o «clásica» para cambiar de una a otra', '“diva” or “classic” to switch between them')}`, argumentHint: t('[baila | pasea | diva…]', '[dance | walk | diva…]'), immediate: true })
    .catch(() => undefined)

export const register: Register = (on, opciones) => {
  on('ui.render', { component: 'StatusLine' }, async ($, e, next) => {
    if (e.props.isManaged) return next(e)
    await $.state.get(MODELO)
    if (!esta.puesta) await lee($) // aun no hay nada dibujado que quitar
    reloj ??= $.clock.every(CADA, () => void vigila($))
    if (esta.puesta === 'clasica') {
      dormida = false
      return next(e)
    }
    if (esta.puesta === 'diva' && dormida) return next({ ...e, props: { ...e.props, isManaged: 'no' } } as never)
    dormida = true
    return next({ ...e, viewport: { columns: 1, rows: 1, isFullscreen: false, era: e.viewport } } as never)
  })
  // Los cuadros que esperan a la persona salen tambien cuando no hay status line.
  on('ui.render', { component: 'AskUserQuestion' }, async ($, e, next) => {
    await $.state.get(MODELO)
    return next(esta.puesta !== 'clasica' && e.surface === 'terminal' ? ({ ...e, surface: 'no' } as never) : e)
  })
  on('ui.render', { component: 'Placed' }, async ($, e, next) => {
    await $.state.get(MODELO)
    return next(esta.puesta !== 'clasica' && e.surface === 'terminal' ? ({ ...e, surface: 'no' } as never) : e)
  })
  // Si a la otra le han dicho que se quede quieta, la clasica no lo sabe: cuando pide las piezas para salir, es como si no las hubiera pedido.
  on('ui.message', { element: /^(?!diva-)/ }, ($, e, next) => {
    const d = e.data as Partial<Dice> | null
    return next(quieta && d?.piezas ? { ...e, data: { ...d, piezas: '' } } : e)
  })
  on('session.start', { cwd: /./ }, async ($, e, next) => {
    await oye($)
    const r = await next(e)
    await apunta($)
    return r
  })
  on('command.run', { command: 'miku' }, async ($, e, next) => {
    const idioma = cualIdioma(e.args)
    if (idioma) {
      fijaIdioma(idioma)
      await $.store.set('idioma', idioma)
      await apunta($)
      return di(t('Vale, en español.', "Okay, I'll speak English."))
    }
    const cual = cualPide(e.args)
    if (!cual) {
      const { que } = entiende(e.args), r = esta.puesta === 'diva' ? await ordena($, e.args) : await next(e)
      if (que === 'quieta' || que === 'libre') quieta = que === 'quieta'
      return que === 'ayuda' || que === 'nada' ? di(`${r.text}\n${t('Hay dos: con /miku diva y /miku clásica se cambia de una a otra, en todas las sesiones a la vez. También hablo inglés: /miku english', 'There are two of me: /miku diva and /miku classic switch between them, in every session at once. I speak Spanish too: /miku español')}`) : r
    }
    await vigila($)
    const medias = aMedias(visto ?? '')
    if (medias) return di(t(`Ya estoy cambiando a ${nombre(medias.cual)}.`, `Already switching to ${nombre(medias.cual)}.`))
    if (esta.puesta === cual) return di(t(`Ya está puesta ${nombre(cual)}.`, `Already on: ${nombre(cual)}.`))
    const no = await impide($, cual)
    if (no) return di(no)
    cambia($, cual, await avisa($, cual)).catch(x => $.ui.toast(`${t('No he podido cambiar', 'Could not switch')}: ${x instanceof Error ? x.message : x}`))
    return di(t(`Cambio a ${nombre(cual)}, en todas las sesiones: en unos segundos está. Si salieran rombos en su lugar, cierra del todo Windows Terminal y vuelve a abrirlo.`,
      `Switching to ${nombre(cual)}, in every session: just a few seconds. If you see diamonds instead of her, close Windows Terminal completely and open it again.`))
  })

  clasica(on, opciones)

  on('ui.render', { component: 'StatusLine' }, ($, e, next) => {
    if ((e.props.isManaged as unknown) === 'no') return next({ ...e, props: { ...e.props, isManaged: false } })
    if (!e.viewport || !('era' in e.viewport)) return next(e)
    const { viewport, ...resto } = e
    return next({ ...resto, ...(viewport.era ? { viewport: viewport.era } : {}) } as never)
  })
  on('ui.render', { component: 'AskUserQuestion' }, ($, e, next) => next((e.surface as string) === 'no' ? ({ ...e, surface: 'terminal' } as never) : e))
  on('ui.render', { component: 'Placed' }, ($, e, next) => next((e.surface as string) === 'no' ? ({ ...e, surface: 'terminal' } as never) : e))

  diva(on, opciones)
}
