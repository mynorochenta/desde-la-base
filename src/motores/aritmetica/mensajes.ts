import type { Fraction } from '../../engine/fraction'
import type { Nodo } from '../../expr/ast'
import { evaluarConError, type ErrorAritmetica } from '../../errores/evaluar-con-error'
import type { Regla } from './pasos'

/**
 * Textos de los errores típicos de la aritmética en Resolver. El cálculo
 * de cada error está en el catálogo (src/errores/). El orden de esta lista
 * importa: si dos errores dan el mismo valor, gana el primero.
 */

export type ReglaError = {
  id: ErrorAritmetica
  mensaje: string
  /** En qué pasos de la solución se ve el camino correcto. */
  pasos: Regla[]
}

export const ERRORES: ReglaError[] = [
  {
    id: 'izquierda-a-derecha',
    mensaje:
      'Parece que hiciste las operaciones de izquierda a derecha. Primero van las potencias, después las multiplicaciones y divisiones, y al final las sumas y restas.',
    pasos: ['potencia', 'producto', 'producto-fracciones', 'division', 'division-fracciones'],
  },
  {
    id: 'suma-directa-fracciones',
    mensaje:
      'Parece que sumaste arriba con arriba y abajo con abajo. Para sumar o restar fracciones, primero necesitan el mismo denominador; después se suman solo los de arriba.',
    pasos: ['denominador-comun', 'suma-fracciones'],
  },
  {
    id: 'entero-mas-fraccion',
    mensaje:
      'Parece que sumaste el entero solo al número de arriba. Primero escribe el entero como fracción con el mismo denominador: por ejemplo, 2 = 8/4.',
    pasos: ['denominador-comun'],
  },
  {
    id: 'resta-negativo',
    mensaje: 'Revisa la resta de un número negativo: menos por menos da más. Restar −3 es lo mismo que sumar 3.',
    pasos: ['resta-negativo'],
  },
  {
    id: 'menos-por-menos',
    mensaje: 'Revisa los signos de la multiplicación o la división: menos por menos da más.',
    pasos: ['producto', 'producto-fracciones', 'division'],
  },
  {
    id: 'potencia-por-base',
    mensaje: 'Parece que multiplicaste la base por el exponente. El exponente dice cuántas veces se multiplica la base por sí misma: 2³ = 2 · 2 · 2 = 8, no 2 · 3.',
    pasos: ['potencia'],
  },
  {
    id: 'potencia-negativa',
    mensaje: 'Un exponente negativo no hace negativo el resultado: le da vuelta al número. 2^−2 = 1/2² = 1/4.',
    pasos: ['potencia'],
  },
  {
    id: 'potencia-cero',
    mensaje: 'Cualquier número que no sea 0, elevado a la 0, da 1 (no 0).',
    pasos: ['potencia'],
  },
  {
    id: 'menos-potencia',
    mensaje: 'Ojo con el signo: en −3² el exponente solo afecta al 3, así que da −9. Si fuera (−3)², sí daría 9.',
    pasos: ['potencia'],
  },
  {
    id: 'division-sin-voltear',
    mensaje: 'Para dividir fracciones hay que voltear la segunda y después multiplicar. Parece que multiplicaste sin voltearla.',
    pasos: ['division-fracciones'],
  },
]

/** Todos los errores que dan un valor distinto del correcto, sin repetir valores (gana el primero). */
export function erroresPosibles(n: Nodo, correcto: Fraction): Array<ReglaError & { valor: Fraction }> {
  const r: Array<ReglaError & { valor: Fraction }> = []
  for (const e of ERRORES) {
    const v = evaluarConError(n, e.id)
    if (!v || v.equals(correcto) || r.some((x) => x.valor.equals(v))) continue
    r.push({ ...e, valor: v })
  }
  return r
}
