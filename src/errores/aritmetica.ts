import { Fraction } from '../engine/fraction'
import { potencia } from '../expr/evaluar'

/**
 * Catálogo de errores típicos de aritmética: cada función es una forma
 * equivocada de hacer una operación y da el valor al que lleva, o null si
 * ese error no aplica. Todo es exacto y determinista. Aquí no hay textos:
 * cada sección escribe los suyos.
 *
 * Quién usa cada uno:
 * - "los dos": Aprender (plantillas de content/generators) y Resolver
 *   (evaluarConError, que los aplica dentro del problema completo).
 * - "solo Aprender" o "solo Resolver": siguen activos solo en esa sección
 *   hasta que el autor decida otra cosa.
 *
 * Variantes: hay tres errores que cada sección calcula distinto. Se dejan
 * las dos formas, con su nombre, para que nada cambie. El autor decidirá
 * después cuál queda (ver CLAUDE.md, "Errores típicos").
 */

export type Operacion = 'suma' | 'resta' | 'producto' | 'division'

/** La operación bien hecha. Lanza RangeError si se divide entre 0. */
export function operar(op: Operacion, a: Fraction, b: Fraction): Fraction {
  if (op === 'suma') return a.add(b)
  if (op === 'resta') return a.sub(b)
  if (op === 'producto') return a.mul(b)
  return a.div(b)
}

// ── Los dos ────────────────────────────────────────────────────────────

/**
 * Sin jerarquía: hace toda la cadena de + − · ÷ de izquierda a derecha.
 * Los dos. Lanza RangeError si se divide entre 0.
 */
export function deIzquierdaADerecha(valores: Fraction[], ops: Operacion[]): Fraction {
  let r = valores[0]
  ops.forEach((op, i) => {
    r = operar(op, r, valores[i + 1])
  })
  return r
}

/** Le suma (o resta) el entero solo al de arriba: 2 + 1/4 → 3/4. Los dos. */
export function enteroSoloArriba(a: Fraction, b: Fraction, op: 'suma' | 'resta'): Fraction | null {
  const signo = op === 'suma' ? 1 : -1
  if (a.isInteger() && !b.isInteger()) return Fraction.of(a.num + signo * b.num, b.den)
  if (!a.isInteger() && b.isInteger()) return Fraction.of(a.num + signo * b.num, a.den)
  return null
}

/** Restar un negativo como si fuera restar un positivo: 5 − (−3) → 2. Los dos. */
export function restaNegativo(a: Fraction, b: Fraction): Fraction | null {
  return b.num < 0 ? a.add(b) : null
}

/** Multiplicar la base por el exponente: 2³ → 6. Los dos. */
export function potenciaPorBase(base: Fraction, exp: number): Fraction | null {
  return exp >= 2 ? base.mul(Fraction.of(exp)) : null
}

/** Elevar a la 0 da 0. Los dos. */
export function potenciaCero(base: Fraction, exp: number): Fraction | null {
  return exp === 0 && !base.isZero() ? Fraction.cero : null
}

/** En −a^n, elevar también el signo: −3² → 9. Los dos. Lanza si la potencia no se puede calcular. */
export function menosPotencia(base: Fraction, exp: number): Fraction {
  return potencia(base.neg(), exp)
}

/** Dividir fracciones multiplicando sin voltear la segunda. Los dos. */
export function divisionSinVoltear(a: Fraction, b: Fraction): Fraction | null {
  return b.isInteger() ? null : a.mul(b)
}

// ── Variantes: cada sección lo calcula distinto ───────────────────────

/**
 * Sumar arriba con arriba y abajo con abajo, variante de Resolver: usa los
 * valores ya simplificados (2/4 cuenta como 1/2) y abajo siempre suma,
 * también en las restas.
 */
export function sumaDirectaSimplificada(a: Fraction, b: Fraction, op: 'suma' | 'resta'): Fraction | null {
  if (a.isInteger() || b.isInteger()) return null
  const signo = op === 'suma' ? 1 : -1
  return Fraction.of(a.num + signo * b.num, a.den + b.den)
}

/**
 * Sumar arriba con arriba y abajo con abajo, variante de Aprender: usa los
 * números tal como se escribieron y abajo hace la misma operación que arriba.
 * null si abajo queda 0 (por ejemplo, al restar con el mismo denominador).
 */
