// Lo escribe generar.py, igual que imagenes3.ts, imagenes4.ts, imagenes5.ts, escenas1.ts y escenas2.ts.
export const FPS = 20
export const ENTRADA = 6 // imagenes de entrar en un gesto; para salir, las mismas al reves
// Las fuentes de cada tamano: la del cajon y la de cuando sale de el.
export const FUENTES: Record<number, string> = {"3": "Miku Status Line c56d, Miku Status Line fuera 8ad5", "4": "Miku Status Line d643, Miku Status Line fuera 8ad5", "5": "Miku Status Line 555d, Miku Status Line fuera 8ad5"}

export type Gesto = 'baile' | 'pensar' | 'cantar' | 'buscar' | 'navegar' | 'editar' | 'comando' | 'dirigir' | 'anotar' | 'esperar' | 'preguntar' | 'compactar' | 'saludar' | 'recibir' | 'celebrar' | 'fallar' | 'parar' | 'probar' | 'instalar' | 'llamar' | 'cohete' | 'aplaudir' | 'reposo' | 'dormir' | 'te' | 'leer' | 'jugar' | 'musica' | 'comer' | 'peinar' | 'estirar' | 'bostezar' | 'pompa' | 'beso' | 'foto' | 'cristal' | 'asomar' | 'caricia' | 'cosquillas' | 'toque' | 'enfado' | 'agobio' | 'navidad' | 'uvas' | 'brindis' | 'cumple' | 'mirar'
export const LARGO: Record<Gesto, number> = {"baile": 432, "pensar": 66, "cantar": 66, "buscar": 54, "navegar": 54, "editar": 46, "comando": 38, "dirigir": 46, "anotar": 54, "esperar": 46, "preguntar": 46, "compactar": 46, "saludar": 44, "recibir": 28, "celebrar": 48, "fallar": 36, "parar": 32, "probar": 54, "instalar": 46, "llamar": 54, "cohete": 50, "aplaudir": 48, "reposo": 86, "dormir": 66, "te": 66, "leer": 78, "jugar": 54, "musica": 46, "comer": 38, "peinar": 54, "estirar": 56, "bostezar": 56, "pompa": 60, "beso": 48, "foto": 48, "cristal": 56, "asomar": 14, "caricia": 46, "cosquillas": 38, "toque": 60, "enfado": 84, "agobio": 56, "navidad": 66, "uvas": 38, "brindis": 66, "cumple": 70, "mirar": 90} // imagenes
export const UNA_VEZ: readonly Gesto[] = ["saludar", "recibir", "celebrar", "fallar", "parar", "aplaudir", "peinar", "estirar", "bostezar", "pompa", "beso", "foto", "cristal", "asomar", "toque", "enfado", "agobio"] // los que no se repiten
export const REJILLA = { columnas: 9, filas: 5 } as const // la de mirar: dos imagenes en cada sitio, con los ojos abiertos y cerrados
export const CALMAS: readonly number[] = [82, 162, 250, 304, 380] // donde empieza y acaba cada trozo del baile
// En que fuente esta (1, la cursiva) y sus imagenes, con las filas separadas por saltos de linea.
export type Cuadros = Record<Gesto, [cursiva: number, imagenes: string[]]>

// Fuera del cajon. LIENZO: columnas antes de la suya, filas por encima del suelo y filas del prompt con sus dos rayas.
export type Escena = 'correrD' | 'correrI' | 'globos' | 'comba' | 'guitarra' | 'marcha' | 'bengalas' | 'saludo' | 'salir' | 'arrancarD' | 'frenar' | 'arrancarI' | 'volver' | 'globosSube' | 'caer' | 'humo' | 'combaE' | 'guitarraE' | 'marchaE' | 'bengalasE' | 'curiosear' | 'baile1' | 'baile2' | 'baile3' | 'baile4'
export const LIENZO = { antes: 17, arriba: 25, prompt: 3 } as const
export const DURA: Record<Escena, number> = {"correrD": 12, "correrI": 12, "globos": 24, "comba": 12, "guitarra": 32, "marcha": 20, "bengalas": 32, "saludo": 64, "salir": 30, "arrancarD": 6, "frenar": 10, "arrancarI": 6, "volver": 32, "globosSube": 10, "caer": 22, "humo": 7, "combaE": 5, "guitarraE": 5, "marchaE": 5, "bengalasE": 5, "curiosear": 64, "baile1": 128, "baile2": 136, "baile3": 132, "baile4": 112} // imagenes
export const ANCLA: Record<number, number> = {"3": 5, "4": 6, "5": 8} // la columna del cajon en la que esta ella
// Cada imagen: la fila y la columna del lienzo donde empieza y sus lineas.
export type Vista = [fila: number, columna: number, texto: string]
export type Vistas = Partial<Record<Escena, [cursiva: number, imagenes: Vista[]]>>
