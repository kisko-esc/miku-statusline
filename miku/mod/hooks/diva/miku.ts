// Que hace la diva en cada momento: lo mismo que la clasica (../miku.ts), a 30 imagenes por segundo. Lo que cambia es como pasa de una cosa a
// otra: cada gesto tiene su entrada y sus salidas (cinta.ts), asi que lo deja en la primera que venga y no da un salto. Si hay prisa, porque la
// tocan o porque pasa algo, llega antes por el camino mas corto. Tambien la pueden coger con el raton y dejarla fuera de su cajon (mano.ts): alli hace lo mismo, de cuerpo
// entero y de pie en la raya. Corre donde se dibuja: en dibuja.tsx o, sin pantalla completa, en register.tsx.
import { azar, bolsa } from '../azar'
import { deHoy, hoy } from '../fechas'
import { NADA, type Hechos } from '../hechos'
import { deprisa, enRaya, entrada, FIN, hastaElFin, largo, sigue, vaUnaVez, vuelta } from './cinta'
import { COLUMNAS, DURA, FPS, LINEAS, type EnLinea, type Escena, type Gesto } from './frames'
import * as fuera from './fuera'
import * as mano from './mano'
import * as raton from './raton'

const MINIMO = 1.2 * FPS // imagenes que se ve un gesto como poco: Claude va muy deprisa y si no parpadearia
const RASTRO = 2 * FPS // y las que se recuerda una herramienta que ha durado menos que eso

// Lo que hace cuando no hay nada que hacer y cuantas vueltas le da, entre dos numeros: puede dejarlo a media vuelta. Duran lo que en la clasica.
type Cosa = [Gesto, number, number]
const OCIO: Cosa[] = [
  ['te', 2.5, 3.2], ['leer', 2.5, 4], ['jugar', 3.2, 5.6], ['musica', 4.2, 6.7], ['comer', 2.7, 4], ['peinar', 1, 1], ['estirar', 1, 1], ['bostezar', 1, 1],
  ['pompa', 1, 1], ['beso', 1, 1], ['foto', 1, 1], ['cristal', 1, 1], ['baile', 0.6, 1], ['baile', 0.6, 1],
]
// Y de pie en la raya: lo mismo y, en lugar del baile de su cajon, los de cuerpo entero y todo lo que hace cuando sale.
type Suelta = Cosa | ['fuera', number, number]
const OCIO_FUERA: Suelta[] = [...OCIO.filter(([g]) => g !== 'baile'), ...Array.from({ length: 9 }, (): Suelta => ['fuera', 1, 1])]
const SUYOS = new Set<string>(['reposo', 'dormir', 'asomar', 'mirar', 'caricia', 'cosquillas', 'navidad', 'uvas', 'brindis', 'cumple', ...OCIO.map(([g]) => g)])
// Lo que le provocan al tocarla. Se ve entero: el puntero sigue encima de ella y, si se pusiera a mirarlo, lo dejaria a medias.
const TOCADA = new Set<string>(['toque', 'cosquillas', 'caricia', 'enfado'])
const SUENO = 8 * 60 * FPS // imagenes sin nada que hacer para que le entre sueno
const PASEO = 25 * FPS // y para que le de por salir
const DUDA = 2 * FPS // lo que aguanta esa orden si Claude trabaja: mientras atiende el propio /miku, tambien dice que trabaja
const SUSTO = Math.round(0.16 * FPS) // en que imagen del toque esta en el aire
const TAPADA = 4 // imagenes que tarda la nube en taparla: hasta entonces no asoma en su cajon, que estaria en dos sitios a la vez

// Cuanta prisa tiene por dejar lo que hace: imagenes por tic y en cuantos tics llega como mucho a donde ya puede cambiar.
const RATON = { ritmo: 2, tope: 13 } // se acercan a ella
const TOQUE = { ritmo: 2, tope: 9 } // la tocan: en el decimo tic, a los 0,33 s, ya esta el susto
const COGE = { ritmo: 3, tope: 4 } // se la llevan
type Prisa = '' | 'algo' | 'raton' | 'toque' | 'mano'
const MANDA: Prisa[] = ['', 'algo', 'raton', 'toque', 'mano'] // de menos a mas

