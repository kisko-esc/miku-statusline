// Lo que hace la diva cuando esta fuera de su cajon. Cuando sale sola: se agacha y salta fuera, echa a correr por encima del prompt hasta donde hay sitio, frena,
// hace algo de cuerpo entero y vuelve a meterse. Cada escena empieza como acaba la anterior, y las que avanzan dicen cuantas columnas llevan en cada
// imagen (AVANZA). Si la han dejado en la raya, sus gestos y sus bailes de alli; y si la tienen cogida, lo que diga mano.ts. Cuando pasa cada cosa lo deciden
// miku.ts, paseo.ts y mano.ts; dibuja.tsx pinta esto.
import { azar, bolsa } from '../azar'
import { enSuSitio, ocupadas, type Esquina } from '../esquina'
import { estrena, hoy } from '../fechas'
import { BAILES, DE_PASO, esBaile, rato, SIN_PRISA } from './bailes'
import { ANCLA, AVANZA, COLUMNAS, DURA, FPS, LIENZO, LINEAS, type EnLinea, type Escena, type Vista as Dibujo, type Vistas, type VistasLinea } from './frames'

// Los dibujos los trae dibuja.tsx, que es donde se ven: pesan, y a la parte de Claude no le hacen falta.
let VISTAS = {} as Required<Vistas>, LINEA = {} as Required<VistasLinea>
let salta = 0, metida: Partial<Record<Escena, number>> = {} // la primera imagen en la que ya no esta en su sitio, y la primera en la que ya vuelve a estar
export function trae(v: Required<Vistas>, l: Required<VistasLinea>) {
  VISTAS = v
  LINEA = l
  const abajo = (e: Escena) => v[e][1].map(([f]) => f >= LIENZO.arriba + LIENZO.prompt - 1) // las que empiezan por debajo del prompt
  salta = abajo('salir').indexOf(false)
  metida = { volver: abajo('volver').lastIndexOf(false) + 1, caer: abajo('caer').lastIndexOf(false) + 1 }
}

// Lo que sabe hacer al llegar. Lo que se repite, unos 6 segundos y pico, o mas; con su entrada y su salida. La mitad de las veces, un baile; cual, sale de otra bolsa: se sabe tantos
// que, si fueran todos en la misma, casi nunca haria lo demas.
type Acto = [Escena | 'baile', number]
const ACTOS: Acto[] = [['baile', DE_PASO], ['comba', 6.2], ['baile', DE_PASO], ['guitarra', 6.2], ['baile', DE_PASO], ['marcha', 6.2], ['baile', DE_PASO], ['curiosear', 0]]
const deHoy = (): Acto[] => (estrena(hoy()) ? [...ACTOS, ['bengalas', 8], ['bengalas', 9.6], ['bengalas', 8]] : ACTOS)
const acto = bolsa<Escena | 'baile', Acto>(deHoy), baile = bolsa<Escena, [Escena]>(() => BAILES.map((b): [Escena] => [b]))
let hecho: Escena | 'baile' | undefined, bailado: Escena | undefined // lo ultimo, y el ultimo de los bailes

const MEDIA = 6 // columnas que ocupa a cada lado de la suya
const BAJAN = new Set<Escena>(['salir', 'volver', 'caer']) // las que pasan por delante del prompt y del cajon; las demas se quedan en la raya
const VUELO = [16, 44] as const // columnas por segundo con los globos

// Lo que se ve de ella fuera: que imagen de que escena, en que columna de la ventana esta y cuantas filas por debajo de su altura (de pie en la raya, con el prompt de una
// linea, 0; mas arriba, menos). `corta`: lo que no se le ve: lo que pase del suelo; o, por debajo del prompt, lo que se salga de su hueco; o nada, que ya viene recortada.
export type Va = { escena: Escena; k: number; x: number; baja: number; corta: 'suelo' | 'hueco' | '' }
// Y de pie en la raya, haciendo un gesto.
export type DePie = { gesto: EnLinea; i: number; x: number }

// Unos tics, y que se ve en cada uno.
export type Paso = { escena: Escena; tics: number; ve: (j: number) => Va }
let pasos: Paso[] = [], j = 0 // lo que le queda por hacer y por que tic va

