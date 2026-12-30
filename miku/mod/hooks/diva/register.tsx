// La status line de la diva. Es la de la clasica (../register.tsx) con su dibujo y sus fuentes: los datos de la sesion a su lado y, a pantalla
// completa, ella aparte, en dibuja.tsx, que va a 30 imagenes por segundo. Oye siempre lo que pasa, pero solo dibuja si es la que esta puesta: lo
// mira ../dos.tsx, que tambien es quien recibe la orden /miku.
import type { EngineInterface, Register, Timer } from 'claude-code'
import type { Cuadro, Lugar, Piezas } from '../../types'
import { siembra } from '../azar'
import { esta } from '../cambio'
import { feliz, hoy, saludo } from '../fechas'
import { deHerramienta, NADA, type Dice, type Hechos } from '../hechos'
import { t } from '../idioma'
import { ayudaDiva, entiende } from '../orden'
import { cualBaila, lista, nombreDe } from './bailes'
import { cuadro, QUIETA } from './cajon'
import { COLUMNAS, FPS, LIENZO, LINEAS, type Gesto } from './frames'
import * as miku from './miku'

const TEXTO = 10 // imagenes por segundo cuando va en el texto
const REPASO = 5, MINUTO = 60 // segundos: cada cuanto se miran los datos, y el tope del contexto, que cuesta algo mas

// Cada cosa va en su sitio para que Claude redibuje solo lo que la haya leido. Con $.ui.invalidate repetiria las filas de todos
// los cuadros ya contestados.
const IMAGEN = { plugin: 'statusline', key: 'divaImagen' } as const
const HECHOS = { plugin: 'statusline', key: 'divaHechos' } as const
const CAJA = { plugin: 'statusline', key: 'divaCaja' } as const
const PIEZAS = { plugin: 'statusline', key: 'divaPiezas' } as const
const MODELO = { plugin: 'statusline', key: 'modelo' } as const
const CUADRO = { plugin: 'statusline', key: 'divaCuadro' } as const
const LUGAR = { plugin: 'statusline', key: 'divaLugar' } as const

const FIN = '\u001b[0m'
const VERDE = '\u001b[01;32m'
const AZUL = '\u001b[01;34m'
const CIAN = '\u001b[36m'
const AMARILLO = '\u001b[33m'
const TURQUESA = '\u001b[38;2;57;197;187m'
const ROSA = '\u001b[38;2;230;60;120m'
const NOTAS = [`${TURQUESA}♪ `, '\u001b[90m· ', `${ROSA}♫ `, '\u001b[90m· ']

let ahora = 0 // segundos desde que se cargo
let reloj: Timer | undefined, cada = 0 // y cada cuantos avanza
let dibujos = 0
let frase = '', hasta = 0 // lo que dice en lugar de las notas, y hasta cuando

let leidos = -Infinity // cuando se miraron los datos
let hayFuente = false // si la terminal la usa: la de VS Code, no
let esfuerzo: string | undefined // el ultimo que ha dicho Claude; vacio, el de los ajustes
let tope = 0 // tokens a los que compacta la conversacion: el 100 % del contexto
let medido = -Infinity // cuando se pregunto
let quien = '', modelo = '', limites = '', contexto = ''
let lleno = 0 // por cuanto iba el contexto la ultima vez que se ha agobiado

let marca = 0 // cuando se cargo el mod: lo que se pone en la conversacion lleva un nombre nuevo cada vez
let completa = false // a pantalla completa; si no, lo que se pone en la conversacion ya no se puede quitar
let aparte = false, puesto = false // a Miku la dibuja dibuja.tsx, y si ya se ha dicho
let aviso = '', avisos = 0 // la fila de la conversacion en la que sale mientras un cuadro espera a la persona, si la hay
let donde: Cuadro = '', por = '' // y que es lo que espera

// Lo que sabe Miku.
let hechos: Hechos = NADA
let cuando = 0 // cuando fue el ultimo suceso
let usando = new Map<string, Gesto>(), agentes = new Set<string>()
let empezo = 0 // cuando empezo el turno
let pedidas: Piezas = '', fallos = 0, mimos = 0

// Para salir de su cajon hacen falta tres piezas: por delante de la conversacion, colgada de su ultima fila o, si Claude trabaja, de la que dice que trabaja; por delante de la
// raya de encima del prompt; y por delante del cajon. Las dos ultimas cuelgan de la linea de ayuda.
const ESQUINA = -1000 // para empezar en la primera fila de la ventana, este donde este: Claude no deja que nada se salga por arriba
const MARGEN = 2 // columnas que deja la linea de ayuda a su izquierda
let parada = true // Claude no esta haciendo nada
let cierre: string | undefined // la fila que cierra el ultimo turno, si es la ultima
let propia = '', propias = 0 // y si no, una en blanco que se pone para esto: su nombre y cuantas van
const TRABAJA = 'trabaja' // la que dice que Claude trabaja
let lugar: Lugar = { x: -1, crece: 0, filas: [] } // las que se usan ahora: la primera, y mientras no se vea, la de antes
let cogida = false // la llevan con el raton
let preparando: Timer | undefined, soltando: Timer | undefined

