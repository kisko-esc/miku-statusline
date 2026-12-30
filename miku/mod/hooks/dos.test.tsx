// Las dos en el mismo mod: cual se dibuja y como se cambia de una a otra. Los ajustes del terminal y los demas ficheros son de mentira.
import { expect, test, type Engine } from 'claude-code/testing'
import type { On } from 'claude-code'
import { CADA } from './cambio'
import * as suyas from './diva/pruebas'
import { cualPide } from './dos'
import { saludo } from './fechas'
import { FUENTES } from './frames'
import { fijaIdioma } from './idioma'
import { LINEAS } from './imagenes'
import * as clasicas from './pruebas'

const CLASICA = `${LINEAS} ${FUENTES[LINEAS]}`, DIVA = suyas.ACTIVA
const letra = (activa: string) => activa.replace(/^\d+ /, '')
const AJUSTES = 'C:\\Terminal\\settings.json', OTROS = 'C:\\Preview\\settings.json'
const conLetra = (activa: string) => `{\n  // lo mio\n  "profiles": { "defaults": { "font": { "face": "Cascadia Mono, ${letra(activa)}", "size": 11 } } }\n}\n`

// Unos cuantos ficheros, y lo que se va escribiendo en ellos.
function disco(on: On, activa = CLASICA) {
  const d = {
    activa,
    ficheros: { [AJUSTES]: conLetra(activa), [OTROS]: '{ "profiles": {} }' } as Record<string, string>,
    modelos: { ajustes: [AJUSTES, OTROS], clasica: { activa: CLASICA, fuentes: ['a.ttf', 'b.ttf'] }, diva: { activa: DIVA, fuentes: ['c.ttf', 'd.ttf'] } } as object | undefined,
    faltan: [] as string[],
    version: 1,
    alEscribir: undefined as (() => void) | undefined, // alguien los cambia justo entonces
    escrito: [] as [que: string, texto: string][],
    avisos: [] as string[],
  }
  const nombre = (ruta: string) => ruta.split(/[\\/]/).at(-1)!
  on('fs.read', { path: /./ }, (_, e, next) => {
    if (nombre(e.path) === 'fuente-activa') return { value: d.activa } as never
    if (nombre(e.path) === 'modelos.json') {
      if (!d.modelos) throw new Error('no existe')
      return { value: JSON.stringify(d.modelos) } as never
    }
    return e.path in d.ficheros ? ({ value: d.ficheros[e.path] } as never) : next(e)
  })
  on('fs.stat', { path: /./ }, (_, e, next) => (e.path in d.ficheros ? ({ value: { kind: 'file', size: 1, mtimeMs: 1, isLink: false, version: d.version } } as never) : next(e)))
  on('fs.exists', (_, e) => ({ value: !d.faltan.includes(nombre(e.path)) }) as never)
  on('fs.write', (_, e) => {
    const { path, text, ifVersion } = e as { path: string; text: string; ifVersion?: number }
    if (nombre(path) === 'fuente-activa') d.activa = text
    else if (ifVersion !== undefined) {
      const cambia = d.alEscribir
      d.alEscribir = undefined
      cambia?.()
      if (ifVersion !== d.version) return { value: { isSet: false, version: d.version } } as never
      d.version += 1
      d.ficheros[path] = text
    }
    d.escrito.push([nombre(path), text])
    return { value: ifVersion === undefined ? undefined : { isSet: true, version: d.version } } as never
  })
  on('ui.toast', (_, e) => (d.avisos.push(JSON.stringify(e)), { value: undefined }) as never)
  return d
}
const empieza = async ($: Engine, on: On, activa = CLASICA) => {
  const d = disco(on, activa), m = await suyas.monta($, on)
  await m.pasa(500)
  return { d, m }
}
type Todo = Awaited<ReturnType<typeof empieza>>
const barra = ({ m }: Todo) => m.s.visto.at(-1)!
const soloTexto = (t: Todo) => barra(t).split('\n').length === 2 && !/[\u{f0000}-\u{10ffff}]/u.test(barra(t))
// Deja pasar el tiempo mirando que nunca se vean las dos, ni ninguna con la fuente de la otra. Devuelve lo que se ha ido viendo.
async function mira(t: Todo, ms: number) {
  const visto: string[] = []
  await t.m.pasa(ms, async () => {
    const hay = await t.m.deQuien()
    if (visto.at(-1) !== hay) visto.push(hay)
  })
  return visto
}

test('solo se dibuja la que esta puesta; si no es ninguna de las dos, solo el texto', async ($, on) => {
  const t = await empieza($, on)
  expect(await t.m.deQuien()).toBe('caja')
  expect(clasicas.cual(barra(t))).toEqual(['reposo', 0])
  await t.m.recta()
})

