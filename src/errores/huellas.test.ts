import { describe, expect, it } from 'vitest'
import { deAprender, dePracticar, deResolver, huella } from './huellas.casos'

/**
 * Huellas de los errores típicos. Se guardaron con el código de antes de
 * unificar los errores (main, después del PR #7): lo que detectan Aprender,
 * "Revisar mi respuesta" y "Practicar uno igual" no debe cambiar.
 * Cada huella es "cantidad de líneas" y un resumen de todas.
 */
describe('los errores típicos detectan lo mismo que antes', () => {
  it('Aprender: listas de errores y respuestas revisadas', () => {
    expect(huella(deAprender())).toBe('770816 90152b22077c67e0')
  }, 60_000)

  it('Resolver: "Revisar mi respuesta" en los dos motores', () => {
    expect(huella(deResolver())).toBe('554313 7be026428c32329a')
  }, 120_000)

  it('Resolver: "Practicar uno igual" en aritmética', () => {
    expect(huella(dePracticar())).toBe('212697 a62d8aae3244b5f4')
  }, 60_000)
})
