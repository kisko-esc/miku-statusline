// La orden /miku: lo que se le puede pedir, en español o en ingles, y lo que contesta.
import type { Gesto } from './frames'
import { llano, t } from './idioma'

export const descripcion = () => t('Miku: baila, pasea, saluda, té, libro… o «quieta» para que no salga de su sitio', 'Miku: dance, walk, wave, tea, book… or “stay” to keep her in her spot')
export const pista = () => t('[baila | pasea | quieta…]', '[dance | walk | stay…]')

const PIDE: [RegExp, Gesto, es: string, en?: string][] = [
  [/\bbail|danza|\bdanc/, 'baile', '♪ ♫ ♪'], [/\bsalud|\bhola|\b(hi|hello|hey|wave|greet)\b/, 'saludar', '¡hola!', 'hello!'], [/\bduerm|\bdorm|siesta|\bsleep|\bnap\b/, 'dormir', 'zzz…'],
  [/\bte\b|\btea\b/, 'te', 'un té…', 'some tea…'], [/\b(lee|leer|libro|lectura|read|book)\b/, 'leer', 'a leer un rato', 'time to read'], [/musica|escuch|\bmusic|\blisten/, 'musica', '♫'],
  [/\bjueg|\bjug|\bplay\b|\bgames?\b/, 'jugar', '¡a jugar!', 'game on!'], [/\bcom(e|er|ida)\b|puerro|\beat\b|\bfood\b|\bleek/, 'comer', '¡puerro!', 'leek!'], [/\bpein|\bcomb\b|\bbrush|\bhair\b/, 'peinar', 'me peino', 'doing my hair'],
  [/\bestir|\bstretch/, 'estirar', 'mmm…'], [/bostez|\byawn/, 'bostezar', 'aaah…'], [/pompa|chicle|\bbubble|\bgum\b/, 'pompa', 'pop'], [/\bbeso|\bkiss/, 'beso', '♥'], [/\bfoto|\bphoto|\bselfie|\bpicture/, 'foto', '¡patata!', 'cheese!'],
  [/cristal|\bglass|\bknock/, 'cristal', 'toc, toc', 'knock, knock'], [/\bmim|carici|\bpat\b|\bpet\b|\bcuddle/, 'caricia', '♥ ♥ ♥'], [/\baplau|\bclap|\bapplau/, 'aplaudir', '¡bien!', 'bravo!'], [/celebr/, 'celebrar', '¡bieeen!', 'yaaay!'],
  [/cohete|despeg|\brocket|\blaunch/, 'cohete', '¡despegamos!', 'lift-off!'], [/navidad|\bchristmas|\bxmas/, 'navidad', '¡felices fiestas!', 'happy holidays!'], [/\buvas|\bgrapes/, 'uvas', '¡las uvas!', 'twelve grapes!'],
  [/\bbrind|\btoast|\bcheers/, 'brindis', '¡salud!', 'cheers!'], [/cumple|\bbirthday/, 'cumple', '¡cumpleaños feliz!', 'happy birthday!'], [/enfad|\bangry|\bmad\b/, 'enfado', '¡hmpf!', 'hmph!'], [/cosquill|\btickl/, 'cosquillas', 'ja, ja', 'ha, ha'],
]

export const ayuda = () => t(`Miku hace lo mismo que Claude y, cuando no hay nada que hacer, un poco de todo. También se le puede pedir:
  /miku baila · saluda · té · libro · juega · música · come · peina · estira · bosteza · pompa · beso · foto · duerme
  /miku aplaude · celebra · cohete · navidad · uvas · brinda · cumple
  /miku pasea    sale de su sitio y se da una vuelta por la ventana
  /miku quieta   no sale más; con /miku libre vuelve a salir cuando le apetece
Con el ratón: te sigue con la mirada, le gusta que le acaricien la cabeza y tiene cosquillas. Si ha salido, pulsa en su sitio y vuelve.`,
`Miku does what Claude is doing and, when there is nothing to do, a bit of everything. You can also ask her:
  /miku dance · wave · tea · book · play · music · eat · comb · stretch · yawn · bubble · kiss · photo · sleep
  /miku clap · celebrate · rocket · christmas · grapes · toast · birthday
  /miku walk     she leaves her spot and wanders around the window
  /miku stay     she won't go out; with /miku free she goes out again whenever she likes
With the mouse: she follows it with her eyes, loves having her head patted and is ticklish. If she is out, click her spot and she comes back.`)

// La diva, ademas, se deja coger.
export const ayudaDiva = () => `${ayuda()}
${t(`También se sabe bailes de cuerpo entero, con nombre y número: /miku bailes dice cuáles, y con /miku baila macarena sale a hacer ese.
A pantalla completa también se la puede coger: pulsa encima de ella y, sin soltar, llévatela. Se agarra al puntero y se columpia con lo que
la muevas. Si la sueltas en la línea de encima del prompt se queda ahí, con sus gestos y sus bailes de cuerpo entero; si la sueltas encima
de su hueco, se cae dentro. Y si pulsas en su hueco, o con /miku quieta, vuelve ella sola.`,
`She also knows full-body dances, by name and by number: /miku dances lists them, and /miku dance macarena makes her step out and do that one.
In full screen you can pick her up too: press on her and, without letting go, carry her around. She holds on to the pointer and swings as
you move her. Drop her on the line above the prompt and she stays there, with her gestures and her full-body dances; drop her over her spot
and she falls back in. And if you click her spot, or say /miku stay, she comes back by herself.`)}`

export type Pedido = { que: 'gesto'; gesto: Gesto; dice: string } | { que: 'pasea' | 'quieta' | 'libre' | 'ayuda' | 'nada' }
export function entiende(texto: string): Pedido {
  const pide = llano(texto)
  if (!pide || /\bayuda|\bhelp|^\?/.test(pide)) return { que: 'ayuda' }
  if (/\bpase|\bsal(e|ir|te)?\b|\bfuera\b|^(?!.*\bdanc).*\b(walk|stroll|go out|come out)\b|^out$/.test(pide)) return { que: 'pasea' }
  if (/\bquiet|\bpara\b|\bdentro\b|\b(stay|stop|go back|go home|inside)\b/.test(pide)) return { que: 'quieta' }
  if (/\blibre|\bsuelta|\bfree\b/.test(pide)) return { que: 'libre' }
  const es = PIDE.find(([r]) => r.test(pide))
  return es ? { que: 'gesto', gesto: es[1], dice: t(es[2], es[3] ?? es[2]) } : { que: 'nada' }
}