// Lo que hace Claude.
let t = 0 // imagenes desde que se cargo
let h: Hechos = NADA
const van = { suceso: 0, ultimo: 0, recoge: 0, escribe: 0, casa: 0 } // el numero de lo ultimo que ya sabe
let desdeModo = 0
let ultima: { gesto: Gesto; hasta: number } | undefined

// Lo que hace ella.
type Hace = Gesto | 'fuera' | 'mano'
let gesto: Hace = 'reposo', i = 0
let visto = 0 // imagenes que lleva con el gesto
let camino: number[] = [], deja = false, con: Prisa = '' // si tiene prisa, las imagenes que va a ver; si despues lo deja; y cuanta
let reaccion: Gesto | undefined // la que esta por salir

// Y lo que se le ocurre cuando no hay nada que hacer.
let ociosa = false, desde = 0 // imagen en la que se quedo sin nada que hacer
let idea: Gesto = 'reposo', dura = 0, hasta = 0 // que hace, durante cuantas imagenes y en cual lo deja
let encargo: Gesto | undefined // lo que le han pedido con /miku
let pedido: Escena | undefined // y si es un baile en concreto, cual: ese lo hace de cuerpo entero
let hecho: Gesto | 'fuera' | undefined // lo ultimo, sin contar los descansos
let sueno = false
let paseo: (() => void) | undefined // esta a punto de salir de su cajon, o ya ha salido
let mandada = false, orden = 0 // la han mandado de paseo, y en que imagen
let enPie = false, estrena = false // esta fuera, de pie en la raya, donde la han dejado; y si acaban de dejarla: lo primero, un baile
let deViaje = false // y si lo que hace es un paseo por la raya
let aCasa = false // que vuelva a su cajon
const tiene = (h = hoy()) => {
  sueno = t - desde > (h.noche ? SUENO / 2 : SUENO)
  return deHoy(h)
}
const ocio = bolsa<Gesto, Cosa>(() => [...OCIO, ...tiene()]), ocioFuera = bolsa<Gesto | 'fuera', Suelta>(() => [...OCIO_FUERA, ...tiene()])

export const imagen = () => ({ gesto, i, enPie })
// De pie en la raya, que se ve de ella; si no esta ahi, o hace algo de lo que lleva fuera.ts, nada.
export const dePie = (): fuera.DePie | undefined => {
  const x = mano.sitio()
  if (!enPie || x === undefined || gesto === 'fuera') return undefined
  return gesto === 'mano' ? { gesto: 'reposo', i: 0, x } : { gesto: gesto as EnLinea, i, x }
}
// En que columna se la puede tocar y coger, si esta fuera y quieta en un sitio.
export const asa = () => (gesto === 'mano' ? undefined : gesto === 'fuera' ? fuera.parada() : enPie ? mano.sitio() : undefined)

const seRepite = (g: Hace) => g !== 'fuera' && g !== 'mano' && g !== 'mirar' && !vaUnaVez(g)

// Cambia de sitio: a la raya o a su cajon. Lo que hiciera se queda alli: despues hay que ponerla a hacer algo.
function quedaEn(raya: boolean) {
  enPie = raya
  enRaya(raya)
}