// Cuando la persona escribe varias lineas, el prompt crece hacia arriba y la raya sube con el: a cuantas filas esta ahora de donde suele.
let crece = 0
export const sube = (filas: number) => (crece = filas)
export const piso = () => 0 - crece

const hay = (e: string): e is Escena => e in DURA
const lleva = (e: Escena, k: number) => Math.floor(k / DURA[e]) * AVANZA[e].total + AVANZA[e].columnas[k % DURA[e]]! // columnas, al cabo de k imagenes
const corta = (e: Escena) => (BAJAN.has(e) ? '' : 'suelo')
// Una escena a imagen por tic. `donde`: en que columna esta en cada uno.
const seguida = (escena: Escena, tics: number, donde: (k: number) => number): Paso => ({ escena, tics, ve: k => ({ escena, k: k % DURA[escena], x: donde(k), baja: BAJAN.has(escena) ? 0 : piso(), corta: corta(escena) }) })
const quieta = (escena: Escena, en: number, veces = 1): Paso => seguida(escena, veces * DURA[escena], k => en + lleva(escena, k))

export const HUECO = 2 // la primera columna de su cajon
export const suya = HUECO + ANCLA // y la columna en la que esta ella dentro
type Tramos = readonly [readonly Escena[], Escena, readonly Escena[]] // lo de antes de correr, correr y lo de despues
const IDA: Tramos = [['salir', 'arrancarD'], 'correrD', ['frenar']], VUELTA: Tramos = [['arrancarI'], 'correrI', ['volver']]
const A_LA_DERECHA: Tramos = [['arrancarD'], 'correrD', ['frenar']], A_LA_IZQUIERDA: Tramos = [['arrancarI'], 'correrI', ['frenarI']] // sin salir de la raya

// Corriendo avanza lo que avanza, asi que para llegar justo se elige cuantas vueltas da y lo que sobra o falta se reparte por todo el viaje: una columna
// mas o menos cada tanto. `estira`: por cuanto se multiplica cada paso.
function reparte(d: number, [antes, corre, despues]: Tramos) {
  const fijo = [...antes, ...despues].reduce((n, e) => n + AVANZA[e].total, 0), vuelta = AVANZA[corre].total, justas = Math.max(0, (d - fijo) / vuelta)
  const cuanto = (x: { estira: number }) => Math.abs(Math.log(x.estira))
  return [Math.floor(justas), Math.ceil(justas)].map(veces => ({ veces, estira: d / (fijo + veces * vuelta) })).sort((x, y) => cuanto(x) - cuanto(y))[0]!
}
export const esfuerzo = (sitio: number) => [reparte(sitio - suya, IDA), reparte(suya - sitio, VUELTA)].reduce((n, x) => n + Math.abs(Math.log(x.estira)), 0) // 0: va y vuelve con sus pasos justos

function viaje(de: number, a: number, tramos: Tramos): Paso[] {
  const { veces, estira } = reparte(a - de, tramos), [antes, corre, despues] = tramos
  const todas: [Escena, number][] = [...antes.map(e => [e, 1] as [Escena, number]), [corre, veces], ...despues.map(e => [e, 1] as [Escena, number])]
  let van = 0
  return todas.filter(([, n]) => n > 0).map(([escena, n]) => {
    const hasta = van
    van += n * AVANZA[escena].total
    return seguida(escena, n * DURA[escena], k => de + Math.round(estira * (hasta + lleva(escena, k))))
  })
}

// En globo, de un sitio al suyo: sale y llega despacio.
function volando(sitio: number): Paso[] {
  const de = sitio + AVANZA.globosSube.total, a = suya - AVANZA.caer.total, lejos = Math.abs(a - de)
  const segundos = lejos / Math.min(VUELO[1], Math.max(VUELO[0], lejos / 3.75)), tics = Math.max(1, Math.round((segundos * FPS) / DURA.globos)) * DURA.globos
  const vuela = (x: number) => Math.round(de + (a - de) * x * x * (3 - 2 * x))
  return [quieta('globosSube', sitio), seguida('globos', tics, k => vuela(k / tics)), quieta('caer', a)]
}

