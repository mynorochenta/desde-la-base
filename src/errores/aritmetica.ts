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
 * Sumar arriba con arriba y el signo del producto se calculan igual en las
 * dos secciones (ver CLAUDE.md, "Errores típicos").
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

// ── Sumar arriba con arriba y abajo con abajo ─────────────────────────

/** Una fracción como se escribió: 2/4 tiene n = 2 y d = 4 aunque valga 1/2. */
export type Escrita = { n: number; d: number }

/**
 * Una forma de cometer el error de sumar (o restar) arriba con arriba y
 * abajo con abajo:
 * - `escrita`: con los números tal como se escribieron (2/4 sigue siendo
 *   2/4) o después de simplificar cada fracción (2/4 cuenta como 1/2).
 * - `abajo`: abajo hace la misma operación que arriba, o abajo siempre suma
 *   (en una resta: resta arriba pero suma abajo).
 */
export type FormaSumaDirecta = { escrita: boolean; abajo: 'misma' | 'suma' }

/** Las cuatro formas, en el orden en que se prueban. */
export const FORMAS_SUMA_DIRECTA: readonly FormaSumaDirecta[] = [
  { escrita: true, abajo: 'misma' },
  { escrita: true, abajo: 'suma' },
  { escrita: false, abajo: 'misma' },
  { escrita: false, abajo: 'suma' },
]

const simplificada = (x: Escrita): Escrita => {
  const v = Fraction.of(x.n, x.d)
  return { n: v.num, d: v.den }
}

/**
 * Sumar (o restar) arriba con arriba y abajo con abajo, de una sola forma:
 * 2/4 + 1/4 → 3/8 (como se escribe) o → 1/3 (simplificando antes);
 * 3/8 − 1/3 → 2/5 (restando abajo) o → 2/11 (sumando abajo).
 * null si alguna de las dos es un entero (de abajo 1) o si abajo queda 0.
 * Los dos.
 */
export function sumaDirecta(x: Escrita, y: Escrita, op: 'suma' | 'resta', forma: FormaSumaDirecta): Fraction | null {
  const a = forma.escrita ? x : simplificada(x)
  const b = forma.escrita ? y : simplificada(y)
  if (a.d === 1 || b.d === 1) return null
  const signo = op === 'suma' ? 1 : -1
  const den = a.d + (forma.abajo === 'misma' ? signo : 1) * b.d
  return den === 0 ? null : Fraction.of(a.n + signo * b.n, den)
}

/**
 * Una forma nueva del error solo cuenta si es creíble (criterio aprobado por
 * el autor). La forma que cada sección ya detectaba no pasa por aquí, para no
 * perder ninguna detección de antes. null si no es creíble:
 * - alguna fracción es un entero disfrazado, como 3/3 o 6/3;
 * - en una resta, restar abajo deja el de abajo en 0 o negativo
 *   (3/4 − 1/5 → 2/−1 no cuenta);
 * - el resultado da 0 (1/10 − 5/10 → 0 sale por casualidad).
 * Los dos.
 */
export function sumaDirectaCreible(x: Escrita, y: Escrita, op: 'suma' | 'resta', forma: FormaSumaDirecta): Fraction | null {
  if (x.n % x.d === 0 || y.n % y.d === 0) return null
  const a = forma.escrita ? x : simplificada(x)
  const b = forma.escrita ? y : simplificada(y)
  if (op === 'resta' && forma.abajo === 'misma' && a.d - b.d <= 0) return null
  const v = sumaDirecta(x, y, op, forma)
  return v && !v.isZero() ? v : null
}

/**
 * Las formas que cada sección ya detectaba antes de juntarlas. Las demás son
 * nuevas y se prueban después de todos los errores que ya existían, para que
 * ninguna respuesta que ya se reconocía cambie de error.
 */
export const FORMA_ANTERIOR_APRENDER: FormaSumaDirecta = FORMAS_SUMA_DIRECTA[0]
export const FORMA_ANTERIOR_RESOLVER: FormaSumaDirecta = FORMAS_SUMA_DIRECTA[3]

/**
 * Todas las formas del error que dan un valor, sin repetir valores (gana la
 * primera de FORMAS_SUMA_DIRECTA). `abajo` dice qué se hizo con los de abajo,
 * para que cada sección escriba su texto. Los dos.
 */
export function sumasDirectas(
  x: Escrita,
  y: Escrita,
  op: 'suma' | 'resta',
): Array<{ valor: Fraction; abajo: 'suma' | 'resta'; forma: FormaSumaDirecta }> {
  const r: Array<{ valor: Fraction; abajo: 'suma' | 'resta'; forma: FormaSumaDirecta }> = []
  for (const forma of FORMAS_SUMA_DIRECTA) {
    const valor = sumaDirecta(x, y, op, forma)
    if (!valor || r.some((e) => e.valor.equals(valor))) continue
    r.push({ valor, abajo: forma.abajo === 'misma' ? op : 'suma', forma })
  }
  return r
}

// ── Signo del producto o del cociente ─────────────────────────────────

// El valor del producto o cociente con el signo al revés es signoCambiado
// (errores/generales.ts), con cualquier combinación de signos. Los dos.

/** Cuántos de los dos números son negativos: lo usan los textos de la regla del signo. */
export function negativos(a: Fraction, b: Fraction): 0 | 1 | 2 {
  return ((a.num < 0 ? 1 : 0) + (b.num < 0 ? 1 : 0)) as 0 | 1 | 2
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
