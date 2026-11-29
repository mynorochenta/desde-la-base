import { Fraction } from '../engine/fraction'
import type { Nodo } from '../expr/ast'
import { analizar, forma, type ErrorParentesis } from '../motores/ecuacion-lineal/lineal'

/**
 * Catálogo de errores típicos al resolver una ecuación lineal. La ecuación
 * se ve como ax + b = cx + d (en Aprender, "x + b = c" es a = 1, c = 0 y d = c).
 * Cada función es una forma equivocada de despejar y da el valor al que
 * lleva, o null si ese error no aplica. Aquí no hay textos.
 */

export type FormaLineal = { a: Fraction; b: Fraction; c: Fraction; d: Fraction }

const uno = Fraction.uno

/** La forma de números enteros, como la escriben las plantillas de Aprender. */
export function formaDe(a: number, b: number, c: number, d: number): FormaLineal {
  return { a: Fraction.of(a), b: Fraction.of(b), c: Fraction.of(c), d: Fraction.of(d) }
}

/** Lo que da ax + b = cx + d, o null si no tiene una sola solución. */
export function despejar({ a, b, c, d }: FormaLineal): Fraction | null {
  const A = a.sub(c)
  return A.isZero() ? null : d.sub(b).div(A)
}

// ── Los dos ────────────────────────────────────────────────────────────

/** Pasar el término con x al otro lado sin cambiarle el signo. Los dos. */
export function signoX({ a, b, c, d }: FormaLineal): Fraction | null {
  if (c.isZero() || a.isZero()) return null
  const s = a.add(c)
  return s.isZero() ? null : d.sub(b).div(s)
}

/** Pasar el número al otro lado sin cambiarle el signo. Los dos. */
export function signoNumero({ a, b, c, d }: FormaLineal): Fraction | null {
  const A = a.sub(c)
  return b.isZero() || A.isZero() ? null : d.add(b).div(A)
}

/** Ax = D → x = D − A: restar el número que multiplica a la x. Los dos. */
export function restarCoeficiente(f: FormaLineal): Fraction | null {
  const A = f.a.sub(f.c)
  if (A.isZero() || A.equals(uno) || A.equals(uno.neg())) return null
  return f.d.sub(f.b).sub(A)
}

/** Ax = D → x = A/D: dividir al revés. Los dos. */
export function dividirAlReves(f: FormaLineal): Fraction | null {
  const A = f.a.sub(f.c)
  const D = f.d.sub(f.b)
  if (A.isZero() || A.equals(uno) || A.equals(uno.neg()) || D.isZero()) return null
  return A.div(D)
}

// ── Solo Resolver ──────────────────────────────────────────────────────

/**
 * Ax + b = d → x + b = d/A, o x + b/A = d: dividir solo una parte.
 * Da dos valores, en ese orden. Solo Resolver.
 */
export function dividirUnTermino(f: FormaLineal): Fraction[] {
  const A = f.a.sub(f.c)
  if (A.isZero() || A.equals(uno) || f.b.isZero()) return []
  return [f.d.div(A).sub(f.b), f.d.sub(f.b.div(A))]
}

/** Ax = D con A negativo: olvidar el signo al dividir. Solo Resolver. */
export function signoDivision(f: FormaLineal): Fraction | null {
  const A = f.a.sub(f.c)
  const D = f.d.sub(f.b)
  if (A.isZero() || A.equals(uno) || A.num >= 0 || D.isZero()) return null
  return D.div(A).neg()
}

/**
 * Quitar mal un paréntesis y resolver bien todo lo demás. Solo Resolver.
 * 'distribuir-uno': el de afuera multiplica solo al primer término.
 * 'menos-uno': el menos de afuera cambia el signo solo del primero.
 */
export function parentesisMal(ast: Nodo, error: ErrorParentesis): Fraction | null {
  const mal = analizar(ast, error)
  if (!mal.ok) return null
  const fi = forma(mal.izq)
  const fd = forma(mal.der)
  return despejar({ a: fi.a, b: fi.b, c: fd.a, d: fd.b })
}

// ── Solo Aprender ──────────────────────────────────────────────────────

/** Ax = D → x = D · A: multiplicar en vez de dividir. Solo Aprender. */
export function pasoMultiplicando(f: FormaLineal): Fraction {
  return f.d.sub(f.b).mul(f.a.sub(f.c))
}