// Lo ultimo que se sabe de la sesion.
export function sabe(ahora: Hechos) {
  const antes = h
  h = ahora
  if (h.modo !== antes.modo) desdeModo = t
  if (antes.turno && !h.turno) ultima = undefined
  if (h.ultimo[0] > van.ultimo) {
    van.ultimo = h.ultimo[0]
    if (h.turno) ultima = { gesto: h.ultimo[1], hasta: t + RASTRO }
  }
  if (h.suceso[0] > van.suceso) {
    van.suceso = h.suceso[0]
    const que = h.suceso[1]
    if (que === 'salir') {
      pedido = h.baila && h.baila in DURA ? (h.baila as Escena) : undefined
      if (pedido && enPie) encargo = 'baile'
      else if (pedido && gesto === 'fuera' && fuera.vaA(pedido)) pedido = undefined // se lo han dicho dos veces, y ya iba
      else {
        mandada = true
        orden = t
      }
    } else if (que && seRepite(que)) encargo = que
    else if (que) reacciona(que)
  }
  if (h.recoge[0] > van.recoge) {
    van.recoge = h.recoge[0]
    recoge(h.recoge[1])
  }
  if (h.escribe[0] > van.escribe) {
    van.escribe = h.escribe[0]
    raton.escribe(h.escribe[1])
  }
  if ((h.casa ?? 0) > van.casa) {
    van.casa = h.casa!
    aCasa = mano.sitio() !== undefined
    mandada = false // y a lo que le hubieran pedido y aun no haya salido, ya no va
    pedido = undefined
  }
}

// Le toca a otra cosa. El tiempo cuenta desde que empieza, que antes tiene que acabar con lo de ahora.
function piensa(g: Gesto, veces = 1) {
  idea = g
  if (g !== 'reposo') hecho = g
  dura = g === 'reposo' ? azar(3, 6) * FPS : seRepite(g) ? entrada(g) + Math.round(veces * vuelta(g)) : largo(g)
  hasta = gesto === g ? t + dura : Infinity
}

function pasaElRato(): Hace {
  if (!ociosa) {
    ociosa = true
    desde = t
    piensa('reposo')
  }
  if (paseo) return 'fuera'
  if (enPie && (mandada || encargo === 'baile' || (estrena && t >= hasta))) return actua(encargo === 'baile' || (estrena && !mandada), mandada)
  if (encargo) {
    piensa(encargo, encargo === 'baile' ? 2 : Math.ceil(((encargo === 'dormir' ? 60 : 9) * FPS) / largo(encargo)))
    encargo = undefined
  } else if (idea !== 'uvas' && t % FPS === 0 && hoy().uvas) piensa('uvas', 12) // esto no espera
  if (t >= hasta) {
    if (idea === 'dormir') piensa('estirar')
    else if (idea !== 'reposo') piensa('reposo')
    else {
      const [g, de, a] = enPie ? ocioFuera(hecho) : ocio(hecho === 'fuera' ? undefined : hecho), dormida = sueno
      sueno = false
      if (dormida) piensa('dormir', azar(27, 54))
      else if (g === 'fuera') return actua()
      else piensa(g, azar(de, a))
    }
  }
  return idea
}

// De cuerpo entero, donde la han dejado: un baile, u otra de las cosas que hace cuando sale. Si la mandan de paseo, se va a hacerla a otro sitio de la raya y vuelve.
// Lo que le han pedido no esta hecho hasta que empieza: mientras acaba con lo de antes puede cruzarse otra cosa.
function actua(baila = false, pasea = false): Hace {
  paseo = () => {
    const cual = pedido
    mandada = estrena = false
    pedido = undefined
    if (encargo === 'baile') encargo = undefined
    hecho = 'fuera'
    deViaje = pasea && !baila && fuera.pasea(mano.sitio()!, h.ancho)
    if (!deViaje) fuera.actua(mano.sitio()!, h.ancho || Infinity, baila, cual)
  }
  return 'fuera'
}

// Si es buen momento para salir de paseo: despierta, reposando y tras un rato sin nada que hacer; o si se lo han pedido.
export const libre = () => ociosa && !paseo && !reaccion && !mano.suelta() && (mandada || (gesto === 'reposo' && idea === 'reposo' && t - desde >= PASEO))
export const laMandan = () => mandada
export const lePiden = () => pedido // que baile, si es que va a salir para eso

