// Cuando la cogen con el raton. La sacan de su cajon, o la levantan de donde este, y cuelga del puntero por una mano, columpiandose con lo que lo muevan (columpio.ts). Al soltarla
// cae con su peso. Si debajo tiene su hueco, se mete en el; si no, queda de pie en la raya de encima del prompt, y ahi sigue, con sus gestos y sus bailes, hasta que la vuelven a coger.
// Aqui se decide que escena toca y donde; la pinta fuera.ts, y lo que hace estando de pie lo decide miku.ts.
import type { Hechos } from '../hechos'
import { elige, lleva, VUELTA, type Cuerpo, type Imagen, type Mano } from './columpio'
import { AVANZA, BAJA, COLUMNAS, DURA, FPS, LIENZO, LINEAS, MANO, type Escena } from './frames'
import * as fuera from './fuera'
import { prompt } from './suelo'

export type Punto = { x: number; y: number } // una celda de la ventana
export const CAJON = 'cajon'
type Donde = string // la pieza en la que han pulsado: su cajon o, si esta fuera, la que lleva encima (asa.tsx), que puede haber mas de una

const { abs, max, min, round } = Math
const entre = (de: number, x: number, a: number) => max(de, min(a, x)), suave = (x: number) => ((x = entre(0, x, 1)), x * x * (3 - 2 * x)), mez = (a: number, b: number, w: number) => a + (b - a) * w

const BRAZO = LIENZO.arriba - MANO.fila // filas de la mano al suelo, cuando cuelga justo encima
const TOPE = MANO.balanceos.at(-1)! + 0.4 // grados: lo mas que se balancea
const MECE = MANO.balanceos.map((_, i) => `mece${i + 1}` as Escena)
const ASOMA = 5 // filas que puede tener las piernas dentro de su hueco, si la llevan justo encima
const HUECO = 7 // columnas: si la sueltan mas cerca que eso del suyo, cae dentro
const MEDIA = 6 // las que ocupa a cada lado
const LLEGA = MANO.bajan.cae.indexOf(MANO.quedan.cae) // imagenes que aun cae, en las que llegan al suelo
const IMPULSO = 12 // columnas que vuela como mucho, si la sueltan en marcha
// Al levantarla: a cuantas imagenes por tic, hasta cual no se mueve de donde estaba y en cual va ya con el puntero.
const LEVANTA = { coger: { ritmo: 1.5, quieta: 4, llega: 12 }, alzar: { ritmo: 1.4, quieta: 6, llega: 13 } } as const

let t = 0
let filas = 0, ancho = 0, leyendo = false // de la ventana, columnas de la conversacion y si la persona ha subido por ella
let pulsan: { donde: Donde; de: Punto } | undefined, vive = 0 // tienen el boton pulsado encima de ella, y cuando se supo por ultima vez de esa pieza
let puntero: Punto = { x: 0, y: 0 }, antes = 0 // donde esta, y en que fila estaba en la imagen anterior
let calienta = 0 // hasta cuando se piden las piezas por si acaso, despues de un toque
let arrastra = false // se la llevan: desde que se nota hasta que acaba de caer
let desde: { x: number; enCajon: boolean } | undefined, pedida = 0 // ya ha dejado lo que hacia y esta en ese sitio, esperando a que esten las piezas; y desde cuando
let fase: '' | 'sube' | 'cuelga' | 'cae' = ''
let k = 0 // por que imagen va al levantarla
let aparta = 0 // columnas del puntero a su mano: la cogen de cualquier parte, y poco a poco va a la mano
const mano: Mano = { x: 0, vx: 0, fila: 0, vf: 0 }, cuerpo: Cuerpo = { an: 0, va: 0 }
let va = 0 // a que fila va la mano
let imagen: Imagen = [-1, 0]
let ve: fuera.Va
let puesta: number | undefined // la columna en la que la han dejado, de pie en la raya
let falta = 0, tapada = false // imagenes que lleva sin poder verse alli; y si por eso esta en su cajon, hasta que se pueda
let deVuelta = false // va de la raya a su cajon por su pie, o en una nube
let fallos = 0

