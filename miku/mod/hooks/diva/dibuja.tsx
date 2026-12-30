// Dibuja a la diva a pantalla completa, sin pasar por el resto de Claude, como la clasica (../dibuja.tsx): una pieza en cada sitio en el que hace
// falta (su cajon, encima de un cuadro que espera a la persona y, cuando sale, las tres que cubren la ventana), y todas la misma Miku.
// La diferencia es el reloj, que da para 30 imagenes por segundo.
import type { ClientModule } from 'claude-code'
import { siembra } from '../azar'
import { NADA, type Dice, type Hechos } from '../hechos'
import { cuadro } from './cajon'
import { FPS, LINEAS } from './frames'
import * as fuera from './fuera'
import { hora } from './hora'
import { LINEA } from './lineas'
import * as mano from './mano'
import * as miku from './miku'
import * as paseo from './paseo'
import * as raton from './raton'
import { prompt } from './suelo'
import { VISTAS } from './vistas'

fuera.trae(VISTAS, LINEA)

// Las dos primeras llevan lo que se sabe de la sesion; las otras, en que fila de la ventana empiezan y cuantas tienen. La que va por delante de la conversacion cuelga de una de
// sus filas, y mientras se cambia de una a otra hay dos.
type Props = { pieza: 'caja' | 'cuadro'; hechos: Hechos; semilla: number } | { pieza: 'delante' | 'raya' | 'pie'; fila?: string; y: number; alto: number }
// vista: la imagen en la que dio la hora por ultima vez; sola: las veces que la ha dado sin que la de el jefe; veces: las que se ha
// pintado desde entonces, que si pasan de tres Claude cree que se ha vuelto loca y la quita.
type Pieza = { pinta: () => void; di: (d: { diva: Dice }) => void; vista: number; sola: number; veces: number }
const piezas = new Map<string, Pieza>()
const AL_SALIR = ['delante', 'raya', 'pie']

// Los relojes de Claude van a saltos de unos 16 ms: si se le piden 33, da la hora cada 48 y se queda en 20 imagenes por segundo (medido). Asi que se
// le pide en cada salto y la imagen nueva sale cuando le toca, segun la hora que es de verdad.
const SALTO = 16, IMAGEN = 1000 / FPS
const TARDE = 6 // imagenes que se salta como mucho si Claude ha estado ocupado, para no ir a camara lenta; hasta ahi no se echa de menos a ninguna pieza

let paso = 0, medio = false
let jefe = '', ultimo = 0, debe = 0 // la pieza que lleva el reloj, cuando fue la ultima vez y los ms que hace de la ultima imagen
let hechos = NADA, sembrada = false
let dicho = ''
let tiras: fuera.Tira[] = [], de = -1 // lo que se ve de ella fuera, y en que imagen
let agarre = -1 // en que columna se la puede coger fuera de su cajon; mientras la llevan, donde la cogieron, que esa pieza es la que tiene el raton

const viva = (cual: string) => [...piezas].some(([nombre, p]) => (nombre === cual || nombre.startsWith(`${cual} `)) && paso - p.vista <= TARDE + 1)

function avanza() {
  paso += 1
  const estan = AL_SALIR.every(viva)
  fuera.sube(prompt.crece ?? 0)
  if (fuera.activa()) fuera.avanza()
  mano.avanza(hechos, estan)
  miku.avanza()
  paseo.avanza(hechos, estan)
  if (!mano.quiere()) agarre = miku.asa() ?? -1
  for (const [nombre, p] of piezas) if (paso - p.vista > 60 * FPS) piezas.delete(nombre)
}

// A una pieza que Claude acaba de quitar no se le puede hablar: da un error, que saldria en la conversacion y se llevaria por delante a la que le hablaba.
function dile(que: () => void) {
  try {
    que()
    return true
  } catch {
    return false
  }
}

