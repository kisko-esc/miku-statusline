// Dibuja a Miku a pantalla completa, sin pasar por el resto de Claude: asi va a 20 imagenes por segundo con menos gasto que a 10 por
// la status line, y ademas nota el raton. Hay una pieza en cada sitio en el que hace falta: su cajon, encima de un cuadro que
// espera a la persona y, cuando sale, las tres que cubren la ventana. Todas comparten este modulo, y con el a la misma Miku.
import type { ClientModule } from 'claude-code'
import { siembra } from './azar'
import { cuadro } from './cajon'
import { FPS } from './frames'
import * as fuera from './fuera'
import { NADA, type Dice, type Hechos } from './hechos'
import * as miku from './miku'
import * as paseo from './paseo'
import * as raton from './raton'

// Las dos primeras llevan lo que se sabe de la sesion; las otras, en que fila de la ventana empiezan y cuantas tienen.
type Props = { pieza: 'caja' | 'cuadro'; hechos: Hechos; semilla: number } | { pieza: 'delante' | 'raya' | 'pie'; y: number; alto: number }
// vista: la imagen en la que dio la hora por ultima vez; sola: las que la ha dado sin que la de el jefe; veces: las que se ha
// pintado desde entonces, que si pasan de tres Claude cree que se ha vuelto loca y la quita.
type Pieza = { pinta: () => void; di: (d: Dice) => void; vista: number; sola: number; veces: number }
const piezas = new Map<string, Pieza>()
const AL_SALIR = ['delante', 'raya', 'pie']

let paso = 0, medio = false
let jefe = '', ultimo = 0 // la pieza que lleva el reloj, y cuando fue la ultima vez
let hechos = NADA, sembrada = false
let dicho = ''
let tiras: fuera.Tira[] = [], de = -1 // lo que se ve de ella fuera, y en que imagen

const viva = (cual: string) => paso - (piezas.get(cual)?.vista ?? -Infinity) <= 4

function avanza() {
  paso += 1
  if (fuera.activa()) fuera.avanza()
  miku.avanza()
  paseo.avanza(hechos, AL_SALIR.every(viva))
}

// Lo que necesita de register.tsx.
function avisa() {
  const d: Dice = { piezas: paseo.pide(), fallos: paseo.cuantosFallos(), mimos: raton.cuantosMimos() }
  const ahora = JSON.stringify(d)
  if (ahora === dicho && paso % (3 * FPS)) return // a ratos lo repite, por si no hubiera llegado
  dicho = ahora
  piezas.get(viva('caja') ? 'caja' : jefe)?.di(d)
}

// Cada pieza tiene su reloj, pero solo cuenta uno: si deja de dar la hora, lo coge otra.
function tic(cual: string, conFoco: boolean) {
  const esta = piezas.get(cual)
  if (!esta) return
  esta.vista = paso
  esta.veces = 0
  if (cual !== jefe) {
    if (jefe && ++esta.sola < 4) return
    jefe = cual
  }
  // Si Claude ha estado ocupado, se salta las imagenes que tocaban, para no ir a camara lenta.
  const ahora = performance.now(), van = ultimo ? Math.min(5, Math.max(1, Math.floor((ahora - ultimo) / (1000 / FPS)))) : 1
  ultimo = ahora
  for (let k = 0; k < van; k++) avanza()
  avisa()
  // Con la ventana detras de otra, la mitad de imagenes: se mueve igual.
  medio = !medio && !conFoco
  for (const p of piezas.values()) {
    p.sola = 0
    if (!medio && p.veces++ < 2) p.pinta()
  }
}

const Dibuja: ClientModule<Props, number> = (props, s) => {
  if ('hechos' in props) {
    if (!sembrada) siembra(props.semilla)
    sembrada = true
    if (props.hechos !== hechos) miku.sabe((hechos = props.hechos))
  }
  if (s.state === undefined) {
    s.setState(0)
    piezas.set(props.pieza, { pinta: () => s.setState(paso), di: s.post, vista: paso, sola: 0, veces: 0 })
    s.every(1000 / FPS - 10, () => tic(props.pieza, s.isWindowFocused)) // va a saltos de 16 ms: asi salen 47
    if ('hechos' in props) s.onPointer(miku.tocan)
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
  if (de !== paso) tiras = fuera.activa() ? fuera.tiras(columnas, filas) : []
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
