import { describe, expect, it } from 'vitest'
import { conceptos, type ConceptoId } from '../content/concepts'
import { generar, plantillas } from '../content/generators'
import { fraccionesMultiplicacion, fraccionesSuma } from '../content/generators/fracciones'
import { signos } from '../content/generators/signos'
import type { Plantilla } from '../content/generators/tipos'
import { armar } from '../engine/ejercicio'
import { Fraction } from '../engine/fraction'
import type { Rng } from '../engine/rng'
import { verificar } from '../engine/verify'
import { evaluar } from '../expr/evaluar'
import { leerProblema } from '../expr/parse'
import type { Nodo } from '../expr/ast'
import { ejercicioDe, motor as aritmetica } from '../motores/aritmetica/motor'
import { motor as ecuacion } from '../motores/ecuacion-lineal/motor'
import { resolverEcuacion } from '../motores/ecuacion-lineal/pasos'
import { FORMAS_SUMA_DIRECTA, sumaDirecta } from './aritmetica'
import { problemasDeResolver } from './huellas.casos'

/**
 * Los tres errores que antes cada sección calculaba distinto (sumar arriba y
 * abajo, el mismo error al restar, y el signo del producto o del cociente)
 * ahora se detectan igual en Aprender y en "Revisar mi respuesta".
 */

/** Un Rng que da los números en el orden escrito: así se arma un ejercicio de Aprender con números elegidos. */
function guion(valores: number[]): Rng {
  let i = 0
  const sig = () => {
    if (i >= valores.length) throw new Error('El guion se quedó sin números')
    return valores[i++]
  }
  return {
    next: sig,
    int: sig,
    nonZero: sig,
    bool: () => sig() === 1,
    signo: () => (sig() < 0 ? -1 : 1),
    pick: <T,>(xs: readonly T[]) => xs[sig()],
  } as Rng
}

const aprender = (plantilla: Plantilla, valores: number[]) => armar('prueba', 0, plantilla(guion(valores)))

const resolver = (s: string, respuesta: string) => {
  const l = leerProblema(s)
  if (!l.ok) throw new Error(s)
  const p = aritmetica.detectar(l.ast)
  if (!p) throw new Error(s)
  return aritmetica.revisar(p, respuesta)
}

// mismoDenominador: d, a, c, resta (1 = sí). distintoDenominador: d y n de cada una, resta.
const MISMO = fraccionesSuma.mismoDenominador
const DISTINTO = fraccionesSuma.distintoDenominador