// Lo que necesita de register.tsx.
function avisa() {
  const d: Dice = { piezas: mano.pide() || paseo.pide(), fallos: paseo.cuantosFallos() + mano.cuantosFallos(), mimos: raton.cuantosMimos(), sitio: agarre, cogida: mano.quiere(), crece: prompt.crece ?? 0 }
  const ahora = JSON.stringify(d)
  if (ahora === dicho && paso % (3 * FPS)) return // a ratos lo repite, por si no hubiera llegado
  dicho = ahora
  const lleva = piezas.get(viva('caja') ? 'caja' : jefe)
  if (!lleva || dile(() => lleva.di({ diva: d }))) return // que la clasica no crea que es suyo
  lleva.vista = -Infinity // esa ya no esta: en la siguiente imagen lo dira otra
  dicho = ''
}

// Cada pieza tiene su reloj, pero solo cuenta uno: si deja de dar la hora, lo coge otra.
function tic(cual: string, conFoco: boolean) {
  const esta = piezas.get(cual)
  if (!esta) return
  esta.vista = paso
  esta.veces = 0
  mano.late(cual === 'caja' ? mano.CAJON : cual)
  if (cual !== jefe) {
    if (jefe && ++esta.sola < 200 / SALTO) return
    jefe = cual
  }
  const ahora = hora.es()
  debe += Math.max(SALTO, ultimo && ahora - ultimo)
  ultimo = ahora
  const van = Math.min(TARDE, Math.floor(debe / IMAGEN + 0.2)) // si falta poco para la siguiente, ya: el proximo salto seria tarde
  if (van < 1) return
  debe = debe > (TARDE + 1) * IMAGEN ? 0 : debe - van * IMAGEN
  for (let k = 0; k < van; k++) avanza()
  avisa()
  // Con la ventana detras de otra, la mitad de imagenes: se mueve igual.
  medio = !medio && !conFoco
  for (const p of piezas.values()) {
    p.sola = 0
    if (!medio && p.veces++ < 2) dile(p.pinta)
  }
}

const Dibuja: ClientModule<Props, number> = (props, s) => {
  if ('hechos' in props) {
    if (!sembrada) siembra(props.semilla)
    sembrada = true
    if (props.hechos !== hechos) miku.sabe((hechos = props.hechos))
  }
  if (s.state === undefined) {
    const nombre = 'fila' in props ? `${props.pieza} ${props.fila}` : props.pieza
    s.setState(0)
    piezas.set(nombre, { pinta: () => s.setState(paso), di: s.post, vista: paso, sola: 0, veces: 0 })
    s.every(SALTO, () => tic(nombre, s.isWindowFocused))
    if ('hechos' in props) s.onPointer(e => miku.tocan(e, { x: fuera.HUECO + e.x, y: hechos.ventana[1] - 1 - LINEAS + e.y }, props.pieza === 'caja' ? mano.CAJON : miku.CUADRO))
  }
  const { Box, Text } = s.elements
  if ('hechos' in props) {
    const { texto, cursiva } = cuadro()
    return (
      <Box>
        <Text italic={cursiva}>{texto}</Text>
      </Box>
    )
  }
  const { y, alto } = props, [columnas, filas] = hechos.ventana
  if (de !== paso) tiras = fuera.tiras(columnas, filas, miku.dePie())
  de = paso
  // Cada imagen es una caja nueva: Claude aprovecha lo que ya tenia dibujado mientras no se quite nada, y entonces quedarian restos
  // de ella encima del texto.
  return (
    <Box key={`${paso}`} position="absolute" left={0} top={0} width={0} height={0}>
      {tiras.filter(t => t.y >= y && t.y < y + alto).map(t => (
        <Box position="absolute" left={t.x} top={t.y - y} width={t.largo} height={1}>
          <Text italic={t.cursiva}>{t.texto}</Text>
        </Box>
      ))}
    </Box>
  )
}
export default Dibuja
