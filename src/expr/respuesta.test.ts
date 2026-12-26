import { describe, expect, it } from 'vitest'
import { revisarHuella } from '../pruebas/huella'
import { CASOS_REALES, alAzar, deGeneradores, deResolver, lineasDe, resumir, teclado } from './respuesta.casos'
import { leerRespuesta } from './respuesta'

const valor = (s: string) => {
  const r = leerRespuesta(s)
  if (!r.ok) throw new Error(`No se leyó "${s}": ${r.mensaje}`)
  return r
}

describe('leerRespuesta', () => {
  it.each([
    ['5', '5'],
    ['-3', '-3'],
    ['+2', '2'],
    ['  7 ', '7'],
    ['−4', '-4'], // signo menos tipográfico
    ['– 4', '-4'],
    ['3/4', '3/4'],
    ['-3/4', '-3/4'],
    ['3/-4', '-3/4'],
    ['-3/-4', '3/4'],
    ['3 / 4', '3/4'],
    ['6/8', '3/4'],
    ['1 1/2', '3/2'],
    ['-1 1/2', '-3/2'],
    ['0.5', '1/2'],
    ['0,25', '1/4'],
    ['-.75', '-3/4'],
    ['0', '0'],
  ])('lee %s como %s', (entrada, esperado) => {
    expect(valor(entrada).valor.toString()).toBe(esperado)
  })

  it('sabe si la escribiste simplificada', () => {
    expect(valor('2/3').simplificada).toBe(true)
    expect(valor('4/6').simplificada).toBe(false)
    expect(valor('4/2').simplificada).toBe(false)
    expect(valor('5/1').simplificada).toBe(false)
    expect(valor('5').simplificada).toBe(true)
    expect(valor('1 1/2').simplificada).toBe(true)
    expect(valor('1 2/4').simplificada).toBe(false)
  })

  it('explica cuando no entiende', () => {
    for (const s of ['', '   ', 'x=3', 'tres', '3/0', '1/2/3', '--3']) {
      const r = leerRespuesta(s)
      expect(r.ok).toBe(false)
      if (!r.ok) expect(r.mensaje.length).toBeGreaterThan(5)
    }
  })
})

/**
 * Antes de borrar el lector viejo (src/engine/parse.ts), el nuevo se comparó
 * con él en más de un millón de entradas y dio lo mismo en todas. Estas
 * pruebas guardan lo que daba el viejo, para que nada cambie después.
 */
