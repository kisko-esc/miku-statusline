// Sale de su cajon y vuelve, con la ventana entera: las piezas en las que se la dibuja, y lo que la hace volver a medio paseo.
import { expect, test, type Engine } from 'claude-code/testing'
import { CUADROS } from './cuadros'
import { ANCLA, FPS } from './frames'
import { DOS_LINEAS, VACIO, cual, monta, type Fuera, type Ventana } from './pruebas'

// La manda de paseo y la deja a medio camino.
const fueraYa = async (m: Ventana) => {
  await m.pasa(500)
  await m.pide('pasea')
  expect(await m.espera(3)).toBeDefined()
  await m.mide()
  await m.pasa(4000)
  expect(await m.cajon()).toBe(VACIO)
}

test('cuando lleva un rato sin nada que hacer sale de su cajon, y al acabar vuelve a el', { timeoutMs: 90_000 }, async ($, on) => {
  const m = await monta($, on)
  await m.sale('u1', true)
  expect(await m.sensor()).toBe(false)
  expect((await m.espera(90))! >= 24.8).toBe(true)
  expect(await m.fuera()).toBe(undefined)
  await m.mide()
  const pasan: (string | undefined)[] = [], sitios: Fuera[] = []
  let vacio = 0
  for (let k = 0; k < 2600 && !(pasan.length > 2 && pasan.at(-1) === undefined); k++) {
    await m.pasa(16)
    const f = await m.fuera(), dibujada = (await m.cajon()) !== VACIO
    if (pasan.at(-1) !== f?.escena || !k) pasan.push(f?.escena)
    if (f) sitios.push(f)
    if (!dibujada) vacio += 1
    expect(f !== undefined || dibujada).toBe(true) // siempre esta en algun sitio
  }
  for (const e of ['salir', 'arrancarD', 'correrD', 'frenar']) expect(pasan).toContain(e)
  expect(['volver', 'caer']).toContain(pasan.at(-2))
  expect(vacio * 16 > 7000).toBe(true)
  // Empieza en su sitio y se la dibuja donde toca, sin saltos.
  expect(sitios[0]!.x).toBe(2 + ANCLA)
  expect(Math.max(...sitios.map((s, k) => (k ? Math.abs(s.x - sitios[k - 1]!.x) : 0))) <= 6).toBe(true)
  expect(cual(await m.cajon())[0]).toBe('reposo')
  await m.pasa(200)
  expect([await m.vacia(), await m.sensor(), m.puestas]).toEqual([true, false, []]) // y todo queda como estaba
  await m.recta()
})

test('le piden un baile por su nombre o por su numero: sale a hacer ese y vuelve; si Claude esta trabajando, cuando acabe', { timeoutMs: 120_000 }, async ($, on) => {
  const m = await monta($, on)
  await m.sale('u1', true)
  await m.pasa(500)
  expect([(await m.pide('bailes'))!.text, (await m.pide('baila la jota'))!.text, (await m.pide('programa en COBOL'))!.text]).toEqual([expect.stringContaining('9  Snow halation'), expect.stringContaining('/miku bailes'), expect.stringContaining('no lo sé')])
  await m.pasa(6000)
  for (const [pide, nombre, baile, trabaja] of [['baila macarena', 'Macarena', 'macarena', 0], ['3', 'pollo', 'pollo', 0], ['baila el charlestón', 'Charlestón', 'charles', 5000]] as const) {
    if (trabaja) await m.trabaja(true)
    expect((await m.pide(pide))!.text).toContain(nombre)
    if (trabaja) {
      await m.pasa(trabaja)
      expect(await m.sensor()).toBe(false)
      await m.trabaja(false)
    }
    expect(await m.espera(20)).toBeDefined()
    await m.mide()
    const pasan: (string | undefined)[] = []
    for (let k = 0; k < 1500 && !(pasan.length > 2 && pasan.at(-1) === undefined); k++) {
      await m.pasa(32)
      const e = (await m.fuera())?.escena
      if (pasan.at(-1) !== e) pasan.push(e)
    }
    const de = pasan.indexOf('frenar') + 1
    expect([pide, pasan.slice(de, de + 3), pasan.at(-1)]).toEqual([pide, [`${baile}E`, baile, `${baile}S`], undefined])
    await m.pasa(1500)
  }
  // En el texto normal no puede salir: baila en su cajon y lo dice.
  await m.enPequeno()
  expect((await m.pide('baila snow'))!.text).toContain('/tui fullscreen')
  await m.recta()
})