// Lo que va a hacer: que y cuantas vueltas. Lo que diga la bolsa o, si le han pedido un baile, ese.
type Numero = { que: Escena; veces: number }
function elige([toca, dura]: Acto, pedido?: Escena): Numero {
  hecho = pedido ? 'baile' : toca
  const que = toca === 'baile' || pedido ? (bailado = pedido ?? baile(bailado)[0]) : toca, segundos = que === bailado ? rato(que, pedido ? SIN_PRISA : dura) : dura
  return { que, veces: Math.max(1, Math.round((segundos * FPS) / DURA[que])) }
}
const partes = (que: Escena) => [`${que}E`, que, `${que}S`].filter(hay) // con su entrada y su salida
// Hecho en ese sitio, y en que columna acaba.
function numero({ que, veces }: Numero, sitio: number): [Paso[], number] {
  let en = sitio
  const hechas = partes(que).map(e => {
    const n = e === que ? veces : 1, paso = quieta(e, en, n)
    en += n * AVANZA[e].total
    return paso
  })
  return [hechas, en]
}

// Cuantas columnas ocupa a cada lado de la suya, contando lo que se desplaza: si no caben, el borde de la ventana la corta.
const anchos = new Map<Escena, readonly [izquierda: number, derecha: number]>()
export function ancho(que: Escena) {
  let es = anchos.get(que)
  if (!es) {
    let izquierda = MEDIA, derecha = MEDIA
    for (const e of partes(que))
      for (const [k, [, c, texto]] of VISTAS[e][1].entries()) {
        const x = AVANZA[e].columnas[k]!, de = c - LIENZO.antes
        izquierda = Math.max(izquierda, Math.max(MEDIA, -de) - x)
        derecha = Math.max(derecha, x + Math.max(MEDIA, de - 1 + Math.max(...texto.split('\n').map(l => [...l].length))))
      }
    anchos.set(que, (es = [izquierda, derecha]))
  }
  return es
}

const vuelve = (en: number) => (en - suya < 400 && azar(0, 1) < 0.4 ? volando(en) : viaje(en, suya, VUELTA))
// Lo de la proxima vez que salga se elige antes de buscarle sitio, que segun lo que ocupe cabe en unos o en otros.
let listo: { va: Numero; pedido: Escena | undefined } | undefined
export function prepara(pedido?: Escena) {
  if (!listo || listo.pedido !== pedido) listo = { va: elige(pedido ? ['baile', 0] : acto(hecho), pedido), pedido }
  return listo.va
}
export function sale(sitio: number, pedido?: Escena) {
  const [hechas, en] = numero(prepara(pedido), sitio)
  listo = undefined
  if (azar(0, 1) < 0.35) hechas.push(quieta('saludo', en))
  pon([...viaje(suya, sitio, IDA), ...hechas, ...vuelve(en)])
}

// Donde la han dejado: un baile o, si no se lo piden, cualquiera de sus numeros; mejor si cabe. Alli no tiene prisa: los bailes, mas rato.
const numeros = bolsa<Escena | 'baile', Acto>(() => [...deHoy().map(([e, s]): Acto => [e, e === 'baile' ? SIN_PRISA : s]), ['saludo', 0]])
export function actua(sitio: number, columnas: number, baila: boolean, pedido?: Escena) {
  const otro = () => elige(baila ? ['baile', SIN_PRISA] : numeros(hecho), pedido)
  const cabe = ({ que }: Numero) => sitio >= ancho(que)[0] && sitio + ancho(que)[1] < columnas
  let va = otro()
  for (let k = 0; k < 8 && !pedido && !cabe(va); k++) va = otro()
  pon(numero(va, sitio)[0])
}
// O un paseo por la raya, si cabe: va corriendo hacia la derecha, que es donde menos texto suele haber, o si no hacia la izquierda; hace alli lo que le toque y vuelve al mismo sitio.
export function pasea(sitio: number, columnas: number) {
  const hace = elige(acto(hecho)), [izquierda, derecha] = ancho(hace.que)
  for (const [va, vuelve, sobra] of [[A_LA_DERECHA, A_LA_IZQUIERDA, columnas - 1 - derecha - sitio], [A_LA_IZQUIERDA, A_LA_DERECHA, sitio - izquierda]] as const) {
    const pasos = [0, 1, 2].map(veces => [...va[0], ...Array<Escena>(veces).fill(va[1]), ...va[2]].reduce((n, e) => n + AVANZA[e].total, 0)).filter(d => Math.abs(d) <= sobra)
    if (!pasos.length) continue
    const corre = pasos.length > 1 ? pasos.slice(1) : pasos, alli = sitio + corre[Math.floor(azar(0, corre.length))]!, [hechas, en] = numero(hace, alli)
    pon([...viaje(sitio, alli, va), ...hechas, ...viaje(en, sitio, vuelve)])
    return true
  }
  return false
}
// Vuelve a su cajon por su pie. Si esta tan cerca que no le salen los pasos, no: tendra que ser en una nube.
export function aCasa(sitio: number) {
  const llega = sitio - suya >= 24
  if (llega) pon(vuelve(sitio))
  return llega
}
// Sale de una nube, haga lo que hiciera antes: asi no se nota el corte.
// Si estaba en otra parte (`de`), alli se esfuma antes.
export const aparece = (sitio: number, de = sitio) => pon([...(Math.abs(de - sitio) > MEDIA ? [quieta('humo', de)] : []), quieta('aparece', sitio)])
export const apareciendo = () => pasos.at(-1)?.escena === 'aparece'
export const nube = (sitio: number) => pon([quieta('humo', sitio)])
// Haciendo su numero, o saludando: en que columna. Ahi se la puede coger; corriendo o por el aire, no.
export const parada = () => (pasos[0] && (/^(comba|guitarra|marcha|bengalas|saludo|curiosear|aparece)/.test(pasos[0].escena) || esBaile(pasos[0].escena)) ? pasos[0].ve(j).x : undefined)

