import { Fraction } from '../engine/fraction'
import { hijos, type Nodo } from '../expr/ast'
import { potencia } from '../expr/evaluar'
import * as A from './aritmetica'
import { signoCambiado } from './generales'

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
  | 'signo-producto'
  | 'potencia-por-base'
  | 'potencia-negativa'
  | 'potencia-cero'
  | 'menos-potencia'
  | 'division-sin-voltear'

/**
 * Algunos errores se pueden cometer de varias formas, y cada forma da su
 * propio valor:
 * - sumar arriba con arriba: primero, la forma que Resolver ya detectaba, en
 *   todas las sumas y restas; después, cada una de las cuatro formas en una
 *   sola suma o resta de dos fracciones escritas, si es creíble
 *   (sumaDirectaCreible);
 * - signo del producto o del cociente: primero, el signo al revés en todos
 *   los productos y cocientes de dos negativos ("menos por menos da menos");
 *   después, el signo al revés en un solo producto o cociente con al menos
 *   un número negativo, uno por uno.
 */
export type Variante =
  | { tipo: 'unica' }
  | { tipo: 'suma-directa'; forma: A.FormaSumaDirecta }
  | { tipo: 'suma-directa-en'; forma: A.FormaSumaDirecta; indice: number }
  | { tipo: 'signo-dos-negativos' }
  | { tipo: 'signo-en'; indice: number }

/** Con qué números se equivocó el signo: lo usa el texto de la regla del signo. */
export type DetalleSigno = { negativos: 0 | 1 | 2; op: 'producto' | 'division' }

/**
 * Sumar arriba y abajo cometido solo en restas: qué se hizo abajo (restar,
 * como arriba, o sumar). Lo usa el texto: "restaste arriba con arriba y abajo
 * con abajo" o "restaste arriba pero sumaste abajo". Si el error también se
 * cometió en una suma, no va.
 */
export type DetalleResta = { abajo: 'resta' | 'suma' }

export type ConError = { valor: Fraction; signo?: DetalleSigno; resta?: DetalleResta }

/**
 * Las formas de cometer el error en este problema, en el orden en que se
 * prueban. `nueva` marca las formas que Resolver no detectaba antes de
 * juntar las dos secciones: se prueban después de todos los demás errores.
 */
export function variantes(n: Nodo, error: ErrorAritmetica): Array<{ variante: Variante; nueva: boolean }> {
  if (error === 'suma-directa-fracciones') {
    // La forma de antes, en todas las sumas y restas; después, cada forma en
    // una sola suma o resta de dos fracciones escritas (ver sumaDirectaCreible).
    const k = contar(n, (m) => m.tipo === 'suma' || m.tipo === 'resta')
    const r: Array<{ variante: Variante; nueva: boolean }> = [{ variante: { tipo: 'suma-directa', forma: A.FORMA_ANTERIOR_RESOLVER }, nueva: false }]
    for (const forma of A.FORMAS_SUMA_DIRECTA) {
      for (let indice = 0; indice < k; indice++) r.push({ variante: { tipo: 'suma-directa-en', forma, indice }, nueva: true })
    }
    return r
  }
  if (error === 'signo-producto') {
    const k = contar(n, (m) => m.tipo === 'producto' || m.tipo === 'division')
    // De afuera hacia adentro: si el signo de todo el resultado quedó al
    // revés, el texto habla de la última operación.
    const uno = Array.from({ length: k }, (_, i) => ({ variante: { tipo: 'signo-en' as const, indice: k - 1 - i }, nueva: true }))
    return [{ variante: { tipo: 'signo-dos-negativos' }, nueva: false }, ...uno]
  }
  return [{ variante: { tipo: 'unica' }, nueva: false }]
}

/** Cuántos nodos del árbol cumplen la condición. */
function contar(n: Nodo, es: (m: Nodo) => boolean): number {
  return (es(n) ? 1 : 0) + hijos(n).reduce((t, h) => t + contar(h, es), 0)
}

/**
 * Los valores distintos a los que lleva el error, en orden y sin repetir
 * (gana la primera forma): solo las formas de antes, o solo las nuevas.
 */
export function valoresConError(n: Nodo, error: ErrorAritmetica, nuevas = false): ConError[] {
  const r: ConError[] = []
  for (const { variante, nueva } of variantes(n, error)) {
    if (nueva !== nuevas) continue
    const e = evaluarVariante(n, error, variante)
    if (e && !r.some((x) => x.valor.equals(e.valor))) r.push(e)
  }
  return r
}

class Corte extends Error {}

/** Lo que escribió la persona, si es una fracción de números: 2/4, −2/4 o (−2)/4. */
/** ¿Es una fracción de números escrita en el problema, como 2/4 o −3/5 (no el resultado de otra cuenta)? */
function esFraccionEscrita(m: Nodo): boolean {
  let x = m
  while (x.tipo === 'par' || x.tipo === 'neg') x = x.arg
  if (x.tipo !== 'frac') return false
  let num = x.num
  while (num.tipo === 'par' || num.tipo === 'neg') num = num.arg
  return num.tipo === 'num' && x.den.tipo === 'num' && x.den.valor !== 0
}