// Lo que pasa entre que le piden un baile y sale a hacerlo, y lo que tarda en empezarlo: nada de eso se lo quita de la cabeza.
const CRUCES: [string, (m: Ventana) => Promise<unknown>, (m: Ventana) => Promise<unknown>][] = [
  ['esta fuera haciendo otro', m => alBaile(m, 'macarena'), async () => {}],
  ['esta fuera y Claude lo atiende', m => alBaile(m, 'macarena'), m => unMomento(m)],
  ['esta fuera y cambia lo ultimo de la conversacion', m => alBaile(m, 'macarena'), async m => { await m.quita('final'); await m.pasa(300); await m.sale('u2', true) }],
  ['Claude lo atiende cuando ya estaba mirando si cabe', async () => {}, async m => { await m.espera(3); await unMomento(m) }],
  ['esta con otra cosa y se cruza Claude mientras la acaba', async m => { await m.pide('te'); await m.pasa(2500) }, async m => { await m.espera(3); await m.mide(); await m.pasa(200); await unMomento(m) }],
]
const unMomento = async (m: Ventana) => {
  await m.trabaja(true)
  await m.pasa(300)
  await m.trabaja(false)
}
// Hasta que se la ve en esa escena. Devuelve por cuales ha pasado.
const llega = async (m: Ventana, que: string, tope = 700) => {
  const pasan: (string | undefined)[] = []
  for (let k = 0; k < tope && pasan.at(-1) !== que; k++) {
    await m.pasa(32)
    const e = (await m.fuera())?.escena
    if (pasan.at(-1) !== e || !k) pasan.push(e)
  }
  return pasan
}
const alBaile = async (m: Ventana, que: string) => {
  if (que) await m.pide(`baila ${que}`)
  expect(await m.espera(8)).toBeDefined()
  await m.mide()
  expect((await llega(m, que || 'pollo')).at(-1)).toBe(que || 'pollo')
}
for (const [cuando, antes, cruza] of CRUCES)
  test(`le piden un baile cuando ${cuando}: sale a hacer ese`, { timeoutMs: 90_000 }, async ($, on) => {
    const m = await monta($, on)
    await m.sale('u1', true)
    await m.pasa(5000)
    await antes(m)
    expect((await m.pide('baila el pollo'))!.text).toContain('pollo')
    await cruza(m)
    await alBaile(m, '')
    await m.recta()
  })

test('si antes de que salga le dicen que se quede quieta, ya no sale', { timeoutMs: 60_000 }, async ($, on) => {
  const m = await monta($, on)
  await m.sale('u1', true)
  await m.pasa(5000)
  await m.pide('te')
  await m.pasa(2500)
  await m.pide('baila el pollo')
  await m.pide('quieta')
  expect(await m.espera(8)).toBe(undefined)
  expect(await m.fuera()).toBe(undefined)
  await m.pide('3') // y si despues se lo piden otra vez, si
  await alBaile(m, '')
  await m.recta()
})

test('si se lo repiten cuando ya va a hacerlo, sigue su camino', { timeoutMs: 60_000 }, async ($, on) => {
  const m = await monta($, on)
  await m.sale('u1', true)
  await m.pasa(5000)
  await m.pide('baila el pollo')
  expect(await m.espera(3)).toBeDefined()
  await m.mide()
  await llega(m, 'correrD')
  await m.pide('3')
  expect(await llega(m, 'pollo')).toEqual(['correrD', 'frenar', 'polloE', 'pollo'])
  await m.recta()
})

test('mientras Claude atiende el propio /miku parece que trabaja, y aun asi sale; si es trabajo de verdad, se olvida', { timeoutMs: 60_000 }, async ($, on) => {
  const m = await monta($, on)
  await m.sale('u1', true)
  await m.pasa(500)
  for (const [dura, sale] of [[64, true], [300, true], [4000, false]] as const) {
    await m.trabaja(true)
    await m.pide('pasea')
    await m.pasa(dura)
    await m.trabaja(false)
    expect((await m.espera(6)) !== undefined).toBe(sale)
    if (!sale) continue
    await m.mide()
    await m.pasa(3000)
    expect(await m.cajon()).toBe(VACIO)
    await m.pide('beso') // y vuelve
    await m.pasa(6000)
    expect(await m.cajon()).not.toBe(VACIO)
  }
  await m.recta()
})

test('si lo ultimo de la conversacion no es el final de un turno, pone una fila en blanco para dibujarla', { timeoutMs: 60_000 }, async ($, on) => {
  const m = await monta($, on)
  await m.sale('u1', true)
  await m.pasa(1000)
  expect(m.puestas).toEqual([])
  await $.session.state({ status: 'busy' })
  await m.sale('u2', false)
  await $.session.state({ status: 'idle' })
  await m.pasa(150)
  expect(m.puestas.length).toBe(1)
  expect(m.puestas[0]).toContain('diva-escena-')
  await m.ponFila(m.puestas[0]!)
  await fueraYa(m)
  expect((await m.fuera())?.escena).toEqual(expect.any(String))
  await m.recta()
})

