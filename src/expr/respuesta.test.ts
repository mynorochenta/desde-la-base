import { describe, expect, it } from 'vitest'
import { conceptos, type ConceptoId } from '../content/concepts'
import { generar, plantillas } from '../content/generators'
import type { Fraction } from '../engine/fraction'
import { leerRespuesta as viejo } from '../engine/parse'
import { crearRng } from '../engine/rng'
import { motor as aritmetica } from '../motores/aritmetica/motor'
import { motor as ecuacion } from '../motores/ecuacion-lineal/motor'
import { leerProblema } from './parse'
import { leerRespuesta as nuevo } from './respuesta'

/**
 * Etapa 1 de la unificación: el lector de respuestas nuevo (sobre el parser
 * de src/expr) tiene que dar exactamente lo mismo que el viejo
 * (src/engine/parse.ts) con todo lo que se puede escribir en Aprender y en
 * "Revisar mi respuesta" de Resolver: el valor, el tipo, si está
 * simplificada y el mensaje.
 */

type Resumen = string

/** Todo lo que la pantalla usa de una lectura, en una línea fácil de comparar. */
function resumir(leer: (s: string) => ReturnType<typeof viejo>, s: string): Resumen {
  try {
    const r = leer(s)
    return r.ok ? `ok ${r.valor.toString()} ${r.tipo} ${r.simplificada}` : `error ${r.mensaje}`
  } catch (e) {
    return `lanza ${e instanceof Error ? e.constructor.name : 'algo'}`
  }
}

function diferencias(entradas: Iterable<string>): string[] {
  const r: string[] = []
  for (const s of entradas) {
    const a = resumir(viejo, s)
    const b = resumir(nuevo, s)
    if (a !== b) r.push(`${JSON.stringify(s)}\n  viejo: ${a}\n  nuevo: ${b}`)
  }
  return r
}

const comparar = (entradas: Iterable<string>) => {
  const d = diferencias(entradas)
  expect(d.slice(0, 30).join('\n'), `${d.length} diferencias`).toBe('')
}

/** Formas en que alguien puede escribir un valor: 3/4, -3/4, 3/-4, 6/8, 0.75, 0,75, mixtos… */
function formasDe(v: Fraction): string[] {
  const n = v.num
  const d = v.den
  const abs = Math.abs(n)
  const signo = n < 0 ? '-' : ''
  const r = [v.toString(), `${n}`, `${n}/${d}`, `${-n}/-${d}`, `${n * 2}/${d * 2}`, `${n}/${d}`.replace('-', '−'), ` ${v.toString()} `, `${signo} ${abs}/${d}`]
  if (d === 1) r.push(`${n}/1`, `+${n}`, `${signo}${abs}.0`)
  if (abs > d && d > 1) {
    const e = Math.floor(abs / d)
    r.push(`${signo}${e} ${abs % d}/${d}`, `${signo}${e}  ${abs % d} / ${d}`, `${signo}${e} ${(abs % d) * 2}/${d * 2}`, `${signo}${e}${abs % d}/${d}`)
  }
  // Decimal exacto, con punto y con coma.
  let k = d
  while (k % 2 === 0) k /= 2
  while (k % 5 === 0) k /= 5
  if (k === 1 && d > 1) {
    const dec = (abs / d).toString()
    r.push(`${signo}${dec}`, `${signo}${dec.replace('.', ',')}`, `${signo}${dec.replace(/^0/, '')}`)
  }
  return r
}