test('con la fuente de la segunda, la segunda, y la clasica ni mira los datos', async ($, on) => {
  const t = await empieza($, on, DIVA)
  expect(await t.m.deQuien()).toBe('diva-caja')
  expect(suyas.cual(barra(t))).toEqual(['reposo', 0])
  const antes = t.m.s.lecturas
  await t.m.pasa(20_000)
  expect(t.m.s.lecturas - antes <= 5).toBe(true) // cada 5 segundos, y solo una
  await t.m.recta()
})

test('con otra fuente, o con ninguna, las dos se callan', async ($, on) => {
  const t = await empieza($, on, '4 Otra 1234')
  expect([await t.m.deQuien(), soloTexto(t)]).toEqual(['', true])
  await t.m.recta()
})

for (const [nombre, de, a, cajas] of [
  ['de la clasica a la segunda', CLASICA, DIVA, ['caja', 'diva-caja']],
  ['de la segunda a la clasica', DIVA, CLASICA, ['diva-caja', 'caja']],
] as const)
  test(`${nombre}: se quita una, se queda el texto y sale la otra; y despues al reves`, { timeoutMs: 60_000 }, async ($, on) => {
    const t = await empieza($, on, de)
    for (const [x, y, antes, luego] of [[de, a, cajas[0], cajas[1]], [a, de, cajas[1], cajas[0]]] as const) {
      expect([x, await t.m.deQuien()]).toEqual([x, antes])
      t.d.activa = 'cambia diva 0'
      expect(await mira(t, CADA + 200)).toEqual([antes, ''])
      expect(soloTexto(t)).toBe(true)
      t.d.activa = `${y}\n`
      const visto = await mira(t, CADA + 700)
      expect(visto).toEqual(['', luego])
      const suyo = luego === 'caja' ? clasicas.cual : suyas.cual
      expect(suyo(barra(t))).toEqual(['reposo', 0])
    }
    await t.m.recta()
  })

test('si cambia de golpe, sin avisar, tampoco se ven las dos', async ($, on) => {
  const t = await empieza($, on)
  t.d.activa = DIVA
  expect((await mira(t, CADA + 700)).filter(x => x.includes(' '))).toEqual([])
  expect(await t.m.deQuien()).toBe('diva-caja')
  await t.m.recta()
})

test('/miku diva: avisa a todas, espera a que la quiten, cambia la letra y dice cual queda', { timeoutMs: 60_000 }, async ($, on) => {
  const t = await empieza($, on)
  for (const [pide, activa] of [['diva', DIVA], ['clásica', CLASICA], ['pon la diva', DIVA], ['clasica', CLASICA]] as const) {
    const eran = t.d.ficheros[AJUSTES]!
    t.d.escrito.length = 0
    const r = (await t.m.pide(pide)) as { text: string }
    expect(r.text).toContain('en unos segundos')
    await t.m.pasa(8000)
    const letraEn = t.d.escrito.findIndex(([f]) => f === 'settings.json'), finEn = t.d.escrito.findIndex(([f, x]) => f === 'fuente-activa' && x.trim() === activa)
    expect(t.d.escrito.map(([f]) => f)).toEqual(['fuente-activa', 'settings.json.antes-de-cambiar', 'settings.json', 'fuente-activa'])
    expect([t.d.escrito[0]![1].startsWith(`cambia ${activa === DIVA ? 'diva' : 'clasica'} `), t.d.escrito[1]![1] === eran, letraEn < finEn]).toEqual([true, true, true])
    expect(t.d.ficheros[AJUSTES]).toBe(conLetra(activa)) // lo demas, como estaba
    expect(t.d.ficheros[OTROS]).toBe('{ "profiles": {} }')
    expect(await t.m.deQuien()).toBe(activa === DIVA ? 'diva-caja' : 'caja')
  }
  await t.m.recta()
})

test('la letra no se cambia hasta que nadie la dibuja, y no se dibuja a la otra hasta que ya esta la suya', { timeoutMs: 60_000 }, async ($, on) => {
  const t = await empieza($, on)
  await t.m.pide('diva')
  let mal = 0
  await t.m.pasa(8000, async () => {
    const hay = await t.m.deQuien(), puesta = t.d.ficheros[AJUSTES]!.includes(letra(DIVA)) ? 'diva-caja' : 'caja'
    if (hay && hay !== puesta) mal += 1
  })
  expect([mal, await t.m.deQuien()]).toEqual([0, 'diva-caja'])
  await t.m.recta()
})