describe('sumar arriba con arriba y abajo con abajo', () => {
  it.each([
    ['2/4 + 1/4', [4, 2, 1, 0], '3/8'],
    ['2/4 + 1/4', [4, 2, 1, 0], '1/3'],
    ['3/6 + 2/6', [6, 3, 2, 0], '5/12'],
    ['3/6 + 2/6', [6, 3, 2, 0], '2/5'],
    ['5/7 - 2/7', [7, 5, 2, 1], '3/14'],
  ])('mismo denominador: %s con respuesta %s', (s, valores, respuesta) => {
    const ej = aprender(MISMO, valores)
    expect(verificar(ej, respuesta)).toMatchObject({ estado: 'incorrecto', errorId: 'opero-denominadores' })
    expect(resolver(s, respuesta)).toMatchObject({ estado: 'incorrecto', errorId: 'suma-directa-fracciones' })
  })

  it.each([
    ['3/8 - 1/3', [8, 3, 3, 1, 1], '2/5', 'Los de abajo no se restan.'],
    ['3/8 - 1/3', [8, 3, 3, 1, 1], '2/11', 'Los de abajo no se suman.'],
    ['1/2 + 1/3', [2, 1, 3, 1, 0], '2/5', 'Los de abajo no se suman.'],
  ])('distinto denominador: %s con respuesta %s', (s, valores, respuesta, texto) => {
    const ej = aprender(DISTINTO, valores)
    const r = verificar(ej, respuesta)
    expect(r).toMatchObject({ estado: 'incorrecto', errorId: 'suma-denominadores' })
    expect(r.mensaje).toContain(texto)
    expect(resolver(s, respuesta)).toMatchObject({ estado: 'incorrecto', errorId: 'suma-directa-fracciones' })
  })

  it('en una resta con el mismo denominador, restar abajo da 0 y se ignora', () => {
    const forma = { escrita: true, abajo: 'misma' } as const
    expect(sumaDirecta({ n: 5, d: 7 }, { n: 2, d: 7 }, 'resta', forma)).toBeNull()
    const ej = aprender(MISMO, [7, 5, 2, 1])
    expect(ej.errores.map((e) => e.valor.toString())).toEqual(['3/14'])
  })

  describe('en una resta, el texto dice lo que hizo el estudiante', () => {
    const FIN_RESOLVER = 'Para sumar o restar fracciones, primero necesitan el mismo denominador; después se restan solo los de arriba.'
    it.each([
      ['3/8 - 1/3', '2/5', `Parece que restaste arriba con arriba y abajo con abajo. ${FIN_RESOLVER}`],
      ['3/8 - 1/3', '2/11', `Parece que restaste arriba pero sumaste abajo. ${FIN_RESOLVER}`],
      ['5/7 - 2/7', '3/14', `Parece que restaste arriba pero sumaste abajo. ${FIN_RESOLVER}`],
      ['1 + (5/6 - 1/2)', '2', `Parece que restaste arriba con arriba y abajo con abajo. ${FIN_RESOLVER}`],
      ['1 + (5/6 - 1/2)', '3/2', `Parece que restaste arriba pero sumaste abajo. ${FIN_RESOLVER}`],
    ])('Resolver: %s con respuesta %s', (s, respuesta, mensaje) => {
      expect(resolver(s, respuesta)).toMatchObject({ estado: 'incorrecto', errorId: 'suma-directa-fracciones', mensaje })
    })

    it.each([
      [DISTINTO, [8, 3, 3, 1, 1], '2/5', 'Parece que restaste arriba con arriba y abajo con abajo. Los de abajo no se restan. Primero busca un denominador común: 8 y 3 caben los dos en 24.'],
      [DISTINTO, [8, 3, 3, 1, 1], '2/11', 'Parece que restaste arriba pero sumaste abajo. Los de abajo no se suman. Primero busca un denominador común: 8 y 3 caben los dos en 24.'],
      [MISMO, [7, 5, 2, 1], '3/14', 'Parece que restaste arriba pero sumaste abajo. Cuando el número de abajo es el mismo, no se suma: se queda igual. Solo restas los de arriba.'],
    ])('Aprender: respuesta %#', (plantilla, valores, respuesta, mensaje) => {
      expect(verificar(aprender(plantilla, valores), respuesta)).toMatchObject({ estado: 'incorrecto', mensaje })
    })

    it('en una suma el texto no cambia', () => {
      expect(resolver('2/4 + 1/4', '3/8').mensaje).toBe(
        'Parece que sumaste arriba con arriba y abajo con abajo. Para sumar o restar fracciones, primero necesitan el mismo denominador; después se suman solo los de arriba.',
      )
      expect(verificar(aprender(MISMO, [4, 2, 1, 0]), '3/8').mensaje).toBe(
        'Cuando el número de abajo es el mismo, no se suma: se queda igual. Solo sumas los de arriba.',
      )
      expect(verificar(aprender(DISTINTO, [2, 1, 3, 1, 0]), '2/5').mensaje).toBe(
        'Los de abajo no se suman. Primero busca un denominador común: 2 y 3 caben los dos en 6.',
      )
    })
  })

  it('solo las formas creíbles: en una sola operación, con fracciones escritas, sin 0 y con el de abajo positivo', () => {
    const general = { estado: 'incorrecto', errorId: null }
    // Da 0 por casualidad (1/10 − 1/2 simplificado → 0/8). Resolver ya lo
    // detectaba antes de este cambio con su forma de siempre (0/12), y se queda.
    expect(verificar(aprender(MISMO, [10, 1, 5, 1]), '0')).toMatchObject(general)
    expect(resolver('1/10 - 5/10', '0')).toMatchObject({ estado: 'incorrecto', errorId: 'suma-directa-fracciones' })
    // Restar abajo deja el de abajo negativo: (3 − 1)/(4 − 5).
    expect(resolver('3/4 - 1/5', '-2')).toMatchObject(general)
    // −9/2 sale de otra cuenta y 3/3 es un entero disfrazado.
    expect(resolver('(-3) ÷ 6 + (-4) - 3/3', '12')).toMatchObject(general)
    expect(resolver('6/3 - 1/4 - 6', '-37/7')).toMatchObject(general)
    // En una sola operación de un problema más largo, con el resto bien hecho: 1 + (1/2 + 1/3) → 1 + 2/5.
    expect(resolver('1 + (1/2 + 1/3)', '7/5')).toMatchObject({ estado: 'incorrecto', errorId: 'suma-directa-fracciones' })
  })

  it('no aplica si uno de los dos es entero', () => {
    for (const forma of FORMAS_SUMA_DIRECTA) {
      expect(sumaDirecta({ n: 2, d: 1 }, { n: 1, d: 4 }, 'suma', forma)).toBeNull()
    }
  })
})

