// No dibuja nada. Cuando Miku sale, la pieza que la dibuja saltando tapa su cajon, y un clic ahi acabaria seleccionando el texto de
// debajo. Esta va por encima y lo recoge: es que la llaman.
import type { ClientModule } from 'claude-code'
import { CAJON } from './mano'
import * as miku from './miku'

const Hueco: ClientModule<null, true> = (_, s) => {
  if (!s.state) {
    s.setState(true)
    s.onPointer(e => miku.tocan(e, { x: 0, y: 0 }, CAJON))
  }
  return s.elements.Box({})
}
export default Hueco
