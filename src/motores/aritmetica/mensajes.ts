import type { Fraction } from '../../engine/fraction'
import type { Nodo } from '../../expr/ast'
import { reglaDelSigno } from '../../content/generators/signos'
import { valoresConError, type ConError, type ErrorAritmetica } from '../../errores/evaluar-con-error'
import { valoresGenerales, volteada, volteadaConSigno } from '../../errores/generales'
import type { Regla } from './pasos'

/**
 * Textos de los errores típicos de la aritmética en Resolver. El cálculo
 * de cada error está en el catálogo (src/errores/). El orden de esta lista
 * importa: si dos errores dan el mismo valor, gana el primero.
 */

export type ReglaError = {
  id: ErrorAritmetica
  mensaje: string
  /** Si el texto depende de cómo se cometió el error (la regla del signo, o una resta). */
  mensajeCon?: (e: ConError) => string
  /** En qué pasos de la solución se ve el camino correcto. */
  pasos: Regla[]
}

const SUMA_DIRECTA =
  'Parece que sumaste arriba con arriba y abajo con abajo. Para sumar o restar fracciones, primero necesitan el mismo denominador; después se suman solo los de arriba.'

export const ERRORES: ReglaError[] = [
  {
    id: 'izquierda-a-derecha',
    mensaje:
      'Parece que hiciste las operaciones de izquierda a derecha. Primero van las potencias, después las multiplicaciones y divisiones, y al final las sumas y restas.',
    pasos: ['potencia', 'producto', 'producto-fracciones', 'division', 'division-fracciones'],
  },
  {
    id: 'suma-directa-fracciones',
    mensaje: SUMA_DIRECTA,
    // En una resta, el texto dice lo que se hizo abajo.
    mensajeCon: (e) =>
      !e.resta
        ? SUMA_DIRECTA
        : `${e.resta.abajo === 'resta' ? 'Parece que restaste arriba con arriba y abajo con abajo.' : 'Parece que restaste arriba pero sumaste abajo.'} Para sumar o restar fracciones, primero necesitan el mismo denominador; después se restan solo los de arriba.`,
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
    // El mismo texto de Aprender (content/generators/signos.ts).
    id: 'signo-producto',
    mensaje: `Revisa el signo. ${reglaDelSigno(2)}`,
    mensajeCon: (e) => `Revisa el signo. ${e.signo ? reglaDelSigno(e.signo.negativos, e.signo.op) : reglaDelSigno(2)}`,
    pasos: ['producto', 'producto-fracciones', 'division', 'division-fracciones'],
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

/**
 * Todos los errores que dan un valor distinto del correcto, sin repetir
 * valores (gana el primero). Un error que se comete de varias formas puede
 * dar varios valores.
 *
 * Primero van las formas que ya se detectaban, en el orden de ERRORES.
 * Después, en el mismo orden, las formas nuevas (sumar arriba y abajo como
 * se escribe o restando abajo, y el signo de un solo producto o cociente).
 * Una forma nueva no toma el valor de una regla general de verificar
 * (signo, volteada), para que esas respuestas sigan con su error de antes.
 * La excepción es el signo del producto: le gana a la regla general de
 * signo, porque su texto explica la regla.
 */
export function erroresPosibles(n: Nodo, correcto: Fraction): Array<ReglaError & { valor: Fraction }> {
  const r: Array<ReglaError & { valor: Fraction }> = []
  const generales = valoresGenerales(correcto)
  const volteadas = [volteada(correcto), volteadaConSigno(correcto)]
  for (const nuevas of [false, true]) {
    for (const e of ERRORES) {
      const respetar = !nuevas ? [] : e.id === 'signo-producto' ? volteadas : generales
      for (const c of valoresConError(n, e.id, nuevas)) {
      const valor = c.valor
        if (valor.equals(correcto) || r.some((x) => x.valor.equals(valor))) continue
        if (respetar.some((g) => g?.equals(valor))) continue
        r.push({ ...e, valor, mensaje: e.mensajeCon ? e.mensajeCon(c) : e.mensaje })
      }
    }
  }
  return r
}