// Como en `actua`: lo que le han pedido no esta hecho hasta que sale, que mientras acaba con lo de antes puede cruzarse otra cosa.
export function pasea(sitio: number) {
  paseo = () => {
    const cual = pedido
    mandada = false
    pedido = undefined
    fuera.sale(sitio, cual)
  }
}
// No puede salir. Si era para un baile, al menos baila en su cajon.
export function noPasea() {
  mandada = false
  if (enPie || !pedido) return
  pedido = undefined
  encargo = 'baile'
}
export const pasear = () => paseo !== undefined // va a salir o ya ha salido

// A su cajon: en una nube o, si ya no se la puede ver donde estaba, de golpe. Si la han dejado en la raya es que la quieren ahi: solo se va si no se la ve, y mientras no se la vea.
export function recoge(deGolpe = false) {
  if (!deGolpe && enPie) return
  paseo = undefined
  if (!deGolpe) return
  mano.esconde()
  fuera.olvida()
  if (gesto !== 'fuera' && gesto !== 'mano' && !enPie) return
  quedaEn(false)
  pone('asomar')
}

// De la raya a su cajon: por su pie o, si esta muy cerca, en una nube.
function vuelve() {
  const x = fuera.va()?.x ?? mano.sitio()!, anda = gesto !== 'fuera' || !fuera.activa()
  aCasa = false
  mano.vuelve()
  quedaEn(false)
  paseo = calla
  if (anda && fuera.aCasa(x)) return
  paseo = undefined
  fuera.nube(x)
  seAsoma()
}
// De la nube a su cajon.
function seAsoma() {
  pone('asomar')
  camino = Array<number>(TAPADA).fill(0)
}
const calla = () => {}

function toca(): Hace {
  if (aCasa) {
    if (enPie) return (paseo = vuelve), 'fuera'
    aCasa = false
    mano.pon(undefined)
  }
  const mimo = raton.quiere(), trabajo = ocupada(), atiende = gesto !== 'fuera' || (enPie && mimo?.gesto === 'caricia')
  // Si la tocan, da igual lo que este haciendo; lo que escribe la persona solo lo mira si no tiene nada mejor. Un baile no lo deja por mirar, pero por una caricia si.
  if (mimo && atiende && (!mimo.lee || !trabajo)) return mimo.gesto
  if (!trabajo) return pasaElRato()
  ociosa = false
  if (t - orden > DUDA && !pedido) mandada = false // un baile que ha elegido la persona, en cambio, lo hace cuando acabe
  paseo = undefined
  return trabajo
}

function ocupada(): Gesto | undefined {
  if (h.espera) return h.espera
  if (h.compacta) return 'compactar'
  if (h.turno) {
    const uso = h.usos.at(-1) ?? (ultima && t < ultima.hasta ? ultima.gesto : undefined)
    if (uso) return uso
    if (h.modo === 'responding') return 'cantar'
    // Escribir lo que va a hacer: si es largo, es que esta escribiendo un archivo.
    if (h.modo === 'tool-input' && t - desdeModo > FPS) return 'editar'
    if (h.modo.startsWith('tool') && seRepite(gesto) && !SUYOS.has(gesto)) return gesto as Gesto
    return 'pensar'
  }
  return h.agentes ? 'dirigir' : undefined
}

function pone(g: Hace) {
  if (g === 'mano') mano.empieza((gesto === 'fuera' ? (fuera.parada() ?? fuera.va()?.x) : enPie ? mano.sitio() : undefined) ?? fuera.suya, !enPie && gesto !== 'fuera')
  gesto = g
  if (g === 'mirar') raton.empieza()
  i = g === 'mirar' ? raton.imagen() : 0
  visto = 0
  camino = []
  deja = false
  con = ''
  if (g === reaccion) reaccion = undefined
  if (g === idea) hasta = t + dura
  if (g === 'fuera') paseo?.()
  else deViaje = false
}