let escribiendo: Timer | undefined, borrador = '' // mira lo que se escribe en el prompt

const calla = () => undefined

// Mientras se dibuja no se puede guardar nada, asi que se guarda un poco despues, todo junto y con lo que valga entonces. Si aun se
// estaba dibujando, Claude lo rechaza y hay que repetirlo.
type Cosa = 'imagen' | 'hechos' | 'caja' | 'piezas' | 'cuadro' | 'lugar'
const cambios = new Set<Cosa>()
let guardando: Timer | undefined, rechazos = 0
function guarda($: EngineInterface, ...que: Cosa[]) {
  for (const x of que) cambios.add(x)
  guardando ??= $.clock.after(Math.min(1000, 20 * 2 ** rechazos), async () => {
    guardando = undefined
    const van = [...cambios]
    cambios.clear()
    await Promise.all(
      van.map(x =>
        (x === 'imagen' ? $.state.set(IMAGEN, ++dibujos)
        : x === 'hechos' ? $.state.set(HECHOS, hechos)
        : x === 'caja' ? $.state.set(CAJA, aparte)
        : x === 'piezas' ? $.state.set(PIEZAS, pedidas)
        : x === 'lugar' ? $.state.set(LUGAR, lugar)
        : $.state.set(CUADRO, donde)
        ).catch(() => void cambios.add(x))))
    rechazos = cambios.size ? rechazos + 1 : 0
    if (cambios.size) guarda($)
  })
}

function anota($: EngineInterface, que: Partial<Hechos>) {
  const antes = hechos
  hechos = { ...hechos, ...que }
  if (JSON.stringify(antes) === JSON.stringify(hechos)) return
  if (aparte) guarda($, 'hechos')
  else miku.sabe(hechos)
}

function espera($: EngineInterface, en: Cuadro) {
  if (en !== donde) guarda($, 'cuadro')
  donde = en
}

function sucede($: EngineInterface, que: Gesto | 'salir', baila = '') {
  cuando = ahora
  anota($, { suceso: [hechos.suceso[0] + 1, que], baila })
}

function recoge($: EngineInterface, deGolpe: boolean) {
  anota($, { recoge: [hechos.recoge[0] + 1, deGolpe] })
}

function dice(que: string, segundos = 4) {
  frase = que
  hasta = ahora + segundos
}

const usos = ($: EngineInterface) => anota($, { usos: [...usando.values()] })

// Se mueve siempre, aunque la sesion este parada; solo se detiene mientras no cabe en la ventana.
function anima($: EngineInterface) {
  const paso = aparte ? 1 : 1 / TEXTO
  if (reloj && cada === paso) return
  reloj?.cancel()
  cada = paso
  reloj = $.clock.every(1000 * paso, () => {
    ahora = Math.round((ahora + paso) * 10) / 10
    if (!aparte) for (let k = 0; k < FPS / TEXTO; k++) miku.avanza()
    // Lo que paso hace un rato ya no cuenta: si se la volviera a dibujar, lo repetiria.
    if (hechos.suceso[1] && ahora - cuando > 3) anota($, { suceso: [hechos.suceso[0], ''] })
    void $.state.set(IMAGEN, ++dibujos).catch(calla)
  })
}

function para($: EngineInterface) {
  reloj?.cancel()
  reloj = undefined
}

// Ponen a la otra: deja de dibujarse. Y al volver saluda, que lo que paso mientras no estaba ya no viene a cuento.
let dormida = true
function duerme($: EngineInterface) {
  para($)
  completa = aparte = false
  dormida = true
  guarda($, 'caja', 'piezas', 'cuadro', 'lugar')
}
async function despierta($: EngineInterface) {
  if (!dormida) return
  dormida = false
  anota($, { quieta: (await $.store.get('quieta').catch(calla)) === true })
  sucede($, 'saludar')
  dice(saludo(), 8)
}

// Deja al final de la conversacion una fila desde la que dibujarla. Dice si la hay.
async function apoya($: EngineInterface) {
  if (parada && !cierre && !propia) {
    const id = (propia = `diva-escena-${marca}-${++propias}`)
    const hay = await $.ui.place({ id }).catch(calla)
    if (!hay?.isPlaced && propia === id) propia = ''
  }
  const fila = parada ? cierre || propia : TRABAJA
  if (fila) cuelga($, fila)
  return fila !== ''
}