describe('leerRespuesta nuevo = viejo', () => {
  it('casos que escriben usuarios reales', () => {
    comparar([
      // decimales con punto y con coma
      '0.5', '0,5', '-0.5', '−0,5', '.5', ',5', '-.75', '5.', '5,', '1.2.3', '0.1234567', '0.123456', '1234567890.5',
      // mixtos, también negativos
      '1 1/2', '-1 1/2', '−1 1/2', '- 1 1/2', '1  1/2', '1 1 / 2', '-1 -1/2', '1 -1/2', '1 0/2', '1 5/2', '2 2/4', '1 1/0',
      // espacios de más
      '  7 ', ' - 3', '+ 3', '3 / 4', '3/ -4', '3/- 4', '1 2', '12 ', '\t5\n', '5 ', '1 1/2',
      // signos menos de otros teclados
      '−4', '–4', '—4', '‐4', '−3/4', '3/−4', '−3/−4',
      // fracciones negativas
      '-3/4', '3/-4', '-3/-4', '+3/4', '3/+4', '-0', '0/5', '-0/5', '5/1', '4/6', '3/0', '0/0', '÷', '3÷4', '3⁄4', '3∕4',
      // vacías o con letras
      '', ' ', '   ', 'x', 'x=3', 'x = 3', 'X = -2', 'tres', '3x', 'x3', '1/2x', 'abc', 'no', 'no está definido', 'indefinido',
      // otras cosas raras
      '--3', '+-3', '-+3', '++3', '1/2/3', '2^2', '(3)', '2+3', '3*4', '3·4', '3:4', '3²', '\\frac{1}{2}', '1/2 1/2', '1 1/2 1', '½',
      '123456789', '1234567890', '123456789/987654321', '999999999 1/2', '9999999 99/99999999',
    ])
  })

  it('todas las combinaciones del teclado de Aprender hasta 5 teclas', () => {
    const teclas = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9', '-', '/', ' ']
    const todas = function* () {
      let nivel = ['']
      for (let largo = 1; largo <= 5; largo++) {
        const siguiente: string[] = []
        for (const base of nivel) for (const t of teclas) siguiente.push(base + t)
        yield* siguiente
        nivel = siguiente
      }
    }
    comparar(todas())
  })

  it('textos al azar con teclas del teléfono y de la computadora, hasta 14 caracteres', () => {
    const teclas = [...'0123456789', '-', '−', '/', ' ', ' ', '.', ',', '+', 'x', '=', '÷', '\t', '(', ')', '^']
    const r = crearRng(20261129)
    const entradas: string[] = []
    for (let i = 0; i < 200_000; i++) {
      let s = ''
      const largo = r.int(1, 14)
      for (let k = 0; k < largo; k++) s += r.pick(teclas)
      entradas.push(s)
    }
    comparar(entradas)
  })

  it('respuestas correctas y equivocadas de cada generador de Aprender', () => {
    const entradas: string[] = []
    for (const concepto of Object.keys(conceptos) as ConceptoId[]) {
      for (const tipo of Object.keys(plantillas[concepto])) {
        for (let semilla = 1; semilla <= 300; semilla++) {
          const ej = generar(concepto, semilla, tipo)
          entradas.push(...formasDe(ej.respuesta), ...formasDe(ej.respuesta.neg()))
          if (!ej.respuesta.isZero()) entradas.push(...formasDe(ej.respuesta.inv()))
          for (const e of ej.errores) entradas.push(...formasDe(e.valor))
        }
      }
    }
    comparar(entradas)
  })

  it('respuestas de "Revisar mi respuesta" en Resolver', () => {
    const problemas = ['3/4 + 5/6', '2 + 3 · 4', '-3^2 + (-2)^3', '6 ÷ 2(1 + 2)', '2x - 1 = 8x + 11', '3(x + 2) = 2x - 5', '5x/2 = 3', 'x/3 + 1/2 = 2']
    const entradas: string[] = []
    for (const texto of problemas) {
      const l = leerProblema(texto)
      if (!l.ok) throw new Error(texto)
      for (const m of [aritmetica, ecuacion]) {
        const p0 = m.detectar(l.ast)
        if (!p0) continue
        for (let semilla = 0; semilla < 150; semilla++) {
          const p = semilla === 0 ? p0 : m.parecido(p0, semilla)
          if (!p) continue
          const s = m.resolver(p)
          const valor = s.resultado.tipo === 'valor' || s.resultado.tipo === 'solucion' ? s.resultado.valor : null
          if (!valor) continue
          for (const forma of [...formasDe(valor), ...formasDe(valor.neg())]) {
            // Lo que escribe el estudiante y lo que queda después de quitar "x =".
            entradas.push(forma, `x = ${forma}`, `x=${forma}`, `X = ${forma}`, forma.trim())
          }
        }
      }
    }
    entradas.push('no está definido', 'no tiene solución', 'infinitas', 'x', 'x =', '= 3')
    comparar(entradas)
  })
})
