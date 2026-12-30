// No dibuja nada. Va en la esquina de abajo a la derecha de la ventana y apunta que hay escrito debajo, para que Miku sepa donde
// ponerse. Solo esta puesto mientras hace falta.
import type { ClientModule } from 'claude-code'
import { mirada } from './esquina'

const Sensor: ClientModule<{ alcance: number }> = ({ alcance }, s) => {
  if (s.columns && s.beneath.length)
    mirada.esquina = {
      columnas: s.columns,
      filas: s.rows,
      alcance,
      foco: s.isWindowFocused,
      quieta: s.isMotionReduced,
      hay: s.beneath.map(b => [b.x, b.y, b.columns, b.rows]),
    }
  return s.elements.Box({})
}
export default Sensor
