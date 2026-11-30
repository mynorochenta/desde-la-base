import { describe, expect, it } from 'vitest'
import { deAprender, dePracticar, deResolver, huella } from './huellas.casos'

/**
 * Huellas de los errores típicos: lo que detectan Aprender, "Revisar mi
 * respuesta" y "Practicar uno igual" no debe cambiar sin querer.
 * Cada huella es "cantidad de líneas" y un resumen de todas.
 *
 * - Se guardaron con el código de antes de unificar los errores (main,
 *   después del PR #7), y el catálogo dio lo mismo.
 * - Cambiaron a propósito al juntar las tres variantes (sumar arriba y abajo,
 *   restar, signo del producto): línea por línea, ninguna respuesta que se
 *   detectaba dejó de detectarse ni cambió de error, y ninguna correcta
 *   cambió. Solo hay detecciones nuevas (las creíbles) y el texto de la
 *   regla del signo (ver CLAUDE.md, "Errores típicos").
 */
describe('los errores típicos detectan lo mismo que antes', () => {
  it('Aprender: listas de errores y respuestas revisadas', () => {
    expect(huella(deAprender())).toBe('771504 380941693258f45b')
  }, 60_000)

  it('Resolver: "Revisar mi respuesta" en los dos motores', () => {
    expect(huella(deResolver())).toBe('554496 cf0fdd538355785d')
  }, 120_000)

  it('Resolver: "Practicar uno igual" en aritmética', () => {
    expect(huella(dePracticar())).toBe('212880 f015f79765581959')
  }, 60_000)
})
