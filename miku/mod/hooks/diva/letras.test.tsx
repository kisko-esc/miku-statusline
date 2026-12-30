// Claude rechaza los textos con caracteres de control, y tambien U+10EEEE, que otros terminales usan para poner imagenes: con uno solo, avisa en mitad de
// la conversacion y esa imagen no se dibuja. Aqui se le pasan todas, una a una.
import { expect, test } from 'claude-code/testing'
import { CUADROS } from './cuadros'
import { LINEA } from './lineas'
import { VISTAS } from './vistas'

declare const console: { log: (que: string) => void }

const texto = (a: unknown): string => {
  if (typeof a === 'string') return a
  if (Array.isArray(a)) return a.map(texto).join('')
  return a && typeof a === 'object' ? texto((a as { children?: unknown }).children) : ''
}

test('Claude deja escribir todas las imagenes', { timeoutMs: 180_000 }, async ($, on) => {
  on('ui.render', { component: 'AbovePrompt' }, async ($, e) => {
    const { Box, Text } = $.ui.resolve(e)
    return (
      <Box>
        <Text>{(e.props as { texto?: string }).texto ?? ''}</Text>
      </Box>
    )
  })
  const pon = () => $.ui.mount({ plugin: 'statusline', surface: 'terminal', component: 'AbovePrompt', requestId: 'letras', props: {} } as never)
  let m = await pon()
  const deja = async (t: string) => {
    try {
      await m.redraw({ texto: t } as never)
      return texto(await m.drawn()) === t
    } catch {
      await m.unmount()
      m = await pon()
      return false
    }
  }
  expect(await deja('hola')).toBe(true)
  const mal: string[] = []
  let van = 0
  for (const [escena, [, imagenes]] of [...Object.entries(VISTAS), ...Object.entries(LINEA)]) for (const [i, [, , t]] of imagenes.entries()) if ((van++, !(await deja(t)))) mal.push(`${escena} ${i}`)
  for (const [gesto, [, imagenes]] of Object.entries(CUADROS)) for (const [i, t] of imagenes.entries()) if ((van++, !(await deja(t)))) mal.push(`${gesto} ${i}`)
  console.log(`letras: ${van} imagenes, ${mal.length} con algo que Claude no deja escribir`)
  expect(mal).toEqual([])
})