export function sumaDirectaComoSeEscribe(n1: number, d1: number, n2: number, d2: number, op: 'suma' | 'resta'): Fraction | null {
  const signo = op === 'suma' ? 1 : -1
  const den = d1 + signo * d2
  return den === 0 ? null : Fraction.of(n1 + signo * n2, den)
}

/**
 * Signo del producto o del cociente, variante de Resolver: solo cuando los
 * dos números son negativos ("menos por menos da menos"). `resultado` es el
 * producto o cociente bien hecho. Variante de Aprender: signoCambiado de
 * errores/generales.ts, que aplica siempre.
 */
export function menosPorMenos(a: Fraction, b: Fraction, resultado: Fraction): Fraction | null {
  return a.num < 0 && b.num < 0 ? resultado.neg() : null
}

// ── Solo Resolver ──────────────────────────────────────────────────────

/** Un exponente negativo hace negativo el resultado: 2^−2 → −4. Solo Resolver. */
export function potenciaNegativa(base: Fraction, exp: number): Fraction | null {
  return exp < 0 && !base.isZero() ? potencia(base, -exp).neg() : null
}

// ── Solo Aprender ──────────────────────────────────────────────────────

/** En la recta, moverse para el lado contrario. Solo Aprender. */
export function direccionContraria(inicio: number, pasos: number, avanza: boolean): Fraction {
  return Fraction.of(avanza ? inicio - pasos : inicio + pasos)
}

/** −a + (−b): dos negativos que dan positivo. `a` y `b` son las cantidades. Solo Aprender. */
export function negativosDanPositivo(a: number, b: number): Fraction {
  return Fraction.of(a + b)
}

/** −a + (−b): restar las cantidades en vez de juntarlas. Solo Aprender. */
export function restarCantidades(a: number, b: number): Fraction {
  return Fraction.of(-Math.abs(a - b))
}

/** x + y con signos distintos: sumar las cantidades (con el signo del resultado). Solo Aprender. */
export function sumarCantidades(x: number, y: number): Fraction {
  return Fraction.of(Math.sign(x + y) * (Math.abs(x) + Math.abs(y)))
}

/** a − b · c: olvidar el menos que va antes del producto. Solo Aprender. */
export function signoTrasProducto(a: number, b: number, c: number): Fraction {
  return Fraction.of(a + b * c)
}

/** a · (b + c): ignorar el paréntesis y multiplicar solo el primero. Solo Aprender. */
export function ignorarParentesis(a: number, b: number, c: number): Fraction {
  return Fraction.of(a * b + c)
}

/** Cambiar el de abajo (d1 · d2) sin ajustar los de arriba. Solo Aprender. */
export function soloDenominador(n1: number, d1: number, n2: number, d2: number, op: 'suma' | 'resta'): Fraction {
  return Fraction.of(op === 'suma' ? n1 + n2 : n1 - n2, d1 * d2)
}

/** Multiplicar fracciones en cruz (eso es dividir). Solo Aprender. */
export function multiplicarEnCruz(a: Fraction, b: Fraction): Fraction {
  return a.div(b)
}

/** Al multiplicar, dejar el denominador de la primera como si fuera común. Solo Aprender. */
export function denominadorComunAlMultiplicar(a: Fraction, b: Fraction): Fraction {
  return Fraction.of(a.num * b.num, a.den)
}

/** Al dividir, voltear la primera fracción en vez de la segunda. Solo Aprender. */
export function voltearLaPrimera(a: Fraction, b: Fraction): Fraction {
  return a.inv().mul(b)
}

/** n · a/b: multiplicar arriba y abajo por el entero. Solo Aprender. */
export function enteroPorLosDos(n: number, a: number, b: number): Fraction {
  return Fraction.of(n * a, n * b)
}

/** b^m · b^n: multiplicar los exponentes. Solo Aprender. */
export function multiplicarExponentes(m: number, n: number): Fraction {
  return Fraction.of(m * n)
}

/** (b^m)^n o b^m ÷ b^n: sumar los exponentes. Solo Aprender. */
export function sumarExponentes(m: number, n: number): Fraction {
  return Fraction.of(m + n)
}

/** b^m ÷ b^n: dividir los exponentes. null si no da exacto. Solo Aprender. */
export function dividirExponentes(m: number, n: number): Fraction | null {
  return m % n === 0 ? Fraction.of(m / n) : null
}

/** a⁰: dejar el número igual. Solo Aprender. */
export function exponenteCeroDejaLaBase(base: number): Fraction {
  return Fraction.of(base)
}