describe('leerRespuesta da lo mismo que el lector viejo', () => {
  it('casos que escriben usuarios reales', () => {
    const esperado: Array<[string, string]> = [
      ["0.5", "ok 1/2 decimal true"],
      ["0,5", "ok 1/2 decimal true"],
      ["-0.5", "ok -1/2 decimal true"],
      ["−0,5", "ok -1/2 decimal true"],
      [".5", "ok 1/2 decimal true"],
      [",5", "ok 1/2 decimal true"],
      ["-.75", "ok -3/4 decimal true"],
      ["5.", "error No se entiende esa respuesta. Escribe un número como 5, -3 o 3/4."],
      ["5,", "error No se entiende esa respuesta. Escribe un número como 5, -3 o 3/4."],
      ["1.2.3", "error No se entiende esa respuesta. Escribe un número como 5, -3 o 3/4."],
      ["0.1234567", "error No se entiende esa respuesta. Escribe un número como 5, -3 o 3/4."],
      ["0.123456", "ok 1929/15625 decimal true"],
      ["1234567890.5", "error Ese número es demasiado grande para revisarlo. Prueba con uno más pequeño."], // antes: "No se entiende" (cambio pedido por el autor),
      ["1 1/2", "ok 3/2 mixto true"],
      ["-1 1/2", "ok -3/2 mixto true"],
      ["−1 1/2", "ok -3/2 mixto true"],
      ["- 1 1/2", "ok -3/2 mixto true"],
      ["1  1/2", "ok 3/2 mixto true"],
      ["1 1 / 2", "ok 3/2 mixto true"],
      ["-1 -1/2", "error No se entiende esa respuesta. Escribe un número como 5, -3 o 3/4."],
      ["1 -1/2", "error No se entiende esa respuesta. Escribe un número como 5, -3 o 3/4."],
      ["1 0/2", "ok 1 mixto false"],
      ["1 5/2", "ok 7/2 mixto false"],
      ["2 2/4", "ok 5/2 mixto false"],
      ["1 1/0", "error Abajo de la fracción no puede ir un cero."],
      ["  7 ", "ok 7 entero true"],
      [" - 3", "ok -3 entero true"],
      ["+ 3", "ok 3 entero true"],
      ["3 / 4", "ok 3/4 fraccion true"],
      ["3/ -4", "ok -3/4 fraccion true"],
      ["3/- 4", "error No se entiende esa respuesta. Escribe un número como 5, -3 o 3/4."],
      ["1 2", "error No se entiende esa respuesta. Escribe un número como 5, -3 o 3/4."],
      ["12 ", "ok 12 entero true"],
      ["\t5\n", "ok 5 entero true"],
      ["5 ", "ok 5 entero true"],
      ["1 1/2", "ok 3/2 mixto true"],
      ["−4", "ok -4 entero true"],
      ["–4", "ok -4 entero true"],
      ["—4", "ok -4 entero true"],
      ["‐4", "ok -4 entero true"],
      ["−3/4", "ok -3/4 fraccion true"],
      ["3/−4", "ok -3/4 fraccion true"],
      ["−3/−4", "ok 3/4 fraccion true"],
      ["-3/4", "ok -3/4 fraccion true"],
      ["3/-4", "ok -3/4 fraccion true"],
      ["-3/-4", "ok 3/4 fraccion true"],
      ["+3/4", "ok 3/4 fraccion true"],
      ["3/+4", "ok 3/4 fraccion true"],
      ["-0", "ok 0 entero true"],
      ["0/5", "ok 0 fraccion false"],
      ["-0/5", "ok 0 fraccion false"],
      ["5/1", "ok 5 fraccion false"],
      ["4/6", "ok 2/3 fraccion false"],
      ["3/0", "error Abajo de la fracción no puede ir un cero."],
      ["0/0", "error Abajo de la fracción no puede ir un cero."],
      ["÷", "error No se entiende esa respuesta. Escribe un número como 5, -3 o 3/4."],
      ["3÷4", "ok 3/4 fraccion true"],
      ["3⁄4", "ok 3/4 fraccion true"],
      ["3∕4", "ok 3/4 fraccion true"],
      ["", "error Escribe una respuesta."],
      [" ", "error Escribe una respuesta."],
      ["   ", "error Escribe una respuesta."],
      ["x", "error Escribe solo el número, sin letras. Escribe un número como 5, -3 o 3/4."],
      ["x=3", "error Escribe solo el número, sin letras. Escribe un número como 5, -3 o 3/4."],
      ["x = 3", "error Escribe solo el número, sin letras. Escribe un número como 5, -3 o 3/4."],
      ["X = -2", "error Escribe solo el número, sin letras. Escribe un número como 5, -3 o 3/4."],
      ["tres", "error Escribe solo el número, sin letras. Escribe un número como 5, -3 o 3/4."],
      ["3x", "error Escribe solo el número, sin letras. Escribe un número como 5, -3 o 3/4."],
      ["x3", "error Escribe solo el número, sin letras. Escribe un número como 5, -3 o 3/4."],
      ["1/2x", "error Escribe solo el número, sin letras. Escribe un número como 5, -3 o 3/4."],
      ["abc", "error Escribe solo el número, sin letras. Escribe un número como 5, -3 o 3/4."],
      ["no", "error Escribe solo el número, sin letras. Escribe un número como 5, -3 o 3/4."],
      ["no está definido", "error Escribe solo el número, sin letras. Escribe un número como 5, -3 o 3/4."],
      ["indefinido", "error Escribe solo el número, sin letras. Escribe un número como 5, -3 o 3/4."],
      ["--3", "error No se entiende esa respuesta. Escribe un número como 5, -3 o 3/4."],
      ["+-3", "error No se entiende esa respuesta. Escribe un número como 5, -3 o 3/4."],
      ["-+3", "error No se entiende esa respuesta. Escribe un número como 5, -3 o 3/4."],
      ["++3", "error No se entiende esa respuesta. Escribe un número como 5, -3 o 3/4."],
      ["1/2/3", "error No se entiende esa respuesta. Escribe un número como 5, -3 o 3/4."],
      ["2^2", "error No se entiende esa respuesta. Escribe un número como 5, -3 o 3/4."],
      ["(3)", "error No se entiende esa respuesta. Escribe un número como 5, -3 o 3/4."],
      ["2+3", "error No se entiende esa respuesta. Escribe un número como 5, -3 o 3/4."],
      ["3*4", "error No se entiende esa respuesta. Escribe un número como 5, -3 o 3/4."],
      ["3·4", "error No se entiende esa respuesta. Escribe un número como 5, -3 o 3/4."],
      ["3:4", "error No se entiende esa respuesta. Escribe un número como 5, -3 o 3/4."],
      ["3²", "error No se entiende esa respuesta. Escribe un número como 5, -3 o 3/4."],
      ["\\frac{1}{2}", "error Escribe solo el número, sin letras. Escribe un número como 5, -3 o 3/4."],
      ["1/2 1/2", "error No se entiende esa respuesta. Escribe un número como 5, -3 o 3/4."],
      ["1 1/2 1", "error No se entiende esa respuesta. Escribe un número como 5, -3 o 3/4."],
      ["½", "error No se entiende esa respuesta. Escribe un número como 5, -3 o 3/4."],
      ["123456789", "ok 123456789 entero true"],
      ["1234567890", "error Ese número es demasiado grande para revisarlo. Prueba con uno más pequeño."], // antes: "No se entiende" (cambio pedido por el autor),
      ["123456789/987654321", "ok 13717421/109739369 fraccion false"],
      ["999999999 1/2", "ok 1999999999/2 mixto true"],
      ["9999999 99/99999999", "ok 10101008989900/1010101 mixto false"],
    ]
    expect(esperado.map(([s]) => s)).toEqual(CASOS_REALES)
    for (const [s, r] of esperado) expect(resumir(leerRespuesta, s), JSON.stringify(s)).toBe(r)
  })

  // Cada huella es "cantidad de entradas" y un resumen de cómo se leyó cada una.
  // Los hashes por grupo están en src/pruebas/huellas/respuesta-*.txt.
  it('todas las combinaciones del teclado de Aprender hasta 5 teclas', async () => {
    expect(await revisarHuella('respuesta-teclado', lineasDe(leerRespuesta, teclado()))).toBe('402233 c323c0fd4ad87799')
  })

  // Cambió una vez, a propósito: 7 de estas entradas son números de 10 cifras o
  // más, que antes decían "No se entiende" y ahora dicen "demasiado grande".
  it('textos al azar con teclas del teléfono y de la computadora', async () => {
    expect(await revisarHuella('respuesta-al-azar', lineasDe(leerRespuesta, alAzar()))).toBe('200000 70e1ccb4696302a2')
  })

  // Las entradas incluyen los errores de cada plantilla: al juntar las variantes
  // de los errores típicos hay más valores de error y la huella cambió. El
  // lector no cambió.
  it('respuestas correctas y equivocadas de cada generador de Aprender', async () => {
    expect(await revisarHuella('respuesta-generadores', lineasDe(leerRespuesta, deGeneradores()))).toBe('398103 c4a338ff3e099737')
  })

  it('respuestas de "Revisar mi respuesta" en Resolver', async () => {
    expect(await revisarHuella('respuesta-resolver', lineasDe(leerRespuesta, deResolver()))).toBe('143126 26a0486c13ca5480')
  })
})
