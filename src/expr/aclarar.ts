import type { Nodo } from './ast'
import type { Aviso } from './parse'

/**
 * El mismo problema con · y paréntesis donde se podía leer de dos maneras:
 * 3/4x → 3/4 · x, −3² → −(3²). Es la línea "Es decir:" de "Así entendí tu
 * problema". Solo cambia cómo se ve; el valor es el mismo.
 */
export function aclarar(ast: Nodo, avisos: Aviso[]): Nodo {
  const agrupar = new Set(avisos.flatMap((a) => a.agrupar))
  const punto = new Set(avisos.flatMap((a) => a.punto))

  const ver = (n: Nodo): Nodo => {
    const m = dentro(n)
    return agrupar.has(n.id) ? { tipo: 'par', id: `${n.id}p`, arg: m } : m
  }
  const dentro = (n: Nodo): Nodo => {
    switch (n.tipo) {
      case 'num':
      case 'var':
      case 'mixto':
        return n
      case 'neg':
      case 'par':
        return { ...n, arg: ver(n.arg) }
      case 'frac':
        return { ...n, num: ver(n.num), den: ver(n.den) }
      case 'pot':
        return { ...n, base: ver(n.base), exp: ver(n.exp) }
      case 'producto':
        return { ...n, izq: ver(n.izq), der: ver(n.der), forma: punto.has(n.id) ? 'punto' : n.forma }
      default:
        return { ...n, izq: ver(n.izq), der: ver(n.der) }
    }
  }
  return ver(ast)
}