describe('signo del producto o del cociente', () => {
  it.each([
    ['7 · (-2)', [7, 2, 1], '14', 'Revisa el signo. Cuando un número es negativo y el otro positivo, el resultado es negativo.'],
    ['-3 · (-4)', [3, 4, -1, -1], '-12', 'Revisa el signo. Negativo por negativo da positivo.'],
    ['(-5) · 3', [5, 3, -1, 1], '15', 'Revisa el signo. Cuando un número es negativo y el otro positivo, el resultado es negativo.'],
  ])('%s con respuesta %s', (s, valores, respuesta, mensaje) => {
    expect(verificar(aprender(signos.producto, valores), respuesta)).toMatchObject({ estado: 'incorrecto', errorId: 'signo-producto', mensaje })
    expect(resolver(s, respuesta)).toMatchObject({ estado: 'incorrecto', errorId: 'signo-producto', mensaje })
  })

  it.each([
    // División de Aprender: cociente, divisor, signo del cociente y (si hace falta) del divisor.
    ['14 ÷ (-2)', [7, 2, -1, -1], '7', 'Revisa el signo. Cuando un número es negativo y el otro positivo, el resultado es negativo.'],
    ['(-12) ÷ (-3)', [4, 3, 1], '-4', 'Revisa el signo. Negativo entre negativo da positivo.'],
  ])('%s con respuesta %s', (s, valores, respuesta, mensaje) => {
    expect(verificar(aprender(signos.division, valores), respuesta)).toMatchObject({ estado: 'incorrecto', errorId: 'signo-division', mensaje })
    expect(resolver(s, respuesta)).toMatchObject({ estado: 'incorrecto', errorId: 'signo-producto', mensaje })
  })

  it('dentro de un problema más largo señala el producto que tiene un negativo', () => {
    expect(resolver('10 + (-2) · 3', '16')).toMatchObject({
      estado: 'incorrecto',
      errorId: 'signo-producto',
      mensaje: 'Revisa el signo. Cuando un número es negativo y el otro positivo, el resultado es negativo.',
    })
    expect(resolver('4 + 4 · (-4)', '20')).toMatchObject({ estado: 'incorrecto', errorId: 'signo-producto' })
  })

  it('con dos positivos no es la regla del signo: queda el mensaje general', () => {
    // 2 + 3 · 4 → −10 sería cambiarle el signo a 3 · 4.
    expect(resolver('2 + 3 · 4', '-10')).toMatchObject({ estado: 'incorrecto', errorId: null })
    // Si todo el resultado quedó con el signo al revés, lo dice la regla general.
    expect(resolver('6 ÷ 2(1 + 2)', '-9')).toMatchObject({ estado: 'incorrecto', errorId: 'signo' })
    expect(resolver('2/3 · 4/5', '-8/15')).toMatchObject({ estado: 'incorrecto', errorId: 'signo' })
    // Aprender, multiplicación de fracciones sin negativos: x = 1/2, y = 3/4.
    const ej = aprender(fraccionesMultiplicacion.multiplicar, [2, 1, 4, 3, 0])
    expect(verificar(ej, '-3/8')).toMatchObject({ estado: 'incorrecto', errorId: 'signo', mensaje: 'El número está bien, pero revisa el signo.' })
  })

  it('un error que ya se detectaba sigue ganando: −6² ÷ 9 ÷ 6 con 2/3 es el signo de la potencia', () => {
    expect(resolver('-6^2 ÷ (7 + 2) ÷ (1 + 5)', '2/3')).toMatchObject({ estado: 'incorrecto', errorId: 'menos-potencia' })
  })
})