// Se la dibuja desde esa fila. Un momento, tambien desde la de antes, hasta que esta se vea; y si la llevan cogida, hasta que la suelten, que puede ser la que tiene el raton.
function cuelga($: EngineInterface, fila: string) {
  if (lugar.filas[0] === fila) return
  lugar = { ...lugar, filas: [fila, ...lugar.filas.slice(0, 1)] }
  guarda($, 'lugar')
  descuelga($)
}
function descuelga($: EngineInterface) {
  soltando?.cancel()
  soltando = $.clock.after(400, () => {
    soltando = undefined
    if (lugar.filas.length < 2 || cogida) return
    lugar = { ...lugar, filas: lugar.filas.slice(0, 1) }
    guarda($, 'lugar')
  })
}

function olvidaFilas() {
  cierre = undefined
  propia = ''
  lugar = { ...lugar, filas: [] }
}

// La fila en blanco ocupa una linea, asi que se pone cuando acaba de salir algo y el texto aun se esta moviendo.
function prepara($: EngineInterface) {
  preparando ??= $.clock.after(50, () => {
    preparando = undefined
    if (parada && completa && aparte && (!hechos.quieta || pedidas === 'fuera')) void apoya($)
  })
}

// Mientras hay algo escrito en el prompt, mira por donde va: Miku lo sigue con la vista.
function vigila($: EngineInterface, hay: boolean) {
  if (hay && aparte) {
    escribiendo ??= $.clock.every(300, async () => {
      const escrito = hechos.turno ? undefined : await $.prompt.read().catch(calla)
      if (!escrito || escrito.text === borrador) return
      borrador = escrito.text
      const columna = MARGEN + escrito.cursor - (borrador.lastIndexOf('\n', escrito.cursor - 1) + 1)
      anota($, { escribe: [hechos.escribe[0] + 1, Math.max(-0.3, Math.min(1, (columna - COLUMNAS / 2) / 40))] })
    })
  } else {
    escribiendo?.cancel()
    escribiendo = undefined
    borrador = ''
  }
}

function repasa($: EngineInterface) {
  leidos = -Infinity
  guarda($, 'imagen')
}

function cambia($: EngineInterface, nivel: string) {
  if (nivel !== esfuerzo) repasa($)
  esfuerzo = nivel
}

const une = (...partes: string[]) => partes.filter(Boolean).join(' | ')
const miles = (v: number) => `${Math.round(v / 1000)}k`
const porcentaje = (v: number) => `${v < 50 ? '\u001b[32m' : v < 80 ? AMARILLO : '\u001b[31m'}${Math.round(v)}%${FIN}`
// claude-opus-5-6[1m] -> Opus 5.6
const nombre = (id: string) =>
  id.replace(/^.*claude-([a-z])([a-z]+)-(\d+)(?:-(\d{1,2}))?(?!\d).*$/, (_, a, b, x, y) => `${a.toUpperCase()}${b} ${x}${y ? `.${y}` : ''}`)

// El esfuerzo de la ultima respuesta, que esta al final de la transcripcion.
async function ultimoEsfuerzo($: EngineInterface) {
  const { transcriptPath } = await $.session.info()
  const { size } = await $.fs.stat(transcriptPath)
  const final = await $.fs.read(transcriptPath, { offset: Math.max(0, size - 1_000_000), length: 1_000_000 })
  return [...final.matchAll(/"effort":"(\w+)"/g)].at(-1)?.[1]
}

