// Lo que el mod guarda en $.state; Claude redibuja solo lo que lo haya leido.

// Lo que se sabe de la sesion y de la persona. Lo apunta register.tsx y lo lee miku.ts, que decide que hace ella.
export type Modo = 'requesting' | 'responding' | 'thinking' | 'tool-input' | 'tool-use'
export type Sabido<Gesto extends string = string> = {
  turno: boolean // Claude esta trabajando
  modo: Modo
  usos: Gesto[] // el gesto de cada herramienta en marcha, la mas nueva al final
  ultimo: [numero: number, gesto: Gesto] // la ultima que ha empezado
  agentes: number // los que trabajan por detras
  espera: Gesto | '' // hace falta la persona
  compacta: boolean
  suceso: [numero: number, que: Gesto | 'salir' | ''] // lo que acaba de pasar; salir, que la mandan de paseo
  recoge: [numero: number, deGolpe: boolean] // que vuelva a su cajon
  escribe: [numero: number, x: number] // la persona escribe en el prompt, y hacia donde: de -1, a la izquierda, a 1
  ventana: [columnas: number, filas: number]
  ancho: number // columnas de la conversacion, que puede tener un panel al lado
  leyendo: boolean // la persona ha subido por la conversacion
  quieta: boolean // no quiere que salga del cajon
  baila?: string // si la mandan salir a bailar uno en concreto, cual; solo la diva
  casa?: number // las veces que la han mandado a su cajon desde donde la hayan dejado; solo la diva
}
export type Piezas = '' | 'mira' | 'fuera' // las que hacen falta para que salga: el sensor, y tambien donde se la dibuja
export type Cuadro = '' | 'fila' | 'pregunta' // donde se la ve mientras Claude espera a la persona
// La diva, fuera de su cajon: en que columna se la puede coger (-1, en ninguna), cuantas filas ha crecido el prompt y desde que filas de la conversacion se la dibuja por delante.
export type Lugar = { x: number; crece: number; filas: string[] }

declare module 'claude-code' {
  interface PluginState {
    statusline: {
      imagen: number // cuando hay que rehacer la status line
      hechos: Sabido
      caja: boolean // a Miku se la dibuja aparte, a pantalla completa
      piezas: Piezas
      cuadro: Cuadro
      modelo: number // cuando cambia cual de las dos esta puesta
      // Lo mismo, de la diva.
      divaImagen: number
      divaHechos: Sabido
      divaCaja: boolean
      divaPiezas: Piezas
      divaCuadro: Cuadro
      divaLugar: Lugar
    }
  }
}