export function pon(p: Paso[]) {
  pasos = p
  j = 0
}

export const activa = () => pasos.length > 0
export const vaA = (e: Escena) => pasos.findIndex(p => p.escena === e) > 0 // si es lo que va a hacer, y aun no ha empezado

export function avanza() {
  if (pasos[0] && ++j >= pasos[0].tics) {
    pasos.shift()
    j = 0
  }
}

// Si se la ve en su sitio: antes de saltar, y ya metida del todo.
const dentro = (p: Paso | undefined) => !p || (p.escena === 'salir' ? j < salta : j >= (metida[p.escena] ?? Infinity))

// Si el cajon lo pinta la status line. Al salir y al volver lo hace un momento a la vez que esto, para que no parpadee.
const SALEN: Partial<Record<Escena, number>> = { salir: 0.1 * FPS, coger: 1 }, ENTRAN = new Set<Escena>(['volver', 'caer', 'alHueco'])
export function enCasa() {
  const v = va()
  return !v || v.k < (SALEN[v.escena] ?? 0) || (ENTRAN.has(v.escena) && v.k >= DURA[v.escena] - 0.25 * FPS)
}

// Deja lo que este haciendo: si esta fuera, desaparece en una nube. Dice si ya estaba en su sitio.
export function interrumpe() {
  const p = pasos[0], ya = dentro(p)
  pon(p && !ya ? [quieta('humo', p.ve(j).x)] : [])
  return ya
}

export function olvida() {
  pasos = []
}

export const va = (): Va | undefined => pasos[0]?.ve(j)

// Lo que se ve ahora en una ventana de ese tamano: donde y que texto. El suelo es la raya de encima del prompt.
export type Vista = { x: number; y: number; cursiva: boolean; texto: string }
export function vista(columnas: number, filas: number, dePie?: DePie): Vista | undefined {
  const v = va() ?? (dePie && { x: dePie.x, baja: piso(), corta: 'suelo' })
  if (!v) return undefined
  const [cursiva, imagenes]: readonly [0 | 1, Dibujo[]] = 'escena' in v ? VISTAS[v.escena] : LINEA[dePie!.gesto], [f, c, texto] = imagenes['escena' in v ? v.k : dePie!.i]!
  const x = v.x - LIENZO.antes + c, y = suelo(filas) - LIENZO.arriba + f + v.baja, pie = filas - 1 - LINEAS
  // Lo que se sale de la ventana, fuera; y lo que pasaria del suelo, que son las puntas de los pies, tambien.
  const hasta = Math.min(filas, v.corta === 'suelo' ? suelo(filas) + piso() : v.corta === 'hueco' ? filas - 1 : Infinity) - y
  const lineas = texto.split('\n').slice(Math.max(0, -y), Math.max(0, hasta)), arriba = Math.max(0, y)
  const caben = lineas.map((l, k) => {
    const [de, a] = v.corta === 'hueco' && arriba + k >= pie ? [HUECO, HUECO + COLUMNAS] : [0, columnas]
    if (x >= de && x + l.length <= a) return l
    const letras = [...l], sobra = Math.max(0, de - x)
    return ' '.repeat(Math.min(sobra, letras.length)) + letras.slice(sobra, Math.max(sobra, a - x)).join('')
  })
  const fuera = Math.max(0, -x) // por la izquierda ya son todo huecos
  return { x: x + fuera, y: arriba, cursiva: cursiva === 1, texto: caben.map(l => l.slice(fuera)).join('\n') }
}