function escritaDe(m: Nodo, valor: Fraction): A.Escrita {
  let x = m
  let signo = 1
  while (x.tipo === 'par' || x.tipo === 'neg') {
    if (x.tipo === 'neg') signo = -signo
    x = x.arg
  }
  if (x.tipo === 'frac') {
    let num = x.num
    while (num.tipo === 'par' || num.tipo === 'neg') {
      if (num.tipo === 'neg') signo = -signo
      num = num.arg
    }
    if (num.tipo === 'num' && x.den.tipo === 'num' && x.den.valor !== 0) return { n: signo * num.valor, d: x.den.valor }
  }
  return { n: valor.num, d: valor.den }
}

/** null si el error no aplica: el valor no sale o la cuenta no tiene ese error. */
const o = (v: Fraction | null, marca: () => void): Fraction | null => {
  if (v) marca()
  return v
}

/**
 * Evalúa el problema cometiendo un solo error, con la forma que Resolver
 * ya detectaba (ver Variante). null si ese error no aplica o no se puede calcular.
 */
export function evaluarConError(n: Nodo, error: ErrorAritmetica): Fraction | null {
  return evaluarVariante(n, error, variantes(n, error)[0].variante)?.valor ?? null
}

/** Evalúa el problema cometiendo el error de una sola forma. null si no aplica o no se puede calcular. */
export function evaluarVariante(n: Nodo, error: ErrorAritmetica, variante: Variante): ConError | null {
  let aplico = false
  let signo: DetalleSigno | undefined
  // En qué operaciones se cometió el error de sumar arriba y abajo.
  let enSuma = false
  let enResta = false
  const directa = (tipo: 'suma' | 'resta', v: Fraction | null) => {
    if (v && tipo === 'suma') enSuma = true
    if (v && tipo === 'resta') enResta = true
    return v
  }
  let productos = 0
  let sumas = 0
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
    const a = ev(m.izq)
    const b = ev(m.der)
    if (variante.tipo === 'suma-directa-en' && (m.tipo === 'suma' || m.tipo === 'resta')) {
      // El error en una sola operación: las demás se hacen bien.
      const i = sumas++
      const v =
        i === variante.indice && esFraccionEscrita(m.izq) && esFraccionEscrita(m.der)
          ? directa(m.tipo, A.sumaDirectaCreible(escritaDe(m.izq, a), escritaDe(m.der, b), m.tipo, variante.forma))
          : null
      return o(v, marca) ?? A.operar(m.tipo, a, b)
    }
    if (variante.tipo === 'suma-directa' && (m.tipo === 'suma' || m.tipo === 'resta')) {
      return o(directa(m.tipo, A.sumaDirecta(escritaDe(m.izq, a), escritaDe(m.der, b), m.tipo, variante.forma)), marca) ?? A.operar(m.tipo, a, b)
    }
    return binaria(m.tipo, a, b)
  }

  const binaria = (tipo: A.Operacion, a: Fraction, b: Fraction): Fraction => {
    if (tipo === 'suma' || tipo === 'resta') {
      const v =
        error === 'entero-mas-fraccion'
            ? A.enteroSoloArriba(a, b, tipo)
            : error === 'resta-negativo' && tipo === 'resta'
              ? A.restaNegativo(a, b)
              : null
      return o(v, marca) ?? A.operar(tipo, a, b)
    }
    if (tipo === 'division' && b.isZero()) throw new Corte()
    const bien = A.operar(tipo, a, b)
    const indice = productos++
    if (error === 'signo-producto') {
      const toca =
        variante.tipo === 'signo-dos-negativos'
          ? a.num < 0 && b.num < 0
          : // Una sola operación, y solo si hay un negativo: con dos positivos no es la regla del signo.
            variante.tipo === 'signo-en' && variante.indice === indice && (a.num < 0 || b.num < 0)
      const v = toca ? signoCambiado(bien) : null
      if (v && !signo) signo = { negativos: A.negativos(a, b), op: tipo }
      return o(v, marca) ?? bien
    }
    const v = error === 'division-sin-voltear' && tipo === 'division' ? A.divisionSinVoltear(a, b) : null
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
    const valor = ev(n)
    if (!aplico) return null
    const r: ConError = { valor }
    if (signo) r.signo = signo
    if (enResta && !enSuma && (variante.tipo === 'suma-directa' || variante.tipo === 'suma-directa-en')) {
      r.resta = { abajo: variante.forma.abajo === 'misma' ? 'resta' : 'suma' }
    }
    return r
  } catch {
    return null
  }
}
