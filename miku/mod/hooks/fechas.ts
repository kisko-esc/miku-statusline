// Que dia es y que hora, para lo que solo hace a veces.
import type { Gesto } from './frames'
import { enIngles, t } from './idioma'

export type Hoy = { hora: number; noche: boolean; fiesta: '' | 'navidad' | 'nochevieja' | 'nuevo' | 'cumple'; uvas: boolean; ano: number }

let fijada: Date | undefined
export const fija = (d?: Date) => (fijada = d) // para las pruebas

export function hoy(d = fijada ?? new Date()): Hoy {
  const [mes, dia, hora, minuto] = [d.getMonth() + 1, d.getDate(), d.getHours(), d.getMinutes()]
  const fiesta =
    mes === 12 && dia === 31 ? 'nochevieja'
    : mes === 1 && dia === 1 ? 'nuevo'
    : (mes === 12 && dia >= 24) || (mes === 1 && dia <= 6) ? 'navidad' // hasta Reyes
    : mes === 8 && dia === 31 ? 'cumple' // el de Miku
    : ''
  const uvas = (fiesta === 'nochevieja' && hora === 23 && minuto >= 58) || (fiesta === 'nuevo' && hora === 0 && minuto < 1)
  return { hora, noche: hora >= 23 || hora < 7, fiesta, uvas, ano: d.getFullYear() }
}

// El brindis y las bengalas: la noche de fin de ano y el dia siguiente.
export const estrena = (h: Hoy) => h.fiesta === 'nuevo' || (h.fiesta === 'nochevieja' && h.hora >= 21)

export const feliz = (h: Hoy) => t(`¡feliz ${h.ano}!`, `happy ${h.ano}!`)

// Lo que dice al abrir una sesion.
export function saludo(h = hoy()) {
  if (h.fiesta)
    return { navidad: t('¡felices fiestas!', 'happy holidays!'), nochevieja: t('¡feliz Nochevieja!', "happy New Year's Eve!"), nuevo: feliz(h), cumple: t('¡hoy es mi cumple!', "it's my birthday!") }[h.fiesta]
  if (enIngles()) return h.hora < 6 ? "it's so late!" : h.hora < 12 ? 'good morning!' : h.hora < 18 ? 'good afternoon!' : 'good evening!'
  return h.hora < 6 ? '¡qué tarde es!' : h.hora < 13 ? '¡buenos días!' : h.hora < 21 ? '¡buenas tardes!' : '¡buenas noches!'
}

// Las cosas propias de hoy, que se anaden a las de siempre, y cuantas veces repite cada una.
export function deHoy(h: Hoy): [Gesto, number, number][] {
  const cosas: [Gesto, number, number][] = []
  if (estrena(h)) cosas.push(['brindis', 2, 3], ['brindis', 2, 3])
  if (h.fiesta === 'cumple') cosas.push(['cumple', 2, 3], ['cumple', 2, 3])
  if (h.fiesta && h.fiesta !== 'cumple') cosas.push(['navidad', 2, 4], ['navidad', 2, 4])
  if (h.noche) cosas.push(['bostezar', 1, 1], ['te', 3, 5], ['leer', 3, 6])
  if (h.hora >= 7 && h.hora < 11) cosas.push(['estirar', 1, 1], ['peinar', 1, 1])
  return cosas
}
