// Un azar propio: con la misma semilla sale siempre lo mismo, y asi se puede probar.
let semilla = 1

export function siembra(n: number) {
  semilla = Math.floor(Math.abs(n)) % 2147483646 + 1
}

export function azar(de: number, a: number) {
  semilla = (semilla * 48271) % 2147483647
  return de + ((a - de) * semilla) / 2147483647
}

// Lo que va saliendo de una bolsa revuelta, que se llena otra vez al vaciarse, con lo que haya entonces. Se le dice que es lo
// ultimo que se ha hecho, para no repetirlo si queda otra cosa.
export function bolsa<Q, T extends readonly [Q, ...unknown[]]>(cosas: () => readonly T[]) {
  let quedan: T[] = []
  return (hecho?: Q) => {
    if (!quedan.length) quedan = [...cosas()]
    const otras = quedan.filter(([que]) => que !== hecho), de = otras.length ? otras : quedan
    const una = de[Math.floor(azar(0, de.length))]!
    quedan.splice(quedan.indexOf(una), 1)
    return una
  }
}