// Cuanta prisa hay por pasar a `quiere`. Lo que hacia por pasar el rato lo deja en el momento; y todo, si le hacen caso. Si la han tocado, solo si la
// vuelven a tocar.
function prisa(quiere: Hace): Prisa {
  if (quiere === 'mano') return 'mano'
  if (reaccion && TOCADA.has(reaccion)) return 'toque'
  if (TOCADA.has(gesto) || gesto === 'asomar') return ''
  if (quiere === 'caricia' || quiere === 'cosquillas' || quiere === 'mirar') return 'raton'
  return reaccion || (SUYOS.has(gesto) && quiere !== idea) || (seRepite(gesto) && h.espera) ? 'algo' : ''
}

// Con prisa, a donde y a que paso. Si solo pasa algo, un gesto que se repite espera a la salida que viene, el doble de deprisa; y uno que va una vez lo
// acaba o lo deshace, lo que este mas cerca.
function corre(g: Gesto, cuanta: Prisa) {
  con = cuanta
  deja = true
  if (cuanta !== 'algo') {
    const { ritmo, tope } = cuanta === 'mano' ? COGE : cuanta === 'toque' ? TOQUE : RATON
    camino = deprisa(hastaElFin(g, i), ritmo, tope)
  } else if (vaUnaVez(g)) camino = deprisa(hastaElFin(g, i), 3, Infinity)
  else {
    const van: number[] = []
    for (let k = sigue(g, i, true); k !== FIN && k < largo(g); k = sigue(g, k, true)) van.push(k)
    camino = deprisa(van, van.length > 6 ? 2 : 1, Infinity)
    deja = false // y la salida, a su paso
  }
}

// Pasa a la imagen siguiente.
export function avanza() {
  t += 1
  visto += 1
  raton.avanza()
  if (gesto === 'mano') {
    if (mano.quiere()) return
    // La han soltado, y ya ha caido: donde sea, empieza por descansar.
    quedaEn(mano.sitio() !== undefined)
    estrena = enPie
    piensa('reposo')
    if (enPie) dura = FPS
    return pone('reposo')
  }
  // Donde la dejaron ya no se la puede ver, porque se ha abierto algo o han subido a leer: se va a su cajon hasta que se pueda.
  if (enPie && !mano.seVe()) {
    paseo = undefined
    fuera.olvida()
    quedaEn(false)
    return pone('asomar')
  }
  if (!enPie && mano.seVe() && gesto !== 'fuera' && !mano.quiere()) {
    quedaEn(true)
    fuera.aparece(mano.sitio()!)
    return pone('fuera')
  }
  const quiere: Hace = mano.quiere() ? 'mano' : (reaccion ?? toca())
  if (gesto === 'fuera' && quiere === 'mano') {
    paseo = undefined
    return pone('mano')
  }
  if (gesto === 'fuera' && enPie) {
    if (aCasa) return vuelve()
    if (!fuera.activa()) {
      paseo = undefined
      piensa('reposo')
      return pone(quiere === 'fuera' ? 'reposo' : quiere)
    }
    // Hay otra cosa que hacer, o la mandan de paseo: deja el baile, y de una nube sale ya de pie. Si estaba en otra parte de la raya, donde la dejaron; o alli mismo,
    // si es que la han tocado.
    if (deViaje) mandada = false // ya esta en ello
    if ((quiere !== 'fuera' || mandada) && !fuera.apareciendo()) {
      const { x } = fuera.va()!
      paseo = undefined
      deViaje = false
      if (TOCADA.has(quiere)) mano.pon(x)
      fuera.aparece(mano.sitio()!, x)
    }
    return
  }
  if (mano.perdida()) return recoge(true)
  if (gesto === 'fuera') {
    if (quiere !== 'fuera' || mandada) {
      // Hay algo que hacer, o le piden otra cosa y tiene que volver a salir: deja lo que estuviera haciendo y se asoma a su cajon.
      const dentro = fuera.interrumpe()
      paseo = undefined
      if (quiere === 'fuera') piensa('reposo')
      if (!dentro) seAsoma()
      else pone(quiere === 'fuera' ? 'reposo' : quiere)
    } else if (!fuera.activa()) {
      paseo = undefined
      piensa('reposo')
      pone('reposo')
    }
    return
  }
  if (gesto === 'mirar') {
    // Antes de hacer otra cosa vuelve a ponerse de frente; si la tocan, en un momento.
    if (quiere !== 'mirar') raton.deVuelta(quiere === 'mano' ? COGE.tope : prisa(quiere) === 'toque' ? TOQUE.tope - 3 : 0)
    if (quiere !== 'mirar' && raton.deFrente()) pone(quiere)
    else i = raton.imagen()
    return
  }
  const cambia = quiere !== gesto, cuanta = cambia ? prisa(quiere) : ''
  if (!cambia && !camino.length) con = '' // ha cambiado de idea
  if (MANDA.indexOf(cuanta) > MANDA.indexOf(con)) corre(gesto, cuanta)
  if (camino.length) {
    i = camino.shift()!
    return
  }
  if (deja) return pone(quiere)
  const otra = sigue(gesto, i, cambia && (con !== '' || visto >= MINIMO || SUYOS.has(gesto) || TOCADA.has(gesto)))
  if (otra === FIN) pone(quiere)
  else i = otra
}