async function lee($: EngineInterface) {
  leidos = ahora
  if (!marca) {
    marca = (await $.clock.now()) || 1
    siembra(marca)
  }
  const carpeta = await $.session.cwd()
  const [uso, id, modo, copia] = await Promise.all([
    $.session.usage(),
    $.session.model(),
    $.state.get({ plugin: 'engine', key: 'mode' }),
    $.vcs.detect({ path: carpeta }).catch(() => null),
  ])
  hayFuente = (await $.env.get('TERM_PROGRAM')) !== 'vscode'

  const usuario = (await $.env.get('USERNAME')) ?? (await $.env.get('USER')) ?? ''
  const equipo = (await $.env.get('COMPUTERNAME')) ?? (await $.env.get('HOSTNAME')) ?? ''
  const casa = ((await $.env.get('USERPROFILE')) ?? (await $.env.get('HOME')) ?? '').replaceAll('\\', '/')
  let ruta = carpeta.replaceAll('\\', '/')
  if (casa && `${ruta}/`.toLowerCase().startsWith(`${casa}/`.toLowerCase())) ruta = `~${ruta.slice(casa.length)}`
  quien = `${VERDE}${usuario}@${equipo.toLowerCase().split('.')[0]}${FIN}:${AZUL}${ruta}${FIN}`

  const rama = copia?.branch ?? copia?.revision?.slice(0, 7)
  const arbol = copia?.mainRoot && copia.mainRoot !== copia.root ? ` (wt:${copia.root.split(/[\\/]/).at(-1)})` : ''
  if (esfuerzo === undefined) {
    const visto = await ultimoEsfuerzo($).catch(calla) // sin transcripcion, si la sesion es nueva
    esfuerzo ??= visto ?? ''
  }
  const nivel = esfuerzo || (await $.env.get('CLAUDE_CODE_EFFORT_LEVEL')) || (await $.settings.read({ key: 'effortLevel' })) || 'default'
  modelo = une(rama ? `${AMARILLO}⎇ ${rama}${arbol}${FIN}` : '', `${CIAN}${nombre(id)}${FIN} ⚡ · ${nivel} · ${modo.value ?? '…'}`)

  const semana = uso.rateLimits.find(x => x.kind === 'seven_day')
  limites = `7d ${semana ? porcentaje(semana.percentUsed) : '–'}${uso.cost ? ` · $${uso.cost.usd.toFixed(2)}` : ''}`
  const { tokens, window } = uso.context
  if (tokens !== undefined && ahora - medido >= MINUTO) {
    medido = ahora
    tope = (await $.session.usage({ breakdown: 'summary' })).context.breakdown?.rawMaxTokens ?? 0
  }
  const va = tokens === undefined ? 0 : Math.min(100, (tokens / (tope || window)) * 100)
  contexto = tokens === undefined ? '' : `ctx ${porcentaje(va)} (${miles(tokens)}/${miles(window)})`
  // Cuando ya casi no cabe nada mas, se agobia: una vez al pasar del 90 % y otra al pasar del 95 %.
  const apura = va >= 95 ? 95 : va >= 90 ? 90 : 0
  if (apura > lleno && reloj) {
    sucede($, 'agobio')
    dice(`${ROSA}${t('¡ya casi no cabe! /compact', 'almost full! /compact')}`, 10)
  }
  lleno = apura
}

// Despues de las uvas, lo que toca.
let uvas = false
function campanadas() {
  const h = hoy()
  if (uvas && !h.uvas) dice(`${ROSA}${feliz(h)}`, 60)
  uvas = h.uvas
}

// La orden /miku, cuando la que esta puesta es ella.
export async function ordena($: EngineInterface, args: string) {
  const di = (text: string) => ({ text, isTextDisplayOnly: true as const })
  let p = entiende(args)
  if (p.que === 'nada' && cualBaila(args, true) !== 'ninguno') p = entiende(`baila ${args}`) // con decir cual, basta
  if (p.que === 'ayuda') return di(ayudaDiva())
  if (p.que === 'nada') return di(`${t('Eso no lo sé hacer.', "I don't know how to do that.")}\n${ayudaDiva()}`)
  if (!reloj) return di(t('Ahora mismo no se me ve: hace falta mi fuente y una ventana de 60 columnas y 20 filas.', "You can't see me right now: I need my font and a window of 60 columns by 20 rows."))
  if (p.que === 'gesto') {
    // Un baile en concreto es de cuerpo entero: sale a hacerlo o, si la han dejado en la raya, lo hace alli.
    const cual = p.gesto === 'baile' ? cualBaila(args) : undefined, nombre = cual && nombreDe(cual)
    if (cual === 'lista') return di(lista())
    if (nombre && aparte) {
      sucede($, 'salir', cual)
      dice(`♪ ${nombre} ♪`)
      return di(`♪ ${nombre} ♪`)
    }
    sucede($, p.gesto)
    dice(p.dice)
    const peros = nombre ? t(`Para bailar «${nombre}» necesito la pantalla completa: /tui fullscreen`, `To dance “${nombre}” I need full screen: /tui fullscreen`)
      : cual ? t('Ese no me lo sé, así que hago otro. Los que sí: /miku bailes', "I don't know that one, so here is another. The ones I do know: /miku dances") : ''
    return di(peros ? `${p.dice}\n${peros}` : p.dice)
  }
  if (p.que === 'pasea') {
    if (!aparte) return di(t('Para salir de mi sitio necesito la pantalla completa: /tui fullscreen', 'To leave my spot I need full screen: /tui fullscreen'))
    sucede($, 'salir')
    return di(t('¡Voy!', 'Coming!'))
  }
  const quieta = p.que === 'quieta'
  await $.store.set('quieta', quieta)
  anota($, { quieta })
  if (quieta) {
    recoge($, false)
    anota($, { casa: (hechos.casa ?? 0) + 1 })
  }
  return di(quieta ? t('Vale, me quedo en mi sitio. Con /miku libre vuelvo a salir.', "Okay, I'll stay in my spot. With /miku free I go out again.") : t('¡Bien! Saldré de vez en cuando.', "Yay! I'll go out every now and then."))
}

