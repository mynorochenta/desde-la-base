import type { Fraction } from '../engine/fraction'

/**
 * Reglas generales: sirven para cualquier ejercicio, porque solo miran la
 * respuesta correcta. Cada función da el valor al que lleva el error, o null
 * si ese error no aplica. Los textos los pone cada sección.
 *
 * Usan estas reglas:
 * - Aprender y la aritmética de Resolver (engine/verify.ts): las tres, en este orden.
 * - Ecuaciones en Resolver: solo signoCambiado.
 * - Aprender también usa signoCambiado dentro de algunas plantillas (signo del
 *   producto, del cociente y de la potencia).
 */

/** El número bien, con el signo al revés. */
export function signoCambiado(correcta: Fraction): Fraction | null {
  return correcta.isZero() ? null : correcta.neg()
}

/** La fracción volteada: el de arriba abajo y el de abajo arriba. Solo si la respuesta es una fracción. */
export function volteada(correcta: Fraction): Fraction | null {
  return correcta.isZero() || correcta.isInteger() ? null : correcta.inv()
}

/** La fracción volteada y con el signo cambiado. */
export function volteadaConSigno(correcta: Fraction): Fraction | null {
  return correcta.isZero() || correcta.isInteger() ? null : correcta.inv().neg()
}

/** Los valores de las tres reglas generales, en orden, sin los que no aplican. */
export function valoresGenerales(correcta: Fraction): Fraction[] {
  return [signoCambiado(correcta), volteada(correcta), volteadaConSigno(correcta)].filter((v): v is Fraction => v !== null)
}
