// Lo que comparten las pruebas: una sesion de mentira debajo del mod.
import { expect, mock, type Engine } from 'claude-code/testing'
import type { Beneath, FsStat, On, SessionContextBreakdown, SessionInfo, SessionUsage, VcsWorkingCopy } from 'claude-code'
import type { Esquina } from './esquina'
import { FUENTES, LIENZO, type Escena, type Gesto } from './frames'
import { VISTAS } from './fuera'
import { COLUMNAS, CUADROS, LINEAS, SUYAS } from './imagenes'

export const FIN = '\u001b[0m'
export const VACIO = Array(LINEAS).fill(' '.repeat(COLUMNAS)).join('\n')

const COMUN = { plugin: 'statusline', surface: 'terminal' } as const
export const PIE = { ...COMUN, component: 'StatusLine', requestId: 'status-line' } as const
export const CABECERA = { ...COMUN, component: 'Welcome', requestId: 'welcome' } as const
export const PREGUNTA = { ...COMUN, component: 'AskUserQuestion', requestId: 'p', props: { tool: 'AskUserQuestion', questions: [] as unknown[] } } as { component: 'AskUserQuestion'; plugin: string; surface: 'terminal'; requestId: string; props: { tool: string; questions: unknown[] } }
export const ORDEN = { origin: { kind: 'composer' }, presentation: { isFullscreen: false, columns: 120 } } as const
export const props = (cambios = {}) => ({ text: null, isWorking: false, isManaged: false, maxRows: 5, columns: 120, ...cambios })
export const cabecera = (model: string, isLive = true) => ({ version: '2.1.358', model, plan: '', cwd: '~', agent: null, isLive })