test('si no se puede, lo dice y no toca nada', async ($, on) => {
  const t = await empieza($, on)
  const pide = async (que: string) => ((await t.m.pide(que)) as { text: string }).text
  expect(await pide('clásica')).toContain('Ya está puesta la clásica')
  const eran = t.d.modelos
  t.d.modelos = undefined
  expect(await pide('diva')).toContain('no está instalada')
  t.d.modelos = { ajustes: [AJUSTES], clasica: { activa: CLASICA, fuentes: ['a.ttf'] } }
  expect(await pide('diva')).toContain('instalar.ps1 -Modelo diva')
  t.d.modelos = eran
  t.d.faltan = ['d.ttf']
  expect(await pide('diva')).toContain('Falta su fuente')
  t.d.faltan = []
  t.d.ficheros[AJUSTES] = '{ "profiles": {} }'
  expect(await pide('diva')).toContain('No encuentro mi fuente')
  expect([t.d.escrito, t.d.activa, await t.m.deQuien()]).toEqual([[], CLASICA, 'caja'])
  await t.m.recta()
})

test('mientras cambia no empieza otro cambio', async ($, on) => {
  const t = await empieza($, on)
  await t.m.pide('diva')
  expect(((await t.m.pide('clásica')) as { text: string }).text).toContain('Ya estoy cambiando a la diva')
  await t.m.pasa(8000)
  expect([t.d.activa.trim(), await t.m.deQuien()]).toEqual([DIVA, 'diva-caja'])
  await t.m.recta()
})

test('si alguien cambia los ajustes a la vez no los pisa: los lee otra vez', async ($, on) => {
  const t = await empieza($, on)
  t.d.alEscribir = () => {
    t.d.version += 1
    t.d.ficheros[AJUSTES] = conLetra(CLASICA).replace('11', '14')
  }
  await t.m.pide('diva')
  await t.m.pasa(8000)
  expect([t.d.ficheros[AJUSTES], t.d.activa.trim()]).toEqual([conLetra(DIVA).replace('11', '14'), DIVA])
  await t.m.recta()
})

test('si no puede escribir los ajustes, deja la que estaba y lo dice', async ($, on) => {
  const t = await empieza($, on)
  const otra = () => {
    t.d.version += 1
    t.d.alEscribir = otra
  }
  t.d.alEscribir = otra
  await t.m.pide('diva')
  await t.m.pasa(9000)
  expect([t.d.activa, t.d.ficheros[AJUSTES], await t.m.deQuien()]).toEqual([CLASICA, conLetra(CLASICA), 'caja'])
  expect(t.d.avisos.join()).toContain('No he podido cambiar')
  await t.m.recta()
})

test('si se cierra la sesion que lo estaba cambiando, lo acaba otra', { timeoutMs: 60_000 }, async ($, on) => {
  const t = await empieza($, on)
  t.d.activa = `cambia diva ${await t.m.reloj.now()}\n`
  await t.m.pasa(10_000)
  expect([t.d.ficheros[AJUSTES], await t.m.deQuien()]).toEqual([conLetra(CLASICA), '']) // aun podria estar en ello
  await t.m.pasa(8000)
  expect([t.d.ficheros[AJUSTES], t.d.activa.trim(), await t.m.deQuien()]).toEqual([conLetra(DIVA), DIVA, 'diva-caja'])
  await t.m.recta()
})

// Lo que mas facil seria dejarse: que se quede dibujada en otro sitio con la letra ya cambiada.
test('si estaba de paseo, tambien se quita de fuera', { timeoutMs: 60_000 }, async ($, on) => {
  const t = await empieza($, on, DIVA)
  await t.m.sale('u1', true)
  await t.m.pide('pasea')
  expect(await t.m.espera(3)).toBeDefined()
  await t.m.mide()
  await t.m.pasa(4000)
  expect((await t.m.fuera()) !== undefined).toBe(true)
  t.d.activa = 'cambia clasica 0'
  await t.m.pasa(CADA + 300)
  expect([await t.m.fuera(), await t.m.vacia(), await t.m.deQuien()]).toEqual([undefined, true, ''])
  t.d.activa = CLASICA
  await t.m.pasa(CADA + 700)
  expect(await t.m.deQuien()).toBe('caja')
  // Y cuando vuelve la primera, esta en su cajon.
  t.d.activa = DIVA
  await t.m.pasa(CADA + 1500)
  expect([await t.m.deQuien(), await t.m.fuera(), suyas.cual(await t.m.cajon())[0] !== undefined]).toEqual(['diva-caja', undefined, true])
  await t.m.recta()
})

