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
 *   cambió. Solo hay detecciones nuevas y el texto nuevo del signo del
 *   producto (ver CLAUDE.md, "Errores típicos").
 */
describe('los errores típicos detectan lo mismo que antes', () => {
  it('Aprender: listas de errores y respuestas revisadas', () => {
    expect(huella(deAprender())).toBe('771526 99cbfa3e18431f50')
  }, 60_000)

  it('Resolver: "Revisar mi respuesta" en los dos motores', () => {
    expect(huella(deResolver())).toBe('554929 c89e2b860932e176')
  }, 120_000)

  it('Resolver: "Practicar uno igual" en aritmética', () => {
    expect(huella(dePracticar())).toBe('213256 c415cec319330a63')
  }, 60_000)
})
