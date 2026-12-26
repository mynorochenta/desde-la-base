import { describe, expect, it } from 'vitest'
import { Fraction } from '../engine/fraction'
import { aclarar } from './aclarar'
import { evaluar } from './evaluar'
import { entradasDelParser } from './lectura.casos'
import { leerProblema } from './parse'
import { sustituir } from './sustituir'
import { textoDe } from './tokens'
import type { Nodo } from './ast'

/** Lee un problema que se puede leer. */
function leer(s: string) {
  const l = leerProblema(s)
  if (!l.ok) throw new Error(`${s}: ${l.error.mensaje}`)
  return l
}
const texto = (s: string) => textoDe(leer(s).ast)
/** [Es decir, otras lecturas]. */
function lecturas(s: string): [string, string[]] {
  const l = leer(s)
  return [textoDe(aclarar(l.ast, l.avisos)), l.avisos.map((a) => texto(a.otra))]
}

describe('el exponente es el número completo con su signo, una letra o un paréntesis', () => {
  it.each([
    ['x^10', 'x^10'],
    ['x^10/3', '(x^10)/3'],
    ['x^-1', 'x^(−1)'],
    ['x^-10', 'x^(−10)'],
    ['x^-1/2', '(x^(−1))/2'],
    ['x^2/3', '(x^2)/3'],
    ['x^a', 'x^a'],
    ['x^a/2', '(x^a)/2'],
    ['x^(2/3)', 'x^(2/3)'],
    ['x^(a+1)/2', '(x^(a + 1))/2'],
    ['x^{2/3}', 'x^(2/3)'],
    ['x^{\\frac{2}{3}}', 'x^(2/3)'],
    ['x^\\frac{2}{3}', 'x^(2/3)'],
    ['2^4/2', '(2^4)/2'],
    ['2^4/2^2', '(2^4)/(2^2)'],
    ['2^4/2/2', '((2^4)/2)/2'],
    ['2^4/2/2/2', '(((2^4)/2)/2)/2'],
    ['2^4/2·3/4', '(2^4)/2 · 3/4'],
    ['3/4 + 2^2/4', '3/4 + (2^2)/4'],
    ['-2^4/2', '(−2^4)/2'],
    ['2^3^2/2', '(2^(3^2))/2'],
  ])('%s se lee %s', (s, esperado) => expect(texto(s)).toBe(esperado))

  it.each([
    ['2^4/2', 8],
    ['2^4/2/2', 4],
    ['3^2/3 + 1', 4],
    ['2^10/2', 512],
    ['2^-1/2', Fraction.of(1, 4)],
    ['2^(4/2)', 4],
  ])('%s = %s', (s, v) => {
    const r = evaluar(leer(s).ast)
    expect(r.ok && r.valor.equals(typeof v === 'number' ? Fraction.of(v) : v)).toBe(true)
  })
})

describe('varias barras seguidas van de izquierda a derecha', () => {
  it.each([
    ['x/2/3', '(x/2)/3'],
    ['x/2/3/4', '((x/2)/3)/4'],
    ['x/2/3 = 2', '(x/2)/3 = 2'],
    ['12/2/3x', '(12/2)/3x'],
    ['x/2^3/4', '(x/(2^3))/4'],
    ['x/(2/3)', 'x/(2/3)'],
    ['x/\\frac{2}{3}', 'x/(2/3)'],
  ])('%s se lee %s', (s, esperado) => expect(texto(s)).toBe(esperado))

  it.each([
    ['12/2/3', 2],
    ['(12)/2/3', 2],
    ['(10+2)/2/3', 2],
    ['-12/2/3', -2],
    ['12/-2/3', -2],
    ['2·12/2/3', 4],
    ['\\frac{12}{2}/3', 2],
    ['12 ÷ 2 ÷ 3', 2],
    ['24/2/3/4', 1],
    ['120/2/3/4/5', 1],
    ['12/(2/3)', 18],
    ['6 ÷ 3/4', 8],
    ['6 · 3/4 · 2', 9],
    ['8/2 + 12/2/3', 6],
  ])('%s = %s', (s, v) => {
    const r = evaluar(leer(s).ast)
    expect(r.ok && r.valor.toString()).toBe(String(v))
  })
})

