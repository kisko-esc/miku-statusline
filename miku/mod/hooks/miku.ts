// Que hace Miku en cada momento: si la persona le hace caso, a ella lo primero; cuando Claude trabaja, lo mismo que el; y cuando no
// hay nada que hacer, un poco de todo. Lo que pasa lo cuenta register.tsx (hechos.ts) y aqui se decide, 20 veces por segundo, que
// imagen toca. Corre donde se dibuja: a pantalla completa en dibuja.tsx, y si no en register.tsx.
import { azar, bolsa } from './azar'
import { deHoy, hoy } from './fechas'
import { CALMAS, ENTRADA, FPS, LARGO, UNA_VEZ, type Gesto } from './frames'
import * as fuera from './fuera'
import { NADA, type Hechos } from './hechos'
import { COLUMNAS, LINEAS } from './imagenes'
import * as raton from './raton'

const MINIMO = 1.2 * FPS // imagenes que se ve un gesto como poco: Claude va muy deprisa y si no parpadearia
const RASTRO = 2 * FPS // y las que se recuerda una herramienta que ha durado menos que eso

// Lo que hace cuando no hay nada que hacer y cuantas veces lo repite, entre dos numeros. El baile sale a trozos: cada uno
// va de un momento en que esta de frente y con los brazos bajados al siguiente. Entre una cosa y otra, reposa.
type Cosa = [Gesto, number, number]
const OCIO: Cosa[] = [
  ['te', 3, 4], ['leer', 3, 5], ['jugar', 4, 7], ['musica', 5, 8], ['comer', 4, 6], ['peinar', 1, 1], ['estirar', 1, 1], ['bostezar', 1, 1],
  ['pompa', 1, 1], ['beso', 1, 1], ['foto', 1, 1], ['cristal', 1, 1], ['baile', 1, 1], ['baile', 1, 1],
]
const SUYOS = new Set<string>(['reposo', 'dormir', 'asomar', 'mirar', 'caricia', 'cosquillas', 'navidad', 'uvas', 'brindis', 'cumple', ...OCIO.map(([g]) => g)])
// Lo que le provocan al tocarla. Se ve entero: el puntero sigue encima de ella y, si se pusiera a mirarlo, lo dejaria a medias.
const TOCADA = new Set<string>(['toque', 'cosquillas', 'caricia', 'enfado'])
const SUENO = 8 * 60 * FPS // imagenes sin nada que hacer para que le entre sueno
const PASEO = 25 * FPS // y para que le de por salir

// Lo que hace Claude.
let t = 0 // imagenes desde que se cargo
let h: Hechos = NADA
const van = { suceso: 0, ultimo: 0, recoge: 0, escribe: 0 } // el numero de lo ultimo que ya sabe
let desdeModo = 0
let ultima: { gesto: Gesto; hasta: number } | undefined

// Lo que hace ella.
type Hace = Gesto | 'fuera'
let gesto: Hace = 'reposo', i = 0
let visto = 0 // imagenes que lleva con el gesto
let sale = false // esta volviendo a quedarse quieta, para cambiar
let reaccion: Gesto | undefined // la que esta por salir

// Y lo que se le ocurre cuando no hay nada que hacer.
let ociosa = false, desde = 0 // imagen en la que se quedo sin nada que hacer
let idea: Gesto = 'reposo', dura = 0, hasta = 0 // que hace, durante cuantas imagenes y en cual lo deja
let encargo: Gesto | undefined // lo que le han pedido con /miku
let trozo = 0 // por que trozo del baile va
let hecho: Gesto | undefined // lo ultimo, sin contar los descansos
let sueno = false
let paseo: (() => void) | undefined // esta a punto de salir de su cajon, o ya ha salido
let mandada = false // la han mandado de paseo
const ocio = bolsa<Gesto, Cosa>(() => {
  const h = hoy()
  sueno = t - desde > (h.noche ? SUENO / 2 : SUENO)
  return [...OCIO, ...deHoy(h)]
})

export const imagen = () => ({ gesto, i })

const seRepite = (g: Hace) => g !== 'baile' && g !== 'fuera' && g !== 'mirar' && !UNA_VEZ.includes(g)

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
    if (que === 'salir') mandada = true
    else if (que && (que === 'baile' || seRepite(que))) encargo = que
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
}

// Le toca a otra cosa. El tiempo cuenta desde que empieza, que antes tiene que acabar con lo de ahora.
function piensa(g: Gesto, veces = 1, entero = false) {
  idea = g
  if (g !== 'reposo') hecho = g
  trozo = Math.floor(azar(0, CALMAS.length))
  dura =
    g === 'reposo' ? azar(3, 6) * FPS
    : g === 'baile' ? entero ? LARGO.baile : (CALMAS[trozo + 1] ?? LARGO.baile + CALMAS[0]!) - CALMAS[trozo]!
    : seRepite(g) ? ENTRADA + Math.round(veces) * (LARGO[g] - ENTRADA)
    : LARGO[g]
  hasta = gesto === g ? t + dura : Infinity
}

