import { Fraction } from '../engine/fraction'
import type { Nodo } from '../expr/ast'
import { potencia } from '../expr/evaluar'
import * as A from './aritmetica'

/**
 * Evalúa un problema completo cometiendo un solo error del catálogo
 * (errores/aritmetica.ts). Lo usa "Revisar mi respuesta" de la aritmética:
 * si el resultado coincide con lo que escribió el estudiante, probablemente
 * cometió ese error.
 */

export type ErrorAritmetica =
  | 'izquierda-a-derecha'
  | 'suma-directa-fracciones'
  | 'entero-mas-fraccion'
  | 'resta-negativo'
  | 'menos-por-menos'
  | 'potencia-por-base'
  | 'potencia-negativa'
  | 'potencia-cero'
  | 'menos-potencia'
  | 'division-sin-voltear'

class Corte extends Error {}

/** null si el error no aplica: el valor no sale o la cuenta no tiene ese error. */
const o = (v: Fraction | null, marca: () => void): Fraction | null => {
  if (v) marca()
  return v
}

/** Evalúa el problema cometiendo un solo error. null si ese error no aplica o no se puede calcular. */
export function evaluarConError(n: Nodo, error: ErrorAritmetica): Fraction | null {
  let aplico = false
  const marca = () => {
    aplico = true
  }

  const ev = (m: Nodo): Fraction => {
    switch (m.tipo) {
      case 'num':
        return Fraction.of(m.valor)
      case 'mixto':
        return Fraction.of(m.entero * m.den + m.num, m.den)
      case 'var':
      case 'igual':
        throw new Corte()
      case 'par':
        return ev(m.arg)
      case 'neg': {
        if (error === 'menos-potencia' && m.arg.tipo === 'pot' && m.arg.base.tipo === 'num') {
          marca()
          return A.menosPotencia(ev(m.arg.base), exponente(ev(m.arg.exp)))
        }
        return ev(m.arg).neg()
      }
      case 'pot':
        return pot(ev(m.base), ev(m.exp))
      case 'frac': {
        const d = ev(m.den)
        if (d.isZero()) throw new Corte()
        return ev(m.num).div(d)
      }
      default:
        break
    }
    if (error === 'izquierda-a-derecha' && (m.tipo === 'suma' || m.tipo === 'resta' || m.tipo === 'producto' || m.tipo === 'division')) {
      return cadena(m)
    }
    return binaria(m.tipo, ev(m.izq), ev(m.der))
  }

  const binaria = (tipo: A.Operacion, a: Fraction, b: Fraction): Fraction => {
    if (tipo === 'suma' || tipo === 'resta') {
      const v =
        error === 'suma-directa-fracciones'
          ? A.sumaDirectaSimplificada(a, b, tipo)
          : error === 'entero-mas-fraccion'
            ? A.enteroSoloArriba(a, b, tipo)
            : error === 'resta-negativo' && tipo === 'resta'
              ? A.restaNegativo(a, b)
              : null
      return o(v, marca) ?? A.operar(tipo, a, b)
    }
    if (tipo === 'division' && b.isZero()) throw new Corte()
    const bien = A.operar(tipo, a, b)
    const v =
      error === 'division-sin-voltear' && tipo === 'division'
        ? A.divisionSinVoltear(a, b)
        : error === 'menos-por-menos'
          ? A.menosPorMenos(a, b, bien)
          : null
    return o(v, marca) ?? bien
  }

  const exponente = (e: Fraction): number => {
    if (!e.isInteger() || Math.abs(e.num) > 12) throw new Corte()
    return e.num
  }

  const pot = (b: Fraction, e: Fraction): Fraction => {
    const k = exponente(e)
    const v =
      error === 'potencia-por-base'
        ? A.potenciaPorBase(b, k)
        : error === 'potencia-negativa'
          ? A.potenciaNegativa(b, k)
          : error === 'potencia-cero'
            ? A.potenciaCero(b, k)
            : null
    return o(v, marca) ?? potencia(b, k)
  }

  /** Sin jerarquía: junta toda la cadena de + − · ÷ y la hace de izquierda a derecha. */
  const cadena = (m: Nodo): Fraction => {
    const operandos: Nodo[] = []
    const ops: A.Operacion[] = []
    const aplanar = (x: Nodo) => {
      if (x.tipo === 'suma' || x.tipo === 'resta' || x.tipo === 'producto' || x.tipo === 'division') {
        aplanar(x.izq)
        ops.push(x.tipo)
        aplanar(x.der)
      } else operandos.push(x)
    }
    aplanar(m)
    const valores = operandos.map(ev)
    if (ops.some((op, i) => op === 'division' && valores[i + 1].isZero())) throw new Corte()
    if (ops.length > 1) marca()
    return A.deIzquierdaADerecha(valores, ops)
  }

  try {
    const r = ev(n)
    return aplico ? r : null
  } catch {
    return null
  }
}