// De que gesto y que numero es la imagen que se ve al principio de esas lineas.
const DE_CUADRO = new Map(Object.entries(CUADROS).flatMap(([g, [, imagenes]]) => [...imagenes.entries()].reverse().map(([i, t]) => [t, [g as Gesto, i]] as [string, [Gesto, number]])))
export const suya = (visto: string | null | undefined) => (visto ?? '').split('\n').map(l => [...l.replace(/\u001b\[[\d;]*m/g, '')].slice(0, COLUMNAS).join('')).join('\n')
export const cual = (visto: string | null | undefined): [Gesto, number] => {
  const es = DE_CUADRO.get(suya(visto))
  if (!es) throw new Error('no es ninguna imagen')
  return es
}

// Una sesion de mentira debajo del mod; en `visto` queda cada status line que llega al motor.
export const sesion = (on: On, entorno: Record<string, string> = {}) => {
  const raiz = 'C:\\Users\\Ana\\Obra\\web'
  const s = {
    visto: [] as (string | null)[],
    lecturas: 0,
    desgloses: 0,
    tope: 1_000_000,
    activa: `${LINEAS} ${FUENTES[LINEAS]}\nsobra`,
    transcripcion: '',
    modelo: 'claude-opus-5-6[1m]',
    modo: 'auto',
    ajustes: { effortLevel: 'medium' } as Record<string, unknown>,
    copia: { vcs: 'git', root: raiz, mainRoot: raiz, revision: 'abcdef1234', branch: 'main', defaultBranch: 'main', remote: null } as VcsWorkingCopy | null,
    uso: {
      startedAt: 0,
      context: { window: 1_000_000, tokens: 850_000, percent: 85 },
      rateLimits: [{ kind: 'five_hour', percentUsed: 3 }, { kind: 'seven_day', percentUsed: 57 }],
      cost: { usd: 1.5 },
    } as SessionUsage,
    guardado: new Map<string, unknown>(),
    ordenes: [] as string[], // las que se han apuntado
    borrador: { text: '', cursor: 0 },
  }
  const reloj = mock.clock(on)
  mock.env(on, { USERNAME: 'ana', COMPUTERNAME: 'PC-1', USERPROFILE: 'C:\\Users\\ana', ...entorno })
  on('session.cwd', () => {
    s.lecturas += 1
    return { value: raiz }
  })
  on('session.model', () => ({ value: s.modelo }))
  on('session.usage', (_, e) => {
    if (!e.breakdown) return { value: s.uso }
    s.desgloses += 1
    return { value: { ...s.uso, context: { ...s.uso.context, breakdown: { rawMaxTokens: s.tope } as SessionContextBreakdown } } }
  })
  on('vcs.detect', () => s.copia)
  on('fs.read', (_, e) => ({ value: e.path.endsWith('fuente-activa') ? s.activa : s.transcripcion.slice(e.offset, e.offset! + e.length!) }))
  on('fs.stat', () => {
    if (!s.transcripcion) throw new Error('no existe')
    return { value: { size: s.transcripcion.length } as FsStat }
  })
  on('session.info', () => ({ value: { transcriptPath: 'C:\\t.jsonl' } as SessionInfo }))
  on('settings.read', () => ({ value: s.ajustes }))
  on('store.get', (_, e) => ({ value: s.guardado.get(e.key) }) as never)
  on('store.set', (_, e) => (s.guardado.set(e.key, e.value), { value: undefined }) as never)
  on('prompt.read', () => ({ value: s.borrador }) as never)
  on('command.register', (_, e) => (s.ordenes.push(JSON.stringify(e)), { value: undefined }) as never)
  on('state.get', { plugin: 'engine', key: 'mode' }, () => ({ value: { value: s.modo, version: 1 } }))
  on('turn.start', (_, e) => ({ turnId: e.turnId }))
  on('turn.complete', (_, e) => ({ text: e.answer }))
  on('session.state', (_, e) => ({ status: e.status }))
  on('session.stop', (_, e) => ({ isTurnRunning: e.isTurnRunning }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('session.end', () => ({ sessionId: 'x' }) as never)
  on('ui.render', { component: 'StatusLine' }, ($, e) => {
    const { Text } = $.ui.resolve(e)
    s.visto.push(e.props.text)
    return <Text>x</Text>
  })
  for (const component of ['Welcome', 'Spinner', 'Underlay', 'BesidePrompt', 'TurnDuration', 'PromptHint', 'Placed'])
    on('ui.render', { component } as { component: 'Welcome' }, ($, e) => {
      const { Text } = $.ui.resolve(e)
      return <Text>nada</Text>
    })
  return { ...s, s, reloj }
}

// La esquina de una ventana: lo que no alcanza el sensor, la etiqueta del esfuerzo, las dos rayas del prompt y lo que se le anada.
export const RAYA = 20 - 1 - LINEAS - LIENZO.prompt
export const raya = (y: number): Beneath => ({ x: 0, y, columns: 40, rows: 1, kind: 'conversation' })
export const ESQUINA: Beneath[] = [{ x: 0, y: 0, columns: 40, rows: RAYA - 8, kind: 'interface' }, { x: 22, y: RAYA - 1, columns: 18, rows: 1, kind: 'interface' }, raya(RAYA), raya(RAYA + 2)]
export const DOS_LINEAS: Beneath[] = [ESQUINA[0]!, raya(RAYA - 1), raya(RAYA + 2)] // el prompt tiene dos
export const esquina = (hay = ESQUINA, cambios = {}): Esquina => ({ columnas: 40, filas: 20, alcance: 8, foco: true, quieta: false, hay: hay.map(b => [b.x, b.y, b.columns, b.rows]), ...cambios })

// Cada imagen de fuera del cajon, trocito a trocito, y en cuales esta cada uno.
type Letra = readonly [letra: string, x: number, y: number]
const sueltas = (texto: string, x = 0, y = 0): Letra[] => texto.split('\n').flatMap((l, f) => [...l].map((c, k) => [c, x + k, y + f] as const).filter(([c]) => c.codePointAt(0)! >= 0xf0000))
const IMAGENES = Object.entries(VISTAS).flatMap(([escena, [, imagenes]]) =>
  imagenes.map(([f, , texto]) => ({ escena: escena as Escena, letras: sueltas(texto).filter(([, , y]) => escena in SUYAS || f + y < LIENZO.arriba) })))
const DE = new Map<string, Set<(typeof IMAGENES)[number]>>()
for (const imagen of IMAGENES) for (const [c] of imagen.letras) DE.set(c, (DE.get(c) ?? new Set()).add(imagen))

type Nodo = { type?: string; props?: Record<string, unknown>; children?: unknown }
const de = (n: Nodo) => ({ ...n, ...n.props }) as Record<string, unknown> & Nodo
function letras(arbol: unknown, x = 0, y = 0): Letra[] {
  if (typeof arbol === 'string') return sueltas(arbol, x, y)
  if (Array.isArray(arbol)) return arbol.flatMap(a => letras(a, x, y))
  if (!arbol || typeof arbol !== 'object') return []
  const n = de(arbol as Nodo)
  return letras(n.children, x + Number(n.left ?? 0), y + Number(n.top ?? 0))
}
const texto = (arbol: unknown): string =>
  typeof arbol === 'string' ? arbol : Array.isArray(arbol) ? arbol.map(texto).join('') : arbol && typeof arbol === 'object' ? texto(de(arbol as Nodo).children) : ''
// Las piezas que ha puesto el mod en un sitio: cada Client, con la caja en la que va.
type Pieza = { key: string; left: number; top?: number; bottom?: number; width: number; height: number }
function piezas(arbol: unknown, caja: Record<string, unknown> = {}): Pieza[] {
  if (Array.isArray(arbol)) return arbol.flatMap(a => piezas(a, caja))
  if (!arbol || typeof arbol !== 'object') return []
  const n = de(arbol as Nodo)
  if (n.type === 'Client') return [{ ...caja, key: String(n.key), width: Number(n.width), height: Number(n.height) } as Pieza]
  return piezas(n.children, n.position === 'absolute' ? n : {})
}

export const VENTANA = { columns: 200, rows: 50, isFullscreen: true }
export const TIC = 40 // ms: cada cuanto da la hora una pieza
type Sitio = {
  drawn: (en?: { in: string }) => Promise<unknown>
  find: (que: { type?: string; key?: string }) => Promise<unknown>
  advance: (ms: number) => Promise<void>
  unmount: () => Promise<void>
}

// La ventana entera a pantalla completa: la status line, la capa de detras, el hueco junto al prompt, la linea de ayuda (`pie`) y
// la ultima fila de la conversacion (`final`), con las piezas que ponga el mod en cada sitio.
export const monta = async ($: Engine, on: On, cabenFilas = true) => {
  const todo = sesion(on), { s, reloj } = todo
  const puestas: string[] = []
  on('ui.place', (_, e) => {
    puestas.push(e.id)
    return { value: cabenFilas ? { isPlaced: true } : { isPlaced: false, reason: 'no' } } as never
  })
  const capa = (columns: number, isScrolledBack: boolean) =>
    $.ui.mount({ ...COMUN, component: 'Underlay', requestId: 'site:underlay', props: { columns, rows: VENTANA.rows, isWorking: false, view: { isScrolledBack } } })
  const linea = (cambios = {}, isFullscreen = true) => $.ui.mount({ ...PIE, props: props(cambios), viewport: { ...VENTANA, isFullscreen } })
  const ayuda = (isDraft = false) => $.ui.mount({ ...COMUN, component: 'PromptHint', requestId: 'site:hint', props: { isDraft, isWorking: false, hint: '? for shortcuts' } })
  const fila = (id: string) => $.ui.mount({ ...COMUN, component: 'Placed', requestId: id, props: { id, plugin: 'statusline' } })
  let barra = await linea()
  let fondo = await capa(VENTANA.columns, false)
  const lado = await $.ui.mount({ ...COMUN, component: 'BesidePrompt', requestId: 'site:beside', props: { maxColumns: 9, floatRows: 8, floatColumns: 40, isWorking: false, view: {} } })
  let pie: Awaited<ReturnType<typeof ayuda>> | undefined = await ayuda()
  let final: Sitio | undefined, cuadro: Awaited<ReturnType<typeof fila>> | undefined
  await reloj.advance(50)

  const sitios = () => [pie, final, cuadro, lado].filter(x => x !== undefined) as Sitio[]
  const pasa = async (ms: number) => {
    for (let k = 0; k < ms; k += 50) {
      for (const x of sitios()) await x.advance(TIC)
      await reloj.advance(50)
    }
  }
  const pon = async (que?: Sitio) => {
    await final?.unmount()
    final = que
  }
  const sensor = async () => (await lado.find({ type: 'Client' })) !== undefined
  const escena = async (): Promise<Escena | undefined> => {
    const todas: Letra[] = []
    for (const sitio of [pie, final] as (Sitio | undefined)[])
      for (const p of sitio ? piezas(await sitio.drawn()) : []) {
        if (!['delante', 'raya', 'pie'].includes(p.key)) continue
        // La linea de ayuda es la ultima fila y empieza en la columna 2; lo que sube mas de lo que cabe, empieza arriba del todo.
        const x = p.left + (sitio === pie ? 2 : 0), y = p.bottom === undefined ? 0 : VENTANA.rows - p.bottom - p.height
        const suyas = letras(await sitio!.drawn({ in: p.key }), x, y)
        expect(suyas.every(([, c, f]) => c >= x && c < x + p.width && f >= y && f < y + p.height)).toBe(true)
        todas.push(...suyas)
      }
    if (!todas.length) return undefined
    // Entre todas las piezas se la ve entera, menos lo que se sale de la ventana.
    const [c, x, y] = todas[0]!, seVen = todas.map(String).sort().join()
    const es = [...DE.get(c)!].find(imagen =>
      imagen.letras.some(([d, a, b]) => {
        const enSuSitio = d === c ? imagen.letras.map(([f, p, q]) => [f, p + x - a, q + y - b] as const).filter(([, p, q]) => p >= 0 && p < VENTANA.columns && q >= 0 && q < VENTANA.rows) : []
        return enSuSitio.length === todas.length && enSuSitio.map(String).sort().join() === seVen
      }))
    expect(es).toBeDefined()
    return es!.escena
  }
  return {
    ...todo,
    puestas,
    pasa,
    sensor,
    escena,
    raton: (type: 'move' | 'down' | 'up' | 'enter' | 'leave', x: number, y: number, en = 'caja') => pie!.pointer({ type, x, y, in: en }),
    foco: async (si: boolean) => pie!.setWindowFocused(si),
    trabaja: async (isWorking: boolean) => {
      await barra.unmount()
      barra = await linea({ isWorking })
    },
    enPequeno: async () => {
      await barra.unmount()
      barra = await linea({}, false)
    },
    escribe: async (text: string) => {
      s.borrador = { text, cursor: text.length }
      await pie!.redraw({ isDraft: text !== '', isWorking: false, hint: '' } as never)
    },
    pide: (args: string) => $.command.run({ ...ORDEN, command: 'miku', args }),
    // Sale una fila al final de la conversacion: la que cierra un turno u otra.
    sale: async (uuid: string, cierra: boolean) => {
      const message = cierra ? { type: 'system', name: 'turn_duration', content: [] } : { type: 'user', content: [{ type: 'text', text: 'algo' }] }
      await $.session.append({ message, door: cierra ? 'notice' : 'note', origin: { kind: 'engine' }, uuid } as never)
      await pon(cierra ? await $.ui.mount({ ...COMUN, component: 'TurnDuration', requestId: uuid, props: { word: 'Baked', durationMs: 1000 } }) : undefined)
    },
    ponFila: async (id: string) => pon(await fila(id)), // la fila en blanco que ha pedido el mod
    quita: async (que: 'final' | 'pie') => {
      if (que === 'final') return pon()
      await pie?.unmount()
      pie = undefined
    },
    vuelvePie: async () => {
      pie = await ayuda()
    },
    // El cuadro de un permiso: tapa la status line y la linea de ayuda.
    abre: async (id: string) => {
      await pie?.unmount()
      pie = undefined
      cuadro = await fila(id)
    },
    cierra: async () => {
      await cuadro?.unmount()
      cuadro = undefined
      pie = await ayuda()
    },
    enCuadro: async () => (cuadro && (await cuadro.find({ key: 'cuadro' })) ? texto(await cuadro.drawn({ in: 'cuadro' })) : undefined),
    fila: async () => JSON.stringify((await final?.drawn()) ?? null),
    capa: async (columnas: number, sube: boolean) => {
      await fondo.unmount()
      fondo = await capa(columnas, sube)
    },
    mide: async (hay: Beneath[] = ESQUINA) => {
      await lado.resize({ columns: 40, rows: 20 })
      await lado.setBeneath(hay)
    },
    // Deja pasar segundos hasta que pone el sensor; cuantos ha tardado, o undefined.
    espera: async (tope: number) => {
      for (let k = 0; k < tope * 20; k++) {
        if (await sensor()) return k / 20
        await pasa(50)
      }
      return undefined
    },
    // Las piezas para salir, todas quitadas.
    vacia: async () => {
      for (const x of [pie, final] as (Sitio | undefined)[]) if (x && piezas(await x.drawn()).some(p => p.key !== 'caja')) return false
      return true
    },
    hay: async (key: string) => (await pie!.find({ key })) !== undefined,
    cajon: async () => texto(await pie!.drawn({ in: 'caja' })),
    recta: async () => {
      for (const x of [barra, fondo, ...sitios()]) await x.unmount()
    },
  }
}
export type Ventana = Awaited<ReturnType<typeof monta>>

// La manda de paseo y la deja a medio camino.
export const fueraYa = async (m: Ventana) => {
  await m.pasa(500)
  await m.pide('pasea')
  expect(await m.espera(3)).toBeDefined()
  await m.mide()
  await m.pasa(4000)
  expect(await m.cajon()).toBe(VACIO)
}
