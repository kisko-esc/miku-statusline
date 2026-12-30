// Que baile se le pide: por su nombre, por su numero o como salga.
import { expect, test } from 'claude-code/testing'
import { siembra } from '../azar'
import { fijaIdioma } from '../idioma'
import { BAILES, cualBaila, lista, nombreDe } from './bailes'
import { DURA } from './frames'

test('cada baile tiene su entrada y su salida, y se le puede pedir por su numero y por su nombre', () => {
  expect(new Set(BAILES).size).toBe(BAILES.length)
  BAILES.forEach((b, i) => {
    for (const e of [b, `${b}E`, `${b}S`]) expect([e, e in DURA]).toEqual([e, true])
    // En cualquiera de los dos idiomas, hable en el que hable.
    for (const habla of ['en', 'es'] as const) {
      fijaIdioma(habla)
      const nombre = nombreDe(b)!
      expect(lista()).toContain(`${String(i + 1).padStart(4)}  ${nombre}`)
      for (const otro of ['en', 'es'] as const) {
        fijaIdioma(otro)
        expect([`baila ${i + 1}`, `baila el número ${i + 1}`, `dance number ${i + 1}`, `baila ${nombre}`, `¡Baila ${nombre.toUpperCase()}!`, `dance ${nombre}, please`].map(t => cualBaila(t))).toEqual([b, b, b, b, b, b])
        expect([nombre, cualBaila(nombre, true), cualBaila(String(i + 1), true)]).toEqual([nombre, b, b])
      }
    }
  })
})

test('como se lo pediria cualquiera', () => {
  for (const [t, es] of [
    ['baila snow halation', 'snow'], ['baila NIEVE', 'snow'], ['báilame la macarena', 'macarena'], ['baila el baile del pollo', 'pollo'], ['baila los pajaritos', 'pollo'], ['baila charleston', 'charles'], ['baila un twist', 'twist2'],
    ['baila 39', 'm39'], ['baila san kyu', 'm39'], ['baila gomen', 'gomen'], ['baila wavefile rodilla', 'wave5'], ['baila wavefile 3', 'wave7'], ['baila el egipcio, por favor', 'egipcio'],
    ['dance the macarena', 'macarena'], ['dance the chicken dance', 'pollo'], ['do the twist', 'twist2'], ['dance like an egyptian', 'egipcio'], ['dance wavefile 3', 'wave7'], ['dance 5', 'egipcio'],
    ['dance', undefined], ['dance again', undefined], ['dances', 'lista'], ['which dances do you know', 'lista'], ['dance the polka', 'ninguno'],
    ['baila', undefined], ['¡baila!', undefined], ['baila otra vez', undefined], ['baila un baile', undefined], ['bailes', 'lista'], ['qué bailes sabes', 'lista'], ['baila la jota', 'ninguno'], ['baila 99', 'ninguno'],
  ] as const)
    expect([t, cualBaila(t)]).toEqual([t, es])
  // Sin decirle que baile, tienen que casar todas las palabras.
  for (const [t, es] of [['macarena', 'macarena'], ['hand in hand', 'hand'], ['12', BAILES[11]!], ['programa en COBOL', 'ninguno'], ['telefono', 'ninguno'], ['la mano', 'ninguno'], ['', 'ninguno'], ['para el pollo de cenar', 'ninguno']] as const)
    expect([t, cualBaila(t, true)]).toEqual([t, es])
})

test('si hay varios que se llaman asi, uno cualquiera de ellos', () => {
  const salen = new Set<unknown>()
  for (let k = 0; k < 200; k++) {
    siembra(k * 991)
    salen.add(cualBaila('baila wavefile'))
  }
  expect([...salen].sort()).toEqual(BAILES.filter(b => nombreDe(b)!.startsWith('WAVEFILE')).sort())
})