/** La respuesta correcta escrita sin simplificar: 1/3 → 2/6, 3/9, 7/21; 2 → 4/2, 6/3. */
const formasSinSimplificar = (r: Fraction) => [2, 3, 7].map((k) => `${r.num * k}/${r.den * k}`)

describe('una respuesta correcta nunca es un error', () => {
  it('3/6 − 1/6: 1/3 es correcto y 2/6 es "casi", en las dos secciones', () => {
    const ej = aprender(MISMO, [6, 3, 1, 1])
    expect(ej.errores.some((e) => e.valor.equals(Fraction.of(1, 3)))).toBe(false)
    expect(verificar(ej, '1/3').estado).toBe('correcto')
    expect(verificar(ej, '2/6').estado).toBe('casi')
    expect(resolver('3/6 - 1/6', '1/3').estado).toBe('correcto')
    expect(resolver('3/6 - 1/6', '2/6').estado).toBe('casi')
  })

  it('Aprender: cada plantilla con 400 semillas', () => {
    let revisadas = 0
    for (const concepto of Object.keys(conceptos) as ConceptoId[]) {
      for (const tipo of Object.keys(plantillas[concepto])) {
        for (let semilla = 1; semilla <= 400; semilla++) {
          const ej = generar(concepto, semilla, tipo)
          for (const e of ej.errores) expect(e.valor.equals(ej.respuesta)).toBe(false)
          const r = ej.respuesta
          expect(verificar(ej, r.toString()).estado).toBe('correcto')
          // Sin simplificar puede ser "casi", pero nunca un error.
          for (const t of formasSinSimplificar(r)) expect(verificar(ej, t).estado).not.toBe('incorrecto')
          revisadas++
        }
      }
    }
    expect(revisadas).toBeGreaterThan(5000)
  })

  it('Resolver: "Revisar mi respuesta" y "Practicar uno igual" con todos los problemas de las huellas', () => {
    let revisadas = 0
    for (const entrada of problemasDeResolver()) {
      const m0 = /^@([^:]+):(\d+):(.*)$/.exec(entrada)
      const texto = m0 ? m0[3] : entrada
      const l = leerProblema(texto)
      if (!l.ok) continue
      for (const m of [aritmetica, ecuacion] as const) {
        if (m0 && m.id !== m0[1]) continue
        const p0 = (m.detectar as (n: Nodo) => unknown)(l.ast)
        if (!p0) continue
        const p = m0 ? (m.parecido as (p: unknown, s: number) => unknown)(p0, Number(m0[2])) : p0
        if (!p) continue
        const ast = (m.expresion as (p: unknown) => Nodo)(p)
        const revisar = m.revisar as (p: unknown, s: string) => { estado: string }
        let correcta: Fraction | null = null
        if (m.id === 'aritmetica') {
          const v = evaluar(ast)
          correcta = v.ok ? v.valor : null
          const ej = ejercicioDe(ast)
          if (ej) for (const e of ej.errores) expect(e.valor.equals(ej.respuesta)).toBe(false)
        } else {
          const res = resolverEcuacion(ast).resultado
          correcta = res.tipo === 'solucion' ? res.valor : null
        }
        if (!correcta) continue
        expect(revisar(p, correcta.toString()).estado).toBe('correcto')
        for (const t of formasSinSimplificar(correcta)) expect(revisar(p, t).estado).not.toBe('incorrecto')
        revisadas++
      }
    }
    expect(revisadas).toBeGreaterThan(5000)
  }, 120_000)
})