function pasaElRato(): Hace {
  if (!ociosa) {
    ociosa = true
    desde = t
    piensa('reposo')
  }
  if (paseo) return 'fuera'
  if (encargo) {
    piensa(encargo, Math.ceil(((encargo === 'dormir' ? 60 : 9) * FPS) / LARGO[encargo]), true)
    encargo = undefined
  } else if (idea !== 'uvas' && t % FPS === 0 && hoy().uvas) piensa('uvas', 12) // esto no espera
  if (t >= hasta) {
    if (idea === 'dormir') piensa('estirar')
    else if (idea !== 'reposo') piensa('reposo')
    else {
      const [g, de, a] = ocio(hecho)
      if (sueno) piensa('dormir', azar(40, 80))
      else piensa(g, azar(de, a))
      sueno = false
    }
  }
  return idea
}

// Si es buen momento para salir de paseo: despierta, reposando y tras un rato sin nada que hacer; o si se lo han pedido.
export const libre = () => ociosa && !paseo && !reaccion && (mandada || (gesto === 'reposo' && idea === 'reposo' && t - desde >= PASEO))
export const laMandan = () => mandada

export function pasea(sitio: number) {
  mandada = false
  paseo = () => fuera.sale(sitio)
}
export const noPasea = () => (mandada = false)
export const pasear = () => paseo !== undefined // va a salir o ya ha salido

// A su cajon: en una nube o, si ya no se la puede ver donde estaba, de golpe.
export function recoge(deGolpe = false) {
  paseo = undefined
  if (!deGolpe) return
  fuera.olvida()
  if (gesto === 'fuera') pone('asomar')
}

function toca(): Hace {
  const mimo = raton.quiere(), trabajo = ocupada()
  // Si la tocan, da igual lo que este haciendo; lo que escribe la persona solo lo mira si no tiene nada mejor.
  if (mimo && gesto !== 'fuera' && (!mimo.lee || !trabajo)) return mimo.gesto
  if (!trabajo) return pasaElRato()
  ociosa = mandada = false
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
  gesto = g
  if (g === 'mirar') raton.empieza()
  i = g === 'baile' ? CALMAS[trozo]! : g === 'mirar' ? raton.imagen() : 0
  visto = 0
  sale = false
  if (g === reaccion) reaccion = undefined
  if (g === idea) hasta = t + dura
  if (g === 'fuera') paseo?.()
}

// Pasa a la imagen siguiente.
export function avanza() {
  t += 1
  visto += 1
  raton.avanza()
  const quiere = reaccion ?? toca()
  // Lo que hacia por pasar el rato lo deja en el momento; y todo, si le hacen caso. Si la han tocado, solo si la vuelven a tocar.
  const otro = reaccion !== undefined && TOCADA.has(reaccion)
  const paso = otro ? 2 : 1 // para que el toque se note en el momento
  const deja = TOCADA.has(gesto) ? otro : otro || quiere === 'caricia' || quiere === 'cosquillas' || quiere === 'mirar' || (SUYOS.has(gesto) && (reaccion !== undefined || quiere !== idea))
  if (gesto === 'fuera') {
    if (quiere !== 'fuera') {
      // Hay algo que hacer: deja lo que estuviera haciendo y se asoma a su cajon.
      paseo = undefined
      pone(fuera.interrumpe() ? quiere : 'asomar')
    } else if (!fuera.activa()) {
      paseo = undefined
      piensa('reposo')
      pone('reposo')
    }
  } else if (gesto === 'baile') {
    if (quiere !== 'baile') pone(quiere)
    else i = (i + 1) % LARGO.baile
  } else if (gesto === 'mirar') {
    // Antes de hacer otra cosa vuelve a ponerse de frente, si no es una reaccion.
    if (quiere !== 'mirar') raton.deVuelta()
    if (quiere !== 'mirar' && (reaccion || raton.deFrente())) pone(quiere)
    else i = raton.imagen()
  } else if (!seRepite(gesto)) {
    if (reaccion && !otro && !SUYOS.has(gesto) && !TOCADA.has(gesto)) pone(reaccion)
    else {
      if (deja && gesto !== 'asomar') i = Math.max(i, LARGO[gesto] - ENTRADA - 1) // las ultimas son las de dejarlo
      if ((i += paso) >= LARGO[gesto]) pone(quiere)
    }
  } else if (sale && quiere !== gesto) {
    if ((i -= paso) < 0) pone(quiere)
  } else if (quiere !== gesto && (deja || (reaccion && !TOCADA.has(gesto)) || h.espera || visto >= MINIMO)) {
    // Se quita con las imagenes de entrar, al reves.
    sale = true
    i = Math.min(i, ENTRADA) - paso
    if (i < 0) pone(quiere)
  } else {
    sale = false
    if (++i >= LARGO[gesto]) i = ENTRADA
  }
}

// El raton ha hecho algo encima de su cajon. Si ha salido, solo le importa que pulsen: vuelve a ver que quieren.
export function tocan(e: { type: string; x: number; y: number }) {
  if (gesto === 'fuera' && (e.type === 'move' || e.type === 'enter')) return
  const que = raton.pasa(e, COLUMNAS, LINEAS)
  if (que) reacciona(que)
}

function reacciona(g: Gesto) {
  if (g !== gesto) {
    reaccion = g
    return
  }
  if (reaccion && TOCADA.has(reaccion)) reaccion = undefined
  // Otro toque mientras le dura el anterior: se sobresalta otra vez. Si ya estaba bajando las manos, las sube desde donde esten.
  if (g === 'toque') i = i >= LARGO.toque - ENTRADA ? LARGO.toque - 1 - i : Math.min(i, ENTRADA)
}
