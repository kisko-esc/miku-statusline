// No dibuja nada. Va encima de ella cuando esta fuera de su cajon y quieta en un sitio, para notar el raton: se la puede tocar, y coger.
import type { ClientModule } from 'claude-code'
import * as mano from './mano'
import * as miku from './miku'

// En que celda de la ventana empieza. Puede haber dos un momento, cada una colgada de su fila de la conversacion.
type Props = { x: number; y: number; fila: string }
const sitios = new Map<string, Props>()

const Asa: ClientModule<Props, true> = (props, s) => {
  const { fila } = props
  sitios.set(fila, props)
  if (!s.state) {
    s.setState(true)
    s.onPointer(e => {
      const { x, y } = sitios.get(fila)!
      miku.tocan(e, { x: x + e.x, y: y + e.y }, fila)
    })
    s.every(100, () => mano.late(fila))
  }
  return s.elements.Box({})
}
export default Asa
