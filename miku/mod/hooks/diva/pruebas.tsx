// El banco de pruebas de la segunda: la misma sesion de mentira de la clasica (../pruebas.tsx), con su fuente puesta, sus imagenes y su reloj.
import { expect, type Engine } from 'claude-code/testing'
import type { Beneath, On } from 'claude-code'
import { ORDEN, PIE, VENTANA, props, sesion } from '../pruebas'
import { CUADROS } from './cuadros'
import { COLUMNAS, FUENTES, LIENZO, LINEAS, type EnLinea, type Escena, type Gesto, type Vista } from './frames'
import { hora } from './hora'
import { LINEA } from './lineas'
import { VISTAS } from './vistas'

export const VACIO = Array(LINEAS).fill(' '.repeat(COLUMNAS)).join('\n')
export const ACTIVA = `${LINEAS} ${FUENTES}`
const COMUN = { plugin: 'statusline', surface: 'terminal' } as const

// La hora que ven las piezas: la que pasa en la prueba, y no la de verdad, que depende de lo cargado que este el equipo.
let ahora = 1000
hora.es = () => ahora

const DE_CUADRO = new Map(Object.entries(CUADROS).flatMap(([g, [, imagenes]]) => [...imagenes.entries()].reverse().map(([i, t]) => [t, [g as Gesto, i]] as [string, [Gesto, number]])))
export const suya = (visto: string | null | undefined) => (visto ?? '').split('\n').map(l => [...l.replace(/\u001b\[[\d;]*m/g, '')].slice(0, COLUMNAS).join('')).join('\n')
export const cual = (visto: string | null | undefined): [Gesto, number] => {
  const es = DE_CUADRO.get(suya(visto))
  if (!es) throw new Error(`no es ninguna imagen: ${JSON.stringify(visto)}`)
  return es
}

// La esquina de una ventana, que es lo que mira el sensor.
export const RAYA = 20 - 1 - LINEAS - LIENZO.prompt
const raya = (y: number): Beneath => ({ x: 0, y, columns: 40, rows: 1, kind: 'conversation' })
export const ESQUINA: Beneath[] = [{ x: 0, y: 0, columns: 40, rows: RAYA - 8, kind: 'interface' }, { x: 22, y: RAYA - 1, columns: 18, rows: 1, kind: 'interface' }, raya(RAYA), raya(RAYA + 2)]
export const DOS_LINEAS: Beneath[] = [ESQUINA[0]!, raya(RAYA - 1), raya(RAYA + 2)]
export const LINEAS_ESCRITAS = (n: number): Beneath[] => [raya(RAYA + 1 - n), { x: 0, y: RAYA + 2 - n, columns: 39, rows: n, kind: 'interface' }, raya(RAYA + 2)]

type Letra = readonly [letra: string, x: number, y: number]
const sueltas = (texto: string, x = 0, y = 0): Letra[] => texto.split('\n').flatMap((l, f) => [...l].map((c, k) => [c, x + k, y + f] as const).filter(([c]) => LETRAS.test(c)))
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
type Pieza = { key: string; left: number; top?: number; bottom?: number; width: number; height: number }
function piezas(arbol: unknown, caja: Record<string, unknown> = {}): Pieza[] {
  if (Array.isArray(arbol)) return arbol.flatMap(a => piezas(a, caja))
  if (!arbol || typeof arbol !== 'object') return []
  const n = de(arbol as Nodo)
  if (n.type === 'Client') return [{ ...caja, key: String(n.key), width: Number(n.width), height: Number(n.height) } as Pieza]
  return piezas(n.children, n.position === 'absolute' ? n : {})
}

// Lo que se ve fuera, leido: de que escena y de que imagen es. `x`: la columna de la ventana en la que esta el centro.
export type Fuera = { escena: Escena | `de pie: ${EnLinea}`; k: number; x: number; y: number }
type Imagen = { escena: Fuera['escena']; k: number; suyas: Letra[]; en?: Map<string, string> }
type Indice = Map<string, [Imagen, Letra][]>
function indice(vistas: [Fuera['escena'], Vista[]][]): Indice {
  const por: Indice = new Map()
  for (const [escena, imagenes] of vistas)
    imagenes.forEach(([f, c, t], k) => {
      const im: Imagen = { escena, k, suyas: sueltas(t, c, f) }
      for (const l of im.suyas) {
        const van = por.get(l[0])
        if (van) van.push([im, l])
        else por.set(l[0], [[im, l]])
      }
    })
  return por
}
// Los gestos de pie son muchos mas: se miran la primera vez que hacen falta.
let escenas: Indice | undefined, dePie: Indice | undefined
const LETRAS = /[\u{40000}-\u{dffff}\u{f0000}-\u{10ffff}]/u
// La imagen que tiene todo lo que se ve y en su sitio. No tiene que verse entera: la cortan el borde y el prompt, y al estar de pie se le quitan las puntas de abajo.
function leida(todas: Letra[]): Fuera[] {
  escenas ??= indice(Object.entries(VISTAS).map(([e, [, imagenes]]) => [e as Escena, imagenes]))
  const [l, x, y] = todas[0]!, vale = ([im, [, a, b]]: [Imagen, Letra]) => {
    im.en ??= new Map(im.suyas.map(([l, x, y]) => [`${x} ${y}`, l]))
    return todas.every(([c, p, q]) => im.en!.get(`${p - x + a} ${q - y + b}`) === c)
  }
  let valen = (escenas.get(l) ?? []).filter(vale)
  if (!valen.length) {
    dePie ??= indice(Object.entries(LINEA).map(([g, [, imagenes]]) => [`de pie: ${g as EnLinea}`, imagenes]))
    valen = (dePie.get(l) ?? []).filter(vale)
  }
  return valen.sort(([a], [b]) => a.suyas.length - b.suyas.length).map(([im, [, a, b]]) => ({ escena: im.escena, k: im.k, x: x - a + LIENZO.antes, y: y - b }))
}

export const TIC = 16 // ms: el salto de los relojes de Claude
type Raton = 'move' | 'down' | 'up' | 'enter' | 'leave'
type Sitio = {
  drawn: (en?: { in: string }) => Promise<unknown>
  find: (que: { type?: string; key?: string }) => Promise<unknown>
  advance: (ms: number) => Promise<void>
  unmount: () => Promise<void>
  pointer: (e: { type: Raton; x: number; y: number; in: string }) => Promise<unknown>
}

// La ventana entera a pantalla completa, con las piezas que ponga el mod en cada sitio.
export const monta = async ($: Engine, on: On, { cabenFilas = true, activa = ACTIVA, filas = VENTANA.rows } = {}) => {
  const todo = sesion(on), { s, reloj } = todo
  s.activa = activa
  const puestas: string[] = []
  on('ui.place', (_, e) => {
    puestas.push(e.id)
    return { value: cabenFilas ? { isPlaced: true } : { isPlaced: false, reason: 'no' } } as never
  })
  const capa = (columns: number, isScrolledBack: boolean) =>
    $.ui.mount({ ...COMUN, component: 'Underlay', requestId: 'site:underlay', props: { columns, rows: filas, isWorking: false, view: { isScrolledBack } } })
  const linea = (cambios = {}, isFullscreen = true) => $.ui.mount({ ...PIE, props: props(cambios), viewport: { ...VENTANA, rows: filas, isFullscreen } })
  const ayuda = (isDraft = false) => $.ui.mount({ ...COMUN, component: 'PromptHint', requestId: 'site:hint', props: { isDraft, isWorking: false, hint: '? for shortcuts' } })
  const fila = (id: string) => $.ui.mount({ ...COMUN, component: 'Placed', requestId: id, props: { id, plugin: 'statusline' } })
  let barra = await linea()
  let fondo = await capa(VENTANA.columns, false)
  const lado = await $.ui.mount({ ...COMUN, component: 'BesidePrompt', requestId: 'site:beside', props: { maxColumns: 9, floatRows: 8, floatColumns: 40, isWorking: false, view: {} } })
  let pie: Awaited<ReturnType<typeof ayuda>> | undefined = await ayuda()
  let final: Sitio | undefined, cuadro: Awaited<ReturnType<typeof fila>> | undefined
  let gira: Sitio | undefined, viejas: Sitio[] = [] // la fila que dice que Claude trabaja, y las de antes que aun se ven
  await reloj.advance(50)

  const sitios = () => [pie, final, cuadro, lado, gira, ...viejas].filter(x => x !== undefined) as Sitio[]
  let pasado = 0
  // Deja pasar el tiempo a saltos de 16 ms, como los relojes de verdad.
  const pasa = async (ms: number, mira?: () => Promise<unknown> | unknown) => {
    for (let k = 0; k < ms; k += TIC) {
      ahora += TIC
      for (const x of sitios()) await x.advance(TIC)
      pasado += TIC
      if (pasado >= 48) {
        await reloj.advance(pasado)
        pasado = 0
      }
      await mira?.()
    }
  }
  const pon = async (que?: Sitio) => {
    await final?.unmount()
    final = que
  }
  const sensor = async () => (await lado.find({ type: 'Client' })) !== undefined
  // Lo que se ve de ella fuera de su cajon, juntando todas las piezas; comprueba que cada una pinta solo en su trozo.
  const son = async (): Promise<Fuera[]> => {
    const todas: Letra[] = []
    for (const sitio of [pie, final, gira, ...viejas] as (Sitio | undefined)[])
      for (const p of sitio ? piezas(await sitio.drawn()) : []) {
        if (!['diva-delante', 'diva-raya', 'diva-pie'].includes(p.key)) continue
        const x = p.left + (sitio === pie ? 2 : 0), y = p.bottom === undefined ? 0 : filas - p.bottom - p.height
        const suyas = letras(await sitio!.drawn({ in: p.key }), x, y)
        expect(suyas.every(([, c, f]) => c >= x && c < x + p.width && f >= y && f < y + p.height)).toBe(true)
        todas.push(...suyas)
      }
    if (!todas.length) return []
    const es = leida(todas)
    if (!es.length) throw new Error(`fuera se ve algo que no es ninguna imagen: ${todas.length} letras desde la ${todas[0]!.slice(1).join(', ')}`)
    return es
  }
  const fuera = async () => (await son())[0]
  return {
    ...todo,
    puestas,
    raya: filas - 1 - LINEAS - LIENZO.prompt, // en que fila de la ventana esta la raya de encima del prompt, con una sola linea escrita
    cajonEn: filas - 1 - LINEAS, // y en cual empieza su cajon
    pasa,
    sensor,
    fuera,
    pueden: async () => (await son()).map(f => f.escena), // las escenas en las que hay una imagen asi: al final de caer solo se ven las puntas del pelo
    raton: (type: Raton, x: number, y: number, en = 'diva-caja') => pie!.pointer({ type, x, y, in: en }),
    // En una celda de la ventana, encima de ella cuando esta fuera. Dice si la pieza esta.
    asa: async (type: Raton, x: number, y: number) => {
      for (const sitio of [gira, final, ...viejas]) {
        const p = sitio && piezas(await sitio.drawn()).find(p => p.key === 'diva-asa')
        if (!p) continue
        await sitio.pointer({ type, x: x - p.left, y: y - p.top!, in: 'diva-asa' })
        return true
      }
      return false
    },
    dondeAsa: async () => {
      for (const sitio of [gira, final, ...viejas]) {
        const p = sitio && piezas(await sitio.drawn()).find(p => p.key === 'diva-asa')
        if (p) return { x: p.left, y: p.top!, ancho: p.width, alto: p.height }
      }
      return undefined
    },
    // Un turno: la fila de Claude trabajando sale al empezar, y al acabar queda la que lo cierra. La de antes se sigue viendo.
    empieza: async (turnId = 't') => {
      await $.session.state({ status: 'busy' })
      await $.turn.start({ text: 'hola', turnId })
      await barra.unmount()
      barra = await linea({ isWorking: true })
      if (final) viejas.push(final)
      final = undefined
      gira = (await $.ui.mount({ ...COMUN, component: 'Spinner', requestId: 'giro', props: { word: 'x', message: null, suffix: '…', mode: 'thinking' } } as never)) as never
    },
    acaba: async (uuid: string, turnId = 't') => {
      await $.turn.complete({ answer: 'ya', durationMs: 1, isAborted: false, turnId, reason: 'answer' })
      await gira?.unmount()
      gira = undefined
      await $.session.state({ status: 'idle' })
      await barra.unmount()
      barra = await linea({ isWorking: false })
      await $.session.append({ message: { type: 'system', name: 'turn_duration', content: [] }, door: 'notice', origin: { kind: 'engine' }, uuid } as never)
      final = (await $.ui.mount({ ...COMUN, component: 'TurnDuration', requestId: uuid, props: { word: 'Baked', durationMs: 1000 } })) as never
    },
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
    sale: async (uuid: string, cierra: boolean) => {
      const message = cierra ? { type: 'system', name: 'turn_duration', content: [] } : { type: 'user', content: [{ type: 'text', text: 'algo' }] }
      await $.session.append({ message, door: cierra ? 'notice' : 'note', origin: { kind: 'engine' }, uuid } as never)
      await pon(cierra ? await $.ui.mount({ ...COMUN, component: 'TurnDuration', requestId: uuid, props: { word: 'Baked', durationMs: 1000 } }) : undefined)
    },
    ponFila: async (id: string) => pon(await fila(id)),
    quita: async (que: 'final' | 'pie') => {
      if (que === 'final') return pon()
      await pie?.unmount()
      pie = undefined
    },
    vuelvePie: async () => {
      pie = await ayuda()
    },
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
    enCuadro: async () => (cuadro && (await cuadro.find({ key: 'diva-cuadro' })) ? texto(await cuadro.drawn({ in: 'diva-cuadro' })) : undefined),
    capa: async (columnas: number, sube: boolean) => {
      await fondo.unmount()
      fondo = await capa(columnas, sube)
    },
    mide: async (hay: Beneath[] = ESQUINA) => {
      await lado.resize({ columns: 40, rows: 20 })
      await lado.setBeneath(hay)
    },
    espera: async (tope: number) => {
      for (let k = 0; k < tope * 20; k++) {
        if (await sensor()) return k / 20
        await pasa(48)
      }
      return undefined
    },
    vacia: async () => {
      for (const x of [pie, final, gira, ...viejas] as (Sitio | undefined)[]) if (x && piezas(await x.drawn()).some(p => p.key.startsWith('diva-') && p.key !== 'diva-caja')) return false
      return true
    },
    hay: async (key: string) => (await pie!.find({ key })) !== undefined,
    cajon: async () => texto(await pie!.drawn({ in: 'diva-caja' })),
    deQuien: async () => (await Promise.all(['caja', 'diva-caja'].map(async key => ((await pie!.find({ key })) ? key : '')))).filter(Boolean).join(' '), // que cajones hay dibujados
    recta: async () => {
      for (const x of [barra, fondo, ...sitios()]) await x.unmount()
    },
  }
}
export type Ventana = Awaited<ReturnType<typeof monta>>