// Lo mismo a tiras: los huecos no se dibujan, que borrarian lo que tuvieran debajo; menos los mas pequenos, que solo dejarian
// ver letras sueltas.
export type Tira = { x: number; y: number; largo: number; cursiva: boolean; texto: string }
export function tiras(columnas: number, filas: number, dePie?: DePie): Tira[] {
  const v = vista(columnas, filas, dePie), salen: Tira[] = []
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

// La fila de la raya de encima del prompt, cuando es de una linea.
export const suelo = (filas: number) => filas - 1 - LINEAS - LIENZO.prompt

export const sigue = (e: Esquina) => enSuSitio(ocupadas(e), suelo(e.filas))

// Hasta cuantas columnas de donde se pone llegan sus pies y su pelo, justo encima del prompt, en eso que va a hacer o en lo que haga antes y despues. De cada cosa se mira una vez.
const alcanzan = new Map<Escena, number>()
function llega(e: Escena) {
  let lejos = alcanzan.get(e)
  if (lejos === undefined) {
    lejos = 0
    for (const [k, [f, c, texto]] of VISTAS[e][1].entries()) {
      const fila = [...(texto.split('\n')[LIENZO.arriba - 1 - f] ?? '').trimEnd()], x = AVANZA[e].columnas[k]! + c - LIENZO.antes
      if (fila.length) lejos = Math.max(lejos, Math.abs(x + fila.findIndex(l => l !== ' ')), Math.abs(x + fila.length - 1))
    }
    alcanzan.set(e, lejos)
  }
  return lejos
}
const ALLI: readonly Escena[] = ['frenar', 'saludo', 'globosSube', 'humo', 'aparece']
export const alcance = (que: Escena) => Math.max(...[...ALLI, ...partes(que)].map(llega))

// La columna de la ventana en la que se pone, si se puede: donde menos texto tape y, de esas, a la que llegue sin estirar los pasos. Lo unico que iria por
// delante de ella son los avisos que salen justo encima del prompt, a la derecha; si no dejan sitio, a su izquierda. `pedido`: el baile que le han pedido.
export function busca(e: Esquina, columnas: number, pedido?: Escena): number | undefined {
  const ocupada = ocupadas(e), raya = suelo(e.filas)
  if (!enSuSitio(ocupada, raya) || e.quieta || !e.foco || columnas < 80 || raya < e.alcance) return undefined
  const cerca = ocupada.slice(raya - e.alcance, raya), aviso = ocupada[raya - 1]!, antes = columnas - e.columnas
  const { que } = prepara(pedido), [izquierda, derecha] = ancho(que), lejos = alcance(que)
  const tapa = (fila: boolean[], x: number, lado: number) => fila.slice(Math.max(0, x - lado), x + lado + 1).filter(Boolean).length
  const sitios: [number, number][] = [] // cuantas celdas tapa y en que columna
  for (let x = Math.max(MEDIA, izquierda - antes); x < e.columnas - derecha; x++) if (!tapa(aviso, x, lejos)) sitios.push([cerca.reduce((n, fila) => n + tapa(fila, x, MEDIA), 0), x])
  // Si el aviso llega hasta el borde de lo que se mira, no se sabe donde empieza.
  if (!sitios.length) return (aviso[0] ? Math.round(columnas / 2) : antes + aviso.indexOf(true)) - lejos - 1
  const menos = Math.min(...sitios.map(([n]) => n)), cuesta = (x: number) => Math.round(50 * esfuerzo(x)) // de 2 en 2 %, que menos no se nota
  const buenos = sitios.filter(([n]) => n === menos).map(([, x]) => antes + x), minimo = Math.min(...buenos.map(cuesta)), mejores = buenos.filter(x => cuesta(x) === minimo)
  return mejores[Math.floor(azar(0, mejores.length))]!
}