describe('"Es decir:" y la otra lectura', () => {
  it.each([
    ['3/4x + 1 = 7', '3/4 · x + 1 = 7', ['3/(4x) + 1 = 7']],
    ['3/4x+1=7', '3/4 · x + 1 = 7', ['3/(4x) + 1 = 7']],
    ['6 ÷ 2(1 + 2)', '(6 ÷ 2) · (1 + 2)', ['6 ÷ (2(1 + 2))']],
    ['6\\div2\\left(1+2\\right)', '(6 ÷ 2) · (1 + 2)', ['6 ÷ (2(1 + 2))']],
    ['6 ÷ 2x', '(6 ÷ 2) · x', ['6 ÷ (2x)']],
    ['6/2(1 + 2)', '6/2 · (1 + 2)', ['6/(2(1 + 2))']],
    ['-3^2', '−(3^2)', ['(−3)^2']],
    ['- {3}^{2}', '−(3^2)', ['(−3)^2']],
    ['2^3^2', '2^(3^2)', ['(2^3)^2']],
    ['2^4/2', '(2^4)/2', ['2^(4/2)']],
    ['x^2/3', '(x^2)/3', ['x^(2/3)']],
    ['x^1/2', '(x^1)/2', ['x^(1/2)']],
    ['x^1/2 + 3', '(x^1)/2 + 3', ['x^(1/2) + 3']],
    ['x/2^3^2', 'x/(2^(3^2))', ['x/((2^3)^2)']],
    ['x^-1/2', '(x^(−1))/2', ['x^(−1/2)']],
    ['x^10/3', '(x^10)/3', ['x^(10/3)']],
    ['-3/4x = 6', '(−3/4) · x = 6', ['(−3)/(4x) = 6']],
    ['1/2x + 1/3x = 5', '1/2 · x + 1/3 · x = 5', ['1/(2x) + 1/(3x) = 5']],
    ['1/2x(x+1)', '1/2 · x(x + 1)', ['1/(2x(x + 1))']],
  ])('%s: es decir %s', (s, claro, otras) => {
    expect(lecturas(s)).toEqual([claro, otras])
  })

  it('no avisa cuando el problema es claro', () => {
    for (const s of ['2x', 'xy', '2(x + 1)', '(x+1)(x-1)', '3/4 + 5/6', '(3/4)x = 6', '3/(4x)', '\\frac{3}{4}x+1=7', '\\frac{2^4}{2}', 'x^{2}/3', 'x^(2/3)', '2^{3^{2}}', '(-3)^2', 'x^10', 'x^-1', '6 ÷ 3/4', '5x/2 = 3'])
      expect([s, leer(s).avisos.map((a) => a.id)]).toEqual([s, []])
  })

  it('nombra la letra, no siempre x', () => {
    expect(leer('3/4y = 6').avisos[0]).toMatchObject({ mensaje: expect.stringContaining('la y no está abajo'), pregunta: expect.stringContaining('¿La y va abajo?') })
  })

  it('en miles de entradas: aclarar no cambia el valor, y la otra lectura se puede leer y es distinta', () => {
    const valor = (n: Nodo): string => {
      if (n.tipo === 'igual') return `${valor(n.izq)}=${valor(n.der)}`
      let m: Nodo = n
      for (const [letra, v] of [['x', 5], ['y', 7], ['a', 3]] as const) m = sustituir(m, letra, Fraction.of(v))
      const r = evaluar(m)
      return r.ok ? r.valor.toString() : 'no'
    }
    let vistas = 0
    const malas: string[] = []
    for (const s of entradasDelParser()) {
      const l = leerProblema(s)
      if (!l.ok || l.avisos.length === 0) continue
      vistas++
      if (valor(aclarar(l.ast, l.avisos)) !== valor(l.ast)) malas.push(`valor: ${s}`)
      for (const a of l.avisos) {
        const o = leerProblema(a.otra)
        // "12 1/2" dentro de la otra lectura: la app pregunta si es un número mixto, así que no hay botón.
        if (!o.ok) {
          if (o.error.tipo !== 'mixto-ambiguo') malas.push(`no se lee: ${s} → ${a.otra}`)
        } else if (textoDe(o.ast) === textoDe(l.ast)) malas.push(`igual: ${s} → ${a.otra}`)
      }
    }
    expect(vistas).toBeGreaterThan(1000)
    expect(malas.slice(0, 20)).toEqual([])
  })
})
