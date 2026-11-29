import type { Fraction } from '../engine/fraction'
import type { Nodo } from '../expr/ast'
import { erroresPosibles } from '../motores/ecuacion-lineal/errores'

/** Los valores de error del motor de ecuaciones, para elegir respuestas de prueba (solo pruebas). */
export function valoresDeEcuacion(ast: Nodo): Fraction[] {
  return erroresPosibles(ast).map((e) => e.valor)
}