export const quiere = () => arrastra
export const llevada = () => fase === 'sube' || fase === 'cuelga'
export const sitio = () => puesta
export const seVe = () => puesta !== undefined && !tapada
export const suelta = () => arrastra || puesta !== undefined || deVuelta // no esta en su cajon, y no es que haya salido de paseo
export const perdida = () => deVuelta && falta > 3 // volvia, y ya no se la ve
export const cuantosFallos = () => fallos
// Lo que hace falta para dibujarla fuera, desde que pulsan: tarda un momento en llegar.
export const pide = () => (pulsan || arrastra || puesta !== undefined || deVuelta || t < calienta ? 'fuera' : '')

const raya = () => fuera.suelo(filas) + fuera.piso()
const cabe = () => prompt.crece !== undefined && raya() > BRAZO && ancho > 4 * MEDIA + HUECO && !leyendo
const dentro = (x: number) => entre(MEDIA, x, ancho - MEDIA - 1)

// La pieza en la que pulsan dice cada poco que sigue ahi: si desaparece, nadie avisara de que han soltado el boton.
export function late(donde: Donde) {
  if (pulsan?.donde === donde) vive = t
}

// El boton del raton, en esa celda de la ventana. Dice si ha empezado a llevarsela: hasta entonces puede ser un toque.
export function raton(tipo: string, p: Punto, donde: Donde): boolean {
  if (tipo === 'down') {
    if (arrastra) return false
    pulsan = { donde, de: p }
    puntero = p
    vive = t
    return false
  }
  if (pulsan?.donde !== donde) return false
  if (tipo === 'up') abre()
  if (tipo !== 'move' && tipo !== 'up') return false
  puntero = p
  if (arrastra || !pulsan || !cabe()) return false
  // Del cajon, cuando sale el puntero; de fuera, que ella es mas grande, cuando se mueve un poco.
  const { de } = pulsan
  arrastra = donde === CAJON ? p.y < filas - 1 - LINEAS || p.x < fuera.HUECO - 1 || p.x > fuera.HUECO + COLUMNAS : abs(p.y - de.y) >= 2 || abs(p.x - de.x) >= 3
  return arrastra
}

function abre() {
  if (pulsan) calienta = t + 2 * FPS
  pulsan = undefined
}

// Ya ha dejado lo que hacia: la pueden levantar de esa columna, de la raya o de su cajon.
export function empieza(x: number, enCajon: boolean) {
  desde = { x, enCajon }
  pedida = t
}

// Que se quede ahi, de pie; o que ya no este en ningun sitio.
export function pon(x: number | undefined) {
  puesta = x
  falta = 0
  tapada = false
}

// Se va de ahi a su cajon: hasta que llegue hay que seguir dibujandola fuera.
export function vuelve() {
  pon(undefined)
  deVuelta = true
}

// Ya no se la puede ver: si la llevaban, se queda donde estuviera; y no vuelve a salir hasta que se pueda.
export function esconde() {
  if (llevada()) puesta = abs(mano.x - fuera.suya) <= HUECO ? undefined : dentro(round(mano.x))
  if (fase) fuera.olvida()
  abre()
  fase = ''
  arrastra = deVuelta = false
  desde = undefined
  tapada = puesta !== undefined
  falta = 0
}

// Lo mas abajo que la pueden llevar: con los pies en la raya o, encima de su hueco, un poco metida.
const fondo = (x: number) => mez(fuera.piso(), ASOMA, entre(0, (6 - abs(x - fuera.suya)) / 3, 1))
const filaDe = (baja: number) => fuera.suelo(filas) - BRAZO + baja, bajaDe = (fila: number) => fila - filaDe(0)

function mira(escena: Escena, k: number, x: number, baja: number) {
  baja = min(baja, max(fuera.piso(), Math.floor(fondo(x))))
  ve = { escena, k, x, baja, corta: baja > fuera.piso() ? 'hueco' : 'suelo' }
}

function levanta({ x, enCajon }: { x: number; enCajon: boolean }) {
  fase = 'sube'
  k = 0
  Object.assign(mano, { x, vx: 0, fila: filaDe(fondo(enCajon ? fuera.suya : x)), vf: 0 })
  Object.assign(cuerpo, { an: 0, va: 0 })
  va = mano.fila
  imagen = [-1, 0]
  aparta = x - puntero.x
  antes = puntero.y
  const escena = enCajon ? 'coger' : 'alzar', de = enCajon ? MANO.alto : fuera.piso()
  ve = { escena, k: 0, x, baja: de, corta: enCajon ? 'hueco' : 'suelo' }
  fuera.pon([{ escena, tics: Infinity, ve: () => ve }])
}