// Lo que se dibuja por delante de la conversacion: cuantas filas ocupa, desde la primera de la ventana hasta la de encima de la raya; y, si se la puede coger, donde va el asa.
function porDelante(fila: string) {
  const { x, crece } = lugar, raya = hechos.ventana[1] - 1 - LINEAS - LIENZO.prompt - crece, y = raya - miku.ASA.arriba
  return { alto: Math.max(1, raya - 1), asa: x >= 0 && y >= 0 ? { x: x - miku.ASA.antes, y, fila } : undefined }
}

export const register: Register = on => {
  on('ui.render', { component: 'StatusLine' }, async ($, e, next) => {
    if (e.props.isManaged) return next(e)
    await Promise.all([$.state.get(IMAGEN), $.state.get(MODELO)])
    if (esta.puesta !== 'diva') {
      if (reloj) duerme($)
      return next(e)
    }
    completa = e.viewport?.isFullscreen === true
    if (!reloj) await despierta($)
    if (!reloj || ahora - leidos >= REPASO) await lee($)

    // Sin la fuente o con la terminal pequena: solo el texto, en dos lineas.
    const cabe = hayFuente && e.props.maxRows >= LINEAS && !(e.viewport && (e.viewport.columns < 60 || e.viewport.rows < 20))
    if (aparte !== (cabe && completa) || !puesto) {
      aparte = cabe && completa
      if (!aparte) miku.sabe(hechos)
      guarda($, 'caja', 'hechos')
      if (!puesto) guarda($, 'piezas', 'cuadro', 'lugar') // si el mod se carga otra vez, queda lo de antes
      puesto = true
    }
    anota($, { turno: e.props.isWorking, ancho: e.viewport?.columns ?? 0, ...(!e.props.isWorking && hechos.turno && { modo: 'requesting' }) }) // con lo que empieza el siguiente
    if (!cabe) {
      para($)
      return next({ ...e, props: { ...e.props, text: `${quien}\n${une(modelo, limites, contexto)}` } })
    }
    anima($)

    // Las notas musicales avanzan un puesto por segundo; si tiene algo que decir, lo dice ahi.
    campanadas()
    const paso = Math.floor(ahora) % 4
    const notas = (ahora < hasta ? `${TURQUESA}${frase}` : NOTAS.map((_, i) => NOTAS[(i - paso + 4) % 4]).join('')) + FIN
    const texto = [`${quien}  ${notas}`, modelo, limites, contexto]
    // Cuando se la dibuja aparte, debajo queda quieta, por si algo quita lo de delante un momento.
    const suya = aparte ? QUIETA : cuadro(), [pon, quita] = suya.cursiva ? ['\u001b[3m', '\u001b[23m'] : ['', '']
    return next({ ...e, props: { ...e.props, text: suya.texto.split('\n').map((fila, i) => `${FIN}${pon}${fila}${quita}  ${texto[i]}`).join('\n') } })
  })

  // A pantalla completa, delante de su sitio en la status line, que esta justo encima de la linea de ayuda; y cuando sale, tambien por
  // delante del prompt.
  on('ui.render', { component: 'PromptHint' }, async ($, e, next) => {
    const suya = await next(e)
    if (e.surface !== 'terminal') return suya
    const [{ value: caja }, { value: sabido = hechos }, { value: piezas }] = await Promise.all([$.state.get(CAJA), $.state.get(HECHOS), $.state.get(PIEZAS), $.state.get(LUGAR)])
    vigila($, e.props.isDraft && caja === true)
    if (!caja) return suya
    const { Box, Client } = $.ui.resolve(e)
    const [columnas, filas] = hechos.ventana, pie = LINEAS + LIENZO.prompt + lugar.crece, raya = filas - 1 - pie
    return (
      <Box flexDirection="column">
        {suya}
        <Box position="absolute" left={0} bottom={1} width={COLUMNAS} height={LINEAS}>
          <Client key="diva-caja" module="./dibuja.tsx" props={{ pieza: 'caja', hechos: sabido, semilla: marca }} width={COLUMNAS} height={LINEAS} />
        </Box>
        {piezas === 'fuera' && (
          <Box position="absolute" left={-MARGEN} bottom={pie} width={columnas} height={2}>
            <Client key="diva-raya" module="./dibuja.tsx" props={{ pieza: 'raya', y: raya - 1, alto: 2 }} width={columnas} height={2} />
          </Box>
        )}
        {piezas === 'fuera' && (
          <Box position="absolute" left={-MARGEN} bottom={0} width={2 * LIENZO.antes + 2} height={pie}>
            <Client key="diva-pie" module="./dibuja.tsx" props={{ pieza: 'pie', y: raya + 1, alto: pie }} width={2 * LIENZO.antes + 2} height={pie} />
          </Box>
        )}
        {piezas === 'fuera' && (
          <Box position="absolute" left={0} bottom={1} width={COLUMNAS} height={LINEAS}>
            <Client key="diva-hueco" module="./hueco.tsx" props={null} width={COLUMNAS} height={LINEAS} />
          </Box>
        )}
      </Box>
    )
  })
  // Y por delante de la conversacion, desde su ultima fila.
  on('ui.render', { component: 'TurnDuration' }, async ($, e, next) => {
    const suya = await next(e)
    if (e.surface !== 'terminal' || (e.requestId !== cierre && !lugar.filas.includes(e.requestId))) return suya
    const [{ value: piezas }] = await Promise.all([$.state.get(PIEZAS), $.state.get(LUGAR)])
    if (piezas !== 'fuera' || !lugar.filas.includes(e.requestId) || e.props.onScreen === null) return suya
    const { Box, Client } = $.ui.resolve(e), { alto, asa } = porDelante(e.requestId)
    return (
      <Box flexDirection="column">
        {suya}
        <Box position="absolute" left={0} top={ESQUINA} width={hechos.ancho} height={alto}>
          <Client key="diva-delante" module="./dibuja.tsx" props={{ pieza: 'delante', fila: e.requestId, y: 0, alto }} width={hechos.ancho} height={alto} />
          {asa && (
            <Box position="absolute" left={asa.x} top={asa.y} width={miku.ASA.columnas} height={miku.ASA.filas}>
              <Client key="diva-asa" module="./asa.tsx" props={asa} width={miku.ASA.columnas} height={miku.ASA.filas} />
            </Box>
          )}
        </Box>
      </Box>
    )
  })
  // Mientras Claude trabaja, la ultima es la que lo dice: esta desde que empieza hasta que acaba.
  on('ui.render', { component: 'Spinner' }, async ($, e, next) => {
    anota($, { modo: e.props.mode })
    const suya = await next(e)
    if (e.surface !== 'terminal') return suya
    const [{ value: piezas }] = await Promise.all([$.state.get(PIEZAS), $.state.get(LUGAR)])
    if (piezas !== 'fuera' || !aparte) return suya
    cuelga($, TRABAJA)
    const { Box, Client } = $.ui.resolve(e), { alto, asa } = porDelante(TRABAJA)
    return (
      <Box flexDirection="column">
        {suya}
        <Box position="absolute" left={0} top={ESQUINA} width={hechos.ancho} height={alto}>
          <Client key="diva-delante" module="./dibuja.tsx" props={{ pieza: 'delante', fila: TRABAJA, y: 0, alto }} width={hechos.ancho} height={alto} />
          {asa && (
            <Box position="absolute" left={asa.x} top={asa.y} width={miku.ASA.columnas} height={miku.ASA.filas}>
              <Client key="diva-asa" module="./asa.tsx" props={asa} width={miku.ASA.columnas} height={miku.ASA.filas} />
            </Box>
          )}
        </Box>
      </Box>
    )
  })
  // En la capa de detras no se dibuja nada: es la que dice como es la ventana y si la persona ha subido a leer.
  on('ui.render', { component: 'Underlay' }, ($, e, next) => {
    const { columns, rows } = e.props, [columnas, filas] = hechos.ventana
    if (columnas && (columns !== columnas || rows !== filas)) recoge($, true)
    anota($, { ventana: [columns, rows], leyendo: e.props.view.isScrolledBack === true })
    return next(e)
  })
  on('ui.render', { component: 'BesidePrompt' }, async ($, e, next) => {
    const { value: piezas } = await $.state.get(PIEZAS)
    if (!piezas || e.surface !== 'terminal') return next(e)
    const { Box, Client } = $.ui.resolve(e)
    const { floatColumns: columnas, floatRows: alcance } = e.props
    return (
      <Box width={0}>
        <Box position="absolute" right={0} bottom={0} width={columnas} height={alcance + 12}>
          <Client key="diva-sensor" module="./sensor.tsx" props={{ alcance }} width={columnas} height={alcance + 12} />
        </Box>
      </Box>
    )
  })
  // Los que siguen llevan filtro porque sin el solo cabe uno de cada en todo el mod, y ya esta el de la clasica.
  on('ui.message', { element: /^diva-/ }, async ($, e, next) => {
    const d = (e.data as { diva?: Dice } | null)?.diva
    if (!d) return next(e)
    if (d.mimos > mimos) {
      dice(`${ROSA}♥ ${TURQUESA}♥ ${ROSA}♥`, 3)
      guarda($, 'imagen')
    }
    if (d.fallos > fallos) olvidaFilas() // si ha sido por la fila, la proxima vez sera otra
    mimos = d.mimos
    fallos = d.fallos
    if (d.piezas !== pedidas) {
      pedidas = d.piezas
      if (pedidas !== 'fuera' || (await apoya($))) guarda($, 'piezas')
    }
    cogida = d.cogida === true
    const { sitio: x = -1, crece = 0 } = d
    if (x !== lugar.x || crece !== lugar.crece) {
      lugar = { ...lugar, x, crece }
      guarda($, 'lugar')
    }
    if (!cogida && lugar.filas.length > 1 && !soltando) descuelga($)
    return next(e)
  })

  // Los permisos y las preguntas tapan la status line, y es cuando mas falta hace verla. En las preguntas sale encima del
  // cuadro. En lo demas no siempre hay sitio ahi, asi que se le hace al final de la conversacion, justo encima: una fila
  // que solo se ve (ni la lee el modelo ni se guarda) y que se queda en nada al contestar.
  on('ui.render', { component: 'AskUserQuestion' }, async ($, e, next) => {
    const suyo = await next(e)
    if (e.surface !== 'terminal' || !reloj) return suyo
    await $.state.get(CUADRO)
    espera($, 'pregunta')
    const { Box, Text, Client } = $.ui.resolve(e)
    if (aparte) {
      const { value: sabido = hechos } = await $.state.get(HECHOS)
      return (
        <Box flexDirection="column">
          <Client key="diva-cuadro" module="./dibuja.tsx" props={{ pieza: 'cuadro', hechos: sabido, semilla: marca }} />
          {suyo}
        </Box>
      )
    }
    await $.state.get(IMAGEN)
    const { texto, cursiva } = cuadro()
    return (
      <Box flexDirection="column">
        <Text italic={cursiva}>{texto}</Text>
        {suyo}
      </Box>
    )
  })
  on('ui.render', { component: 'Placed' }, async ($, e, next) => {
    if (e.props.plugin !== $.plugin.name || !e.props.id || e.surface !== 'terminal') return next(e)
    const { Box, Client } = $.ui.resolve(e)
    const [{ value: piezas }, { value: es }] = await Promise.all([$.state.get(PIEZAS), $.state.get(CUADRO), $.state.get(LUGAR)])
    const fila = e.props.id, suya = piezas === 'fuera' && lugar.filas.includes(fila)
    if (fila === propia || suya) {
      const { alto, asa } = porDelante(fila)
      return (
        <Box height={1}>
          {suya && e.props.onScreen !== null && (
            <Box position="absolute" left={0} top={ESQUINA} width={hechos.ancho} height={alto}>
              <Client key="diva-delante" module="./dibuja.tsx" props={{ pieza: 'delante', fila, y: 0, alto }} width={hechos.ancho} height={alto} />
              {asa && (
                <Box position="absolute" left={asa.x} top={asa.y} width={miku.ASA.columnas} height={miku.ASA.filas}>
                  <Client key="diva-asa" module="./asa.tsx" props={asa} width={miku.ASA.columnas} height={miku.ASA.filas} />
                </Box>
              )}
            </Box>
          )}
        </Box>
      )
    }
    if (e.props.id !== aviso || !reloj || !aparte || es !== 'fila') return next(e)
    const { value: sabido = hechos } = await $.state.get(HECHOS)
    return (
      <Box flexDirection="column" marginTop={1}>
        <Client key="diva-cuadro" module="./dibuja.tsx" props={{ pieza: 'cuadro', hechos: sabido, semilla: marca }} width={COLUMNAS} height={LINEAS} />
      </Box>
    )
  })

  // Lo que va haciendo Claude, para que Miku haga lo mismo. Solo se mira: todo sigue su camino tal cual.
  on('tool.call', { tool: /./ }, async ($, e, next) => {
    if (e.agentId) return next(e)
    const texto = (e as { command?: unknown }).command
    const gesto = deHerramienta(e.tool, typeof texto === 'string' ? texto : '')
    usando.set(e.tool_use_id, gesto)
    anota($, { usos: [...usando.values()], ultimo: [hechos.ultimo[0] + 1, gesto] })
    try {
      const r = await next(e)
      if (r.deny !== undefined || r.isError) sucede($, /doesn't want|denied|rejected|interrupted/i.test(r.deny ?? r.text ?? '') ? 'parar' : 'fallar')
      return r
    } finally {
      usando.delete(e.tool_use_id)
      usos($)
    }
  })
  on('turn.start', { turnId: /./ }, ($, e, next) => {
    if (e.agentId) {
      agentes.add(e.agentId)
      anota($, { agentes: agentes.size })
    } else {
      empezo = ahora
      if (/^\s*[^\s<]/.test(e.text)) sucede($, 'recibir') // sin texto o con un aviso entre etiquetas, sigue Claude por su cuenta
    }
    return next(e)
  })
  on('turn.complete', { reason: /./ }, ($, e, next) => {
    if (e.agentId) {
      agentes.delete(e.agentId)
      anota($, { agentes: agentes.size })
    } else if (e.reason === 'aborted') sucede($, 'parar')
    else if (e.reason !== 'answer') sucede($, 'fallar')
    else if (!agentes.size) {
      // Si quedan agentes trabajando, aun no hay nada que celebrar. Y si ha sido largo, se merece un aplauso.
      const minutos = Math.floor((ahora - empezo) / 60)
      sucede($, minutos >= 3 ? 'aplaudir' : 'celebrar')
      if (minutos >= 3) dice(`${t('¡listo!', 'done!')} ${minutos} min`, 8)
    }
    return next(e)
  })
  on('session.stop', { isTurnRunning: true }, ($, e, next) => {
    sucede($, 'parar')
    return next(e)
  })
  // Que fila es la ultima de la conversacion. Las que no se ven no cuentan.
  on('session.append', { door: /^(?!(?:attachment|hook-context|queue)$)/ }, ($, e, next) => {
    if (!e.agentId) {
      cierre = e.message.name === 'turn_duration' ? e.uuid : undefined
      if (cierre && pedidas === 'fuera') cuelga($, cierre)
      if (propia) {
        propia = ''
        guarda($, 'cuadro') // para que se quede en nada
      }
      if (parada) prepara($)
    }
    return next(e)
  })
  on('session.state', { status: /./ }, async ($, e, next) => {
    // Si se abre algo encima ya no se la ve, y si es otra cosa vuelve a su cajon.
    if (e.status !== 'idle') recoge($, e.status === 'waiting')
    parada = e.status === 'idle'
    if (parada) {
      prepara($)
      usando.clear()
      agentes.clear()
    }
    const que = e.waitingFor
    // Un menu que haya abierto la persona no cuenta.
    let gesto: Gesto | '' = !que || que === 'dialog open' ? '' : que === 'input needed' || que === 'goal proposal' ? 'preguntar' : 'esperar'
    if (gesto && [...usando.values()].includes('preguntar')) gesto = 'preguntar'
    anota($, { espera: gesto, ...(parada && { usos: [], agentes: 0, compacta: false }) })
    if (!gesto) {
      aviso = por = ''
      espera($, '')
    } else {
      // Una pregunta la pone encima de su cuadro ella misma, y si despues viene otra cosa hay que volver a la fila.
      if (!donde || que !== por) espera($, 'fila')
      por = que!
      if (!aviso && completa) {
        aviso = `diva-aviso-${marca}-${++avisos}`
        await $.ui.place({ id: aviso }).catch(calla)
      }
    }
    return next(e)
  })
  on('session.compact', { trigger: /^(?!precompute$)/ }, async ($, e, next) => {
    if (e.agentId) return next(e)
    anota($, { compacta: true })
    try {
      return await next(e)
    } finally {
      anota($, { compacta: false })
    }
  })
  on('session.start', { cwd: /./ }, async ($, e, next) => {
    sucede($, 'saludar')
    dice(saludo(), 8)
    olvidaFilas()
    return next(e)
  })
  on('session.end', { reason: /./ }, ($, e, next) => {
    olvidaFilas()
    if (e.reason === 'clear') {
      // La sesion sigue, vacia.
      recoge($, true)
      sucede($, 'saludar')
    }
    return next(e)
  })
  // Lo que hace mirar los datos en el momento, sin esperar al siguiente repaso.
  on('session.measure', { changed: /./ }, ($, e, next) => {
    medido = -Infinity
    repasa($)
    return next(e)
  })
  on('state.set', { plugin: 'engine', key: 'mode' }, ($, e, next) => {
    repasa($)
    return next(e)
  })

  // El esfuerzo no se puede preguntar: lo dicen la cabecera de la sesion, /effort y el final de cada turno. Si el mod
  // se carga con la sesion ya empezada, se busca en la transcripcion.
  on('ui.render', { component: 'Welcome' }, ($, e, next) => {
    const nivel = e.props.isLive && e.props.model.match(/ with (\S+) effort/)?.[1]
    if (nivel) cambia($, nivel)
    return next(e)
  })
  on('command.run', { command: 'effort' }, async ($, e, next) => {
    const r = await next(e)
    cambia($, e.args.match(/^\s*(low|medium|high|xhigh|max)\s*$/)?.[1] ?? '') // elegido en el menu: el de los ajustes
    return r
  })
  on('classic.Stop', { hook_event_name: 'Stop' }, ($, e, next) => {
    if (e.effort) cambia($, e.effort.level)
    return next(e)
  })
}
