import { describe, expect, it } from 'vitest'
import { Fraction } from '../engine/fraction'
import { leerProblema } from '../expr/parse'
import { ERRORES as VIEJOS_ARIT, evaluarCon } from '../motores/aritmetica/errores'
import { erroresPosibles as viejosEcuacion } from '../motores/ecuacion-lineal/errores'
import { analizar, forma } from '../motores/ecuacion-lineal/lineal'
import * as E from './ecuacion'
import { evaluarConError } from './evaluar-con-error'
import { problemasDeResolver } from './huellas.casos'

/**
 * Comparación directa del cálculo viejo de los motores con el catálogo nuevo,
 * mientras los dos existen. Se borra cuando se borra el código viejo; las
 * huellas (huellas.test.ts) se quedan.
 */
const problemas = () =>
  [...problemasDeResolver()].filter((t) => !t.startsWith('@')).flatMap((t) => {
    const l = leerProblema(t)
    return l.ok ? [l.ast] : []
  })

describe('el catálogo calcula lo mismo que los motores', () => {
  it('aritmética: cada error en cada problema', () => {
    let n = 0
    for (const ast of problemas()) {
      for (const e of VIEJOS_ARIT) {
        const viejo = evaluarCon(ast, e.id)
        const nuevo = evaluarConError(ast, e.id)
        expect(nuevo?.toString() ?? null, `${e.id}`).toBe(viejo?.toString() ?? null)
        if (viejo) n++
      }
    }
    expect(n).toBeGreaterThan(1000)
  })

  it('ecuaciones: la lista completa, en el mismo orden', () => {
    let n = 0
    for (const ast of problemas()) {
      const viejo = viejosEcuacion(ast).map((e) => `${e.id}=${e.valor.toString()}`)
      const an = analizar(ast)
      const nuevo: string[] = []
      if (an.ok) {
        const fi = forma(an.izq)
        const fd = forma(an.der)
        const f: E.FormaLineal = { a: fi.a, b: fi.b, c: fd.a, d: fd.b }
        const correcto = E.despejar(f)
        const vistos: Fraction[] = []
        const agregar = (id: string, v: Fraction | null) => {
          if (!v || (correcto && v.equals(correcto)) || vistos.some((x) => x.equals(v))) return
          vistos.push(v)
          nuevo.push(`${id}=${v.toString()}`)
        }
        agregar('distribuir', E.parentesisMal(ast, 'distribuir-uno'))
        agregar('menos-parentesis', E.parentesisMal(ast, 'menos-uno'))
        agregar('signo-x', E.signoX(f))
        agregar('signo-numero', E.signoNumero(f))
        for (const v of E.dividirUnTermino(f)) agregar('dividir-un-termino', v)
        agregar('restar-coeficiente', E.restarCoeficiente(f))
        agregar('dividir-al-reves', E.dividirAlReves(f))
        agregar('signo-division', E.signoDivision(f))
      }
      expect(nuevo).toEqual(viejo)
      n += viejo.length
    }
    expect(n).toBeGreaterThan(1000)
  })
})