// La mano va al puntero. Como la cogen por cualquier sitio, o el suelo no deja que baje hasta el, el puntero puede estar por debajo de la mano: al subir ella va mas despacio y
// asi la alcanza, y con el puntero quieto se escurre hasta colgar de el. Si es el puntero el que esta por encima, va con el.
function sigue() {
  const baja = puntero.y - antes
  antes = puntero.y
  va += baja < 0 ? 0.35 * baja : baja
  va = puntero.y > va ? va + 0.045 * (puntero.y - va) : puntero.y
  va = entre(1, va, filaDe(fondo(mano.x)))
  aparta *= 0.87
  lleva(mano, cuerpo, dentro(puntero.x + aparta), va, TOPE)
}

// Lo que cae en esos tics, y lo que tarda en caer esas filas.
const cayo = (tics: number) => MANO.peso * tics * tics, tarda = (cuantas: number) => Math.sqrt(max(0, cuantas) / MANO.peso)
// La parte de una fila que ya va en el dibujo.
const sobra = (e: Escena, k: number) => (MANO.bajan[(e.startsWith('suelta') ? 'suelta' : e) as keyof typeof MANO.bajan]?.[k] ?? 0) - (BAJA[e]?.filas[k] ?? 0)

// Por donde se suelta: en la vertical o en la punta del balanceo, lo que coja mas cerca, que es donde empieza alguna de las escenas de soltarla.
function comoSeSuelta(baja: boolean): [Escena, Imagen[]] {
  const [b, i] = imagen, desvia = (e: Escena) => (e in MANO.suelta ? MANO.suelta[e as keyof typeof MANO.suelta] : 0)
  if (b < 0) return [baja ? 'posa' : 'suelta', []]
  const grados = MANO.balanceos[b]!, puntas = Object.keys(MANO.suelta).filter(e => desvia(e as Escena)) as Escena[]
  const caben: [Escena, number][] = [[baja ? 'posa' : 'suelta', 0], [baja ? 'posa' : 'suelta', VUELTA / 2], ...(baja ? [] : puntas.map((e): [Escena, number] => [e, Math.floor(((desvia(e) > 0 ? 1 : 3) * VUELTA) / 4)]))]
  const cuesta = ([e, k]: [Escena, number]) => ((k - i + VUELTA) % VUELTA) / 5 + abs(abs(desvia(e)) - (k % (VUELTA / 2) ? grados : 0)) / 3
  const [e, fin] = caben.reduce((x, y) => (cuesta(y) < cuesta(x) ? y : x)), faltan = (fin - i + VUELTA) % VUELTA, tics = Math.ceil(faltan / 5)
  return [e, Array.from({ length: tics }, (_, n): Imagen => [b, (i + round((faltan * (n + 1)) / tics)) % VUELTA])]
}