test('y si estaba encima de un permiso, tambien', { timeoutMs: 60_000 }, async ($, on) => {
  const t = await empieza($, on, DIVA)
  await $.session.state({ status: 'waiting', waitingFor: 'permission prompt' })
  await t.m.pasa(200)
  const fila = t.m.puestas.find(x => x.startsWith('diva-aviso'))!
  expect(fila).toBeDefined()
  await t.m.abre(fila)
  await t.m.pasa(300)
  expect(suyas.cual(await t.m.enCuadro())[0]).toEqual(expect.any(String))
  t.d.activa = 'cambia clasica 0'
  await t.m.pasa(CADA + 300)
  expect(await t.m.enCuadro()).toBe(undefined)
  await t.m.recta()
})

for (const [nombre, de, a] of [['la segunda', DIVA, CLASICA], ['la clasica', CLASICA, DIVA]] as const)
  test(`si se le ha dicho a ${nombre} que se quede quieta, la otra tampoco sale, y si se la suelta si`, { timeoutMs: 90_000 }, async ($, on) => {
    const t = await empieza($, on, a) // la otra ya ha estado puesta: sabe lo de antes
    t.d.activa = de
    await t.m.pasa(CADA + 700)
    expect(((await t.m.pide('quieta')) as { text: string }).text).toContain('me quedo en mi sitio')
    t.d.activa = a
    await t.m.pasa(CADA + 700)
    expect(await t.m.deQuien()).toBe(a === DIVA ? 'diva-caja' : 'caja')
    await t.m.sale('u1', true)
    expect(await t.m.espera(40)).toBe(undefined)
    await t.m.pide('libre')
    expect(await t.m.espera(100)).toBeDefined()
    await t.m.recta()
  })

test('la ayuda dice que hay dos', async ($, on) => {
  const t = await empieza($, on)
  for (const activa of [CLASICA, DIVA]) {
    t.d.activa = activa
    await t.m.pasa(CADA + 700)
    const { text } = (await t.m.pide('')) as { text: string }
    expect([text.includes('/miku baila'), text.includes('/miku diva')]).toEqual([true, true])
    expect(((await t.m.pide('música clásica')) as { text: string }).text).toBe('♫')
  }
  await t.m.recta()
})

test('lo que se entiende por cambiar', () => {
  for (const [t, es] of [['diva', 'diva'], ['Diva', 'diva'], ['clásica', 'clasica'], ['clasica', 'clasica'], ['pon la diva', 'diva'], ['cambia a la clásica', 'clasica'], ['  diva! ', 'diva'], ['música clásica', undefined], ['', undefined], ['baila', undefined], ['divan', undefined]] as const)
    expect([t, cualPide(t)]).toEqual([t, es])
})

for (const [nombre, activa] of [['la clasica', CLASICA], ['la segunda', DIVA]] as const)
  test(`habla en el idioma de Windows y, si se le pide, en el otro: ${nombre}`, { timeoutMs: 60_000 }, async ($, on) => {
    fijaIdioma('en')
    const hola = saludo()
    fijaIdioma('es')
    const d = disco(on, activa), buenas = saludo()
    d.modelos = { ...d.modelos, idioma: 'en' }
    const m = await suyas.monta($, on), pide = async (que: string) => ((await m.pide(que)) as { text: string }).text
    await $.session.start({ cwd: 'C:\\x', surface: 'terminal', isInteractive: true })
    await m.pasa(1200)
    expect(barra({ d, m })).toContain(hola)
    expect(m.s.ordenes.at(-1)!).toContain('dance')
    expect([await pide('help'), await pide('walk to the moon and back'), await pide('nonsense')].map(x => [x.includes('/miku dance'), /baila|sitio/.test(x)])).toEqual([[true, false], [false, false], [true, false]])
    expect(await pide('photo')).toBe('cheese!')
    expect(await pide(activa === DIVA ? 'classic' : 'diva')).toContain('Switching to')
    await m.pasa(8000)
    expect(await pide(activa === DIVA ? 'diva' : 'classic')).toContain('Switching to')
    await m.pasa(8000)
    expect(await pide('en español')).toBe('Vale, en español.')
    expect([m.s.guardado.get('idioma'), m.s.ordenes.at(-1)!.includes('baila')]).toEqual(['es', true])
    expect(await pide('ayuda')).toContain('/miku baila')
    // Lo que se le ha pedido vale mas que lo de Windows, tambien en la sesion siguiente.
    await $.session.start({ cwd: 'C:\\x', surface: 'terminal', isInteractive: true })
    await m.pasa(1200)
    expect(barra({ d, m })).toContain(buenas)
    expect(await pide('speak english')).toContain("I'll speak English")
    expect(await pide('photo')).toBe('cheese!')
    await m.recta()
  })