// El raton ha hecho algo: en su cajon o, si esta fuera, encima de ella. `p`: en que celda de la ventana; `donde`: en que pieza.
type Raton = { type: string; x: number; y: number }
export const ASA = { columnas: 11, filas: 13, antes: 5, arriba: 14 } as const // lo que ocupa de pie: columnas a su izquierda, y filas por encima de la raya
const CABEZA = 4 // las filas de arriba
export function tocan(e: Raton, p: mano.Punto, donde: string) {
  const enCajon = donde === mano.CAJON || donde === CUADRO, llama = (e: Raton) => {
    const que = raton.pasa(e, COLUMNAS, LINEAS)
    if (que) reacciona(que)
  }
  if (enCajon && gesto !== 'mano' && (enPie || gesto === 'fuera')) {
    // Su cajon esta vacio. Que pasen el raton por ahi le da igual; si pulsan, es que la llaman.
    if (e.type === 'down') enPie ? (aCasa = true) : llama(e)
    return
  }
  if (donde !== CUADRO && mano.raton(e.type, p, donde)) {
    raton.cogen()
    reaccion = undefined
  }
  if (mano.quiere()) return
  if (enCajon) return llama(e)
  // Fuera ocupa mas: como si fuera su cajon, con la cabeza en la mitad de arriba. En mitad de un baile espera a que suelten, por si es que se la llevan.
  const suyo = { type: e.type, x: ((e.x + 0.5) * COLUMNAS) / ASA.columnas - 0.5, y: (e.y < CABEZA ? (e.y + 0.5) / CABEZA : 1 + (e.y + 0.5 - CABEZA) / (ASA.filas - CABEZA)) * (LINEAS / 2) - 0.5 }
  if (gesto !== 'fuera' || (enPie && e.type !== 'down' && e.type !== 'up')) llama(suyo)
  else if (e.type === 'up') llama({ ...suyo, type: 'down' })
}
export const CUADRO = 'cuadro' // cuando sale encima de un cuadro que espera a la persona: de ahi no se la puede sacar

function reacciona(g: Gesto) {
  if (g !== gesto) {
    reaccion = g
    return
  }
  if (reaccion && TOCADA.has(reaccion)) reaccion = undefined
  if (g !== 'toque') return
  // Otro toque mientras le dura el anterior: se sobresalta otra vez, desde como este. Si ya casi habia acabado, lo empieza de nuevo.
  const acaba = hastaElFin('toque', i, false), vuelve = Array.from({ length: Math.max(0, i - SUSTO) }, (_, k) => i - 1 - k)
  camino = deprisa(acaba.length < vuelve.length ? [...acaba, 0] : vuelve, 3, 7)
  deja = false
  con = ''
}
