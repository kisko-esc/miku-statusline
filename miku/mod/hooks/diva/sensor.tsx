// El sensor de la clasica (../sensor.tsx), que dice que hay escrito en la esquina de la ventana, y ademas a que altura esta la raya del prompt.
import type { ClientModule } from 'claude-code'
import { mirada } from '../esquina'
import { cuantoCrece, prompt } from './suelo'

const Sensor: ClientModule<{ alcance: number }> = ({ alcance }, s) => {
  if (s.columns && s.beneath.length) {
    mirada.esquina = {
      columnas: s.columns,
      filas: s.rows,
      alcance,
      foco: s.isWindowFocused,
      quieta: s.isMotionReduced,
      hay: s.beneath.map(b => [b.x, b.y, b.columns, b.rows]),
    }
    prompt.crece = cuantoCrece(s.beneath, s.columns, s.rows)
  }
  return s.elements.Box({})
}
export default Sensor