// La sueltan: todo lo que se vera hasta que vuelva a estar de pie, o en su cajon.
function cae() {
  fase = 'cae'
  const de = ve.baja, x0 = ve.x, piso = fuera.piso(), poco = piso - de < 5
  const cerca = abs(dentro(x0 + round(entre(-IMPULSO, mano.vx * tarda(piso - de), IMPULSO))) - fuera.suya) <= HUECO || abs(puntero.x - fuera.suya) <= HUECO - 1
  const [e, camino] = comoSeSuelta(poco && !cerca), anda = AVANZA[e].total
  const van: fuera.Va[] = camino.map(([b, i]) => ({ ...ve, escena: MECE[b]!, k: i }))
  const echa = (escena: Escena, k: number, x: number, baja: number, corta: fuera.Va['corta']) => van.push({ escena, k, x: round(x), baja: round(baja), corta })
  // La mano que se abre, y despues lo que quede de caida; en menos tics si no hay para tanto.
  const enElAire = (n: number, tics: number): [Escena, number] => (tics < DURA[e] ? [e, min(DURA[e] - 1, round((n * DURA[e]) / tics))] : n < DURA[e] ? [e, n] : ['cayendo', (n - DURA[e]) % DURA.cayendo])
  const suX = (escena: Escena, k: number) => x0 + (escena === e ? AVANZA[e].columnas[k]! : anda)
  if (cerca) {
    puesta = undefined
    const { hondo } = MANO, tics = max(5, round(tarda(hondo[0]! - de))), tuerce = fuera.suya - x0 - anda
    for (let n = 0; n < tics; n++) {
      const [escena, k] = enElAire(n, tics)
      echa(escena, k, suX(escena, k) + tuerce * suave(n / tics), de + cayo(n) - sobra(escena, k), 'hueco')
    }
    // Ya va cayendo mas o menos deprisa: de lo que se la ve entrar, por donde vaya.
    let i = 0
    for (let n = tics; i < DURA.alHueco; n++) {
      const abajo = de + cayo(n) + 0.3
      while (i < hondo.length && (hondo[i + 1] ?? hondo.at(-1)! + 1.5) <= abajo) i++
      echa('alHueco', i, fuera.suya, 0, 'hueco')
      if (i >= hondo.length) i++
    }
  } else {
    const alto = piso - de, tics = max(poco ? MANO.toca : 0, round(tarda(alto))), final: Escena = poco ? 'posa' : alto < 13 ? 'cae' : 'caeAlto', aire = poco ? tics : tics - LLEGA
    const vuela = entre(-IMPULSO, mano.vx * tics, IMPULSO), fin = dentro(round(x0 + anda + vuela)), tuerce = fin - x0 - anda
    puesta = fin
    for (let n = 0; n < tics + DURA[final] - (poco ? MANO.toca : LLEGA); n++) {
      const [escena, k]: [Escena, number] = poco ? ['posa', n < tics ? Math.floor((n * MANO.toca) / tics) : MANO.toca + n - tics] : n < aire ? enElAire(n, aire) : [final, n - aire]
      const llega = min(1, n / tics)
      echa(escena, k, suX(escena, k) + tuerce * llega, n < tics ? de + alto * llega * llega - sobra(escena, k) : piso, 'suelo')
    }
  }
  fuera.pon([{ escena: e, tics: van.length, ve: n => van[n]! }])
}

// Una imagen mas. `estan`: si estan puestas las piezas en las que se la dibuja fuera.
export function avanza(h: Hechos, estan: boolean) {
  t += 1
  ;[, filas] = h.ventana
  ancho = h.ancho
  leyendo = h.leyendo
  if (pulsan && t - vive > FPS) abre()
  if (puesta !== undefined) puesta = dentro(puesta)
  if (fase === 'cae') {
    if (fuera.activa()) return
    fase = ''
    arrastra = false
    desde = undefined
  } else if (fase) {
    if (!estan && ++falta > 3) return esconde()
    if (estan) falta = 0
    sigue()
    if (fase === 'cuelga') {
      imagen = elige(cuerpo, MANO.balanceos, imagen)
      mira(imagen[0] < 0 ? 'colgada' : MECE[imagen[0]]!, imagen[1] % (imagen[0] < 0 ? DURA.colgada : VUELTA), round(mano.x), round(bajaDe(mano.fila)))
      if (!pulsan) cae()
      return
    }
    const escena = desde!.enCajon ? 'coger' : 'alzar', { ritmo, quieta, llega } = LEVANTA[escena], de = desde!.enCajon ? MANO.alto : fuera.piso()
    k += ritmo
    const w = suave((k - quieta) / (llega - quieta)), baja = round(mez(de, bajaDe(mano.fila), w))
    ve = { escena, k: min(DURA[escena] - 1, Math.floor(k)), x: round(mez(desde!.x, mano.x, w)), baja, corta: baja > fuera.piso() ? 'hueco' : 'suelo' }
    if (k >= DURA[escena]) {
      fase = 'cuelga'
      Object.assign(cuerpo, { an: 0, va: 0 })
    }
  } else if (arrastra) {
    if (!desde) return
    if (estan && cabe()) levanta(desde)
    else if (t - pedida > 1.5 * FPS) {
      // No llegan las piezas: ahora no se puede.
      fallos += 1
      arrastra = false
      desde = undefined
      abre()
    }
  } else if (deVuelta) {
    deVuelta = fuera.activa()
    falta = estan && !leyendo ? 0 : falta + 1
  } else if (puesta !== undefined) {
    const puede = estan && cabe()
    falta = puede === tapada ? falta + 1 : 0
    if (falta > (tapada ? 8 : 3)) {
      tapada = !tapada
      falta = 0
    }
  }
}
