import type { Fraction } from '../../engine/fraction'
import type { Nodo } from '../../expr/ast'
import * as E from '../../errores/ecuacion'
import { analizar, forma } from './lineal'
import type { ReglaEcuacion } from './pasos'

/**
 * Textos de los errores típicos al resolver una ecuación en Resolver, y el
 * orden en que se prueban. El cálculo de cada error está en el catálogo
 * (src/errores/ecuacion.ts).
 */

export type ErrorEcuacion =
  | 'signo-x'
  | 'signo-numero'
  | 'dividir-un-termino'
  | 'restar-coeficiente'
  | 'dividir-al-reves'
  | 'signo-division'
  | 'distribuir'
  | 'menos-parentesis'

export const ERRORES: Record<ErrorEcuacion, { mensaje: string; regla: ReglaEcuacion }> = {
  'signo-x': {
    mensaje:
      'Parece que pasaste el término con x al otro lado sin cambiarle el signo. Lo que de verdad haces es restarlo (o sumarlo) en los dos lados, y por eso del otro lado aparece con el signo contrario.',
    regla: 'mover-x',
  },
  'signo-numero': {
    mensaje:
      'Parece que pasaste un número al otro lado sin cambiarle el signo. Si está sumando, para quitarlo hay que restarlo en los dos lados (y al revés).',
    regla: 'mover-numero',
  },
  'dividir-un-termino': {
    mensaje:
      'Parece que dividiste solo una parte. Al dividir, se divide todo lo que hay en cada lado, no solo un término. Lo más fácil: primero deja sola la parte con x y después divide.',
    regla: 'dividir',
  },
  'restar-coeficiente': {
    mensaje:
      'El número pegado a la x la está multiplicando. Para quitarlo hay que dividir los dos lados entre ese número, no restarlo.',
    regla: 'dividir',
  },
  'dividir-al-reves': {
    mensaje: 'Dividiste al revés: si 3x = 12, entonces x = 12 ÷ 3. El número que acompaña a la x va abajo.',
    regla: 'dividir',
  },
  'signo-division': {
    mensaje: 'Revisa el signo al dividir: si divides entre un número negativo, el resultado cambia de signo.',
    regla: 'dividir',
  },
  distribuir: {
    mensaje:
      'Parece que el número de afuera del paréntesis multiplicó solo al primer término. Tiene que multiplicar a todos los términos de adentro.',
    regla: 'quitar-parentesis',
  },
  'menos-parentesis': {
    mensaje: 'Un menos delante del paréntesis cambia el signo de todos los términos de adentro, no solo del primero.',
    regla: 'quitar-parentesis',
  },
}

/**
 * A qué valor lleva cada error en esta ecuación. Solo los que aplican y dan
 * algo distinto, sin repetir valores: si dos dan lo mismo, gana el primero.
 */
export function erroresPosibles(ast: Nodo): { id: ErrorEcuacion; valor: Fraction }[] {
  const an = analizar(ast)
  if (!an.ok) return []
  const fi = forma(an.izq)
  const fd = forma(an.der)
  const f: E.FormaLineal = { a: fi.a, b: fi.b, c: fd.a, d: fd.b }
  const correcto = E.despejar(f)
  const r: { id: ErrorEcuacion; valor: Fraction }[] = []
  const agregar = (id: ErrorEcuacion, v: Fraction | null) => {
    if (!v) return
    if (correcto && v.equals(correcto)) return
    if (r.some((e) => e.valor.equals(v))) return
    r.push({ id, valor: v })
  }
  // Quitar paréntesis mal: se resuelve bien todo lo demás.
  agregar('distribuir', E.parentesisMal(ast, 'distribuir-uno'))
  agregar('menos-parentesis', E.parentesisMal(ast, 'menos-uno'))
  // Pasar al otro lado sin cambiar el signo.
  agregar('signo-x', E.signoX(f))
  agregar('signo-numero', E.signoNumero(f))
  for (const v of E.dividirUnTermino(f)) agregar('dividir-un-termino', v)
  agregar('restar-coeficiente', E.restarCoeficiente(f))
  agregar('dividir-al-reves', E.dividirAlReves(f))
  agregar('signo-division', E.signoDivision(f))
  return r
}