const NUBE: [string, (m: Ventana, $: Engine) => Promise<unknown>][] = [
  ['si empieza un turno', (_, $) => $.turn.start({ text: 'hola', turnId: 't1' })],
  ['si cambia el prompt', m => m.mide(DOS_LINEAS)],
  ['si se le pide', m => m.pide('quieta')],
]
for (const [cuando, pasa] of NUBE)
  test(`${cuando}, desaparece en una nube y se asoma a su cajon`, { timeoutMs: 60_000 }, async ($, on) => {
    const m = await monta($, on)
    await m.sale('u1', true)
    await fueraYa(m)
    await pasa(m, $)
    // Hasta que la nube no la tapa no asoma en su cajon: no puede estar en dos sitios.
    let sinTapar = 0
    for (let k = 0; k < 18; k++) {
      await m.pasa(16)
      const f = await m.fuera()
      if (f?.escena !== 'humo' || f.k > 4) continue
      sinTapar += 1
      expect(await m.cajon()).toBe(VACIO)
    }
    expect(sinTapar > 0).toBe(true)
    expect([(await m.fuera())?.escena, cual(await m.cajon())[0]]).toEqual(['humo', 'asomar'])
    await m.pasa(800)
    expect([await m.fuera(), await m.vacia()]).toEqual([undefined, true])
    await m.recta()
  })

// No se la puede ver entera por delante.
const GOLPE: [string, (m: Ventana, $: Engine) => Promise<unknown>][] = [
  ['si la persona sube a leer', m => m.capa(200, true)],
  ['si cambia la ventana', m => m.capa(180, false)],
  ['si se abre un cuadro', (_, $) => $.session.state({ status: 'waiting', waitingFor: 'dialog open' })],
  ['si desaparece la fila desde la que se la dibuja', m => m.quita('final')],
]
for (const [cuando, pasa] of GOLPE)
  test(`${cuando}, se quita de golpe y se asoma a su cajon`, { timeoutMs: 60_000 }, async ($, on) => {
    const m = await monta($, on)
    await m.sale('u1', true)
    await fueraYa(m)
    await pasa(m, $)
    await m.pasa(600)
    expect([await m.fuera(), cual(await m.cajon())[0]]).toEqual([undefined, 'asomar'])
    await m.pasa(200)
    expect(await m.vacia()).toBe(true)
    await m.recta()
  })

test('si la llaman pulsando en su cajon vuelve y reacciona, y si solo pasan el raton sigue con lo suyo', { timeoutMs: 60_000 }, async ($, on) => {
  const m = await monta($, on)
  await m.sale('u1', true)
  expect(await m.hay('diva-hueco')).toBe(false)
  await fueraYa(m)
  for (let k = 0; k < 24; k++) {
    await m.raton('move', 2 + Math.abs((k % 12) - 6), 1, 'diva-hueco')
    await m.pasa(48)
  }
  expect([(await m.fuera()) !== undefined, await m.cajon()]).toEqual([true, VACIO])
  await m.raton('down', 6, 1, 'diva-hueco')
  await m.raton('up', 6, 1, 'diva-hueco')
  await m.pasa(100)
  expect([(await m.fuera())?.escena, cual(await m.cajon())[0]]).toEqual(['humo', 'asomar'])
  const vistos: string[] = []
  await m.pasa(4500, async () => vistos.push(cual(await m.cajon()).join(' ')))
  const toque = [...new Set(vistos.filter(x => x.startsWith('toque ')))]
  expect(toque.length >= new Set(CUADROS.toque[1]).size - 2).toBe(true) // en los momentos quietos hay imagenes iguales
  expect([await m.fuera(), await m.vacia()]).toEqual([undefined, true])
  await m.recta()
})

test('si desaparece el pie de la ventana, al volver esta en su cajon', { timeoutMs: 60_000 }, async ($, on) => {
  const m = await monta($, on)
  await m.sale('u1', true)
  await fueraYa(m)
  await m.quita('pie')
  await m.pasa(1000)
  expect([await m.fuera(), await m.vacia()]).toEqual([undefined, true])
  await m.vuelvePie()
  await m.pasa(300)
  expect(cual(await m.cajon())).toBeDefined()
  await m.recta()
})

test('si no hay fila desde la que dibujarla, no sale y no lo vuelve a intentar en un rato', { timeoutMs: 60_000 }, async ($, on) => {
  const m = await monta($, on, { cabenFilas: false })
  await m.sale('u1', false)
  await m.pasa(500)
  await m.pide('pasea')
  await m.espera(3)
  await m.mide()
  await m.pasa(3000)
  expect([await m.fuera(), await m.vacia(), cual(await m.cajon())[0]]).toEqual([undefined, true, 'reposo'])
  expect(FPS).toBe(30)
  await m.recta()
})
