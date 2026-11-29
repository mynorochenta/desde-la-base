import { conceptos, type ConceptoId } from '../content/concepts'
import { generar, plantillas } from '../content/generators'
import { minis } from '../content/mini'
import { Fraction } from '../engine/fraction'
import { crearRng, type Rng } from '../engine/rng'
import { verificar } from '../engine/verify'
import type { Ejercicio } from '../engine/types'
import { leerProblema } from '../expr/parse'
import { evaluar } from '../expr/evaluar'
import type { Nodo } from '../expr/ast'
import { ejercicioDe, motor as aritmetica } from '../motores/aritmetica/motor'
import { motor as ecuacion } from '../motores/ecuacion-lineal/motor'
import { resolverEcuacion } from '../motores/ecuacion-lineal/pasos'
import { erroresPosibles as erroresDeEcuacion } from '../motores/ecuacion-lineal/mensajes'
import type { Revision } from '../motores/tipos'

/**
 * Entradas para las pruebas de huella de los errores típicos (solo pruebas).
 * Antes de mover el cálculo de los errores al catálogo (src/errores/), se
 * guardó lo que daba el código viejo con todas estas entradas. Si cambia una
 * sola línea, cambia la huella.
 */

export type Linea = [clave: string, resultado: string]

/** Huella de muchas líneas: "cantidad hash". Dos FNV-1a de 32 bits con semillas distintas. */
export function huella(lineas: Iterable<Linea>): string {
  let a = 0x811c9dc5
  let b = 0x01000193
  let n = 0
  for (const [clave, r] of lineas) {
    const linea = `${clave}\u0000${r}\u0001`
    for (let i = 0; i < linea.length; i++) {
      const c = linea.charCodeAt(i)
      a = Math.imul(a ^ c, 0x01000193)
      b = Math.imul(b ^ c, 0x5bd1e995)
    }
    n++
  }
  const hex = (x: number) => (x >>> 0).toString(16).padStart(8, '0')
  return `${n} ${hex(a)}${hex(b)}`
}

const resumirAprender = (r: ReturnType<typeof verificar>) =>
  r.estado === 'incorrecto' ? `${r.estado}|${r.errorId}|${r.mensaje}` : `${r.estado}|${r.mensaje}`

const resumirResolver = (r: Revision) =>
  r.estado === 'incorrecto' ? `${r.estado}|${r.errorId}|${r.paso ?? '-'}|${r.mensaje}` : `${r.estado}|${r.mensaje}`

/** Valores que vale la pena probar como respuesta: los típicos y unos al azar. */
function candidatos(correcta: Fraction | null, errores: Fraction[], r: Rng): Fraction[] {
  const v: Fraction[] = [...errores]
  if (correcta) {
    v.push(correcta, correcta.neg(), correcta.add(Fraction.uno), correcta.sub(Fraction.uno), correcta.mul(Fraction.of(2)))
    if (!correcta.isZero()) v.push(correcta.inv(), correcta.inv().neg())
  }
  for (let n = -20; n <= 20; n++) v.push(Fraction.of(n))
  for (let i = 0; i < 12; i++) v.push(Fraction.of(r.int(-30, 30), r.int(2, 12)))
  const vistos = new Set<string>()
  return v.filter((x) => {
    const k = x.toString()
    if (vistos.has(k)) return false
    vistos.add(k)
    return true
  })
}

/** La lista de errores que trae cada ejercicio de Aprender, tal cual. */
const listaDe = (ej: Ejercicio) => ej.errores.map((e) => `${e.id}=${e.valor.toString()}=${e.mensaje}`).join('¦')

/** Aprender: cada plantilla con muchas semillas, su lista de errores y cómo revisa muchas respuestas. */
export function* deAprender(semillas = 400): Generator<Linea> {
  const r = crearRng(20261129)
  for (const concepto of Object.keys(conceptos) as ConceptoId[]) {
    for (const tipo of Object.keys(plantillas[concepto])) {
      for (let semilla = 1; semilla <= semillas; semilla++) {
        const ej = generar(concepto, semilla, tipo)
        const clave = `${concepto}/${tipo}/${semilla}`
        yield [`${clave} errores`, listaDe(ej)]
        for (const v of candidatos(ej.respuesta, ej.errores.map((e) => e.valor), r)) {
          for (const texto of v.den === 1 ? [v.toString()] : [v.toString(), `${v.num * 2}/${v.den * 2}`]) {
            yield [`${clave} ${texto}`, resumirAprender(verificar(ej, texto))]
          }
        }
      }
    }
    // Sin tipo: como lo pide el diagnóstico.
    for (let semilla = 1; semilla <= semillas; semilla++) {
      const ej = generar(concepto, semilla)
      yield [`${concepto}/?/${semilla} errores`, `${ej.tipo}¦${listaDe(ej)}`]
    }
  }
}

/** Problemas de Resolver: ejemplos, mini lecciones, sus parecidos, los de Aprender y unos al azar. */
export function* problemasDeResolver(): Generator<string> {
  const base = [
    '3/4 + 5/6', '2 + 3 · 4', '-3^2 + (-2)^3', '6 ÷ 2(1 + 2)', '2x - 1 = 8x + 11', '3(x + 2) = 2x - 5', '5x/2 = 3', 'x/3 + 1/2 = 2',
    ...Object.values(minis).flatMap((m) => m.ejemplos.map((e) => e.problema)),
  ]
  for (const texto of base) {
    yield texto
    const l = leerProblema(texto)
    if (!l.ok) continue
    for (const m of [aritmetica, ecuacion] as const) {
      const p0 = (m.detectar as (n: Nodo) => unknown)(l.ast)
      if (!p0) continue
      for (let semilla = 1; semilla < 60; semilla++) {
        const p = (m.parecido as (p: unknown, s: number) => unknown)(p0, semilla)
        if (p) yield `@${m.id}:${semilla}:${texto}`
      }
    }
  }
  for (const concepto of Object.keys(conceptos) as ConceptoId[]) {
    for (const tipo of Object.keys(plantillas[concepto])) {
      for (let semilla = 1; semilla <= 60; semilla++) yield generar(concepto, semilla, tipo).latex
    }
  }
  yield* alAzar()
}

/** Problemas al azar de los dos motores, escritos como texto. */
export function* alAzar(): Generator<string> {
  const r = crearRng(1129)
  const numero = () => {
    const k = r.int(0, 9)
    if (k <= 3) return `${r.int(0, 12)}`
    if (k === 4) return `(-${r.int(1, 9)})`
    if (k === 5) return `${r.int(1, 9)}/${r.int(2, 9)}`
    if (k === 6) return `${r.int(1, 5)}^${r.int(-2, 3)}`
    if (k === 7) return `(-${r.int(1, 4)})^${r.int(0, 3)}`
    if (k === 8) return `-${r.int(1, 6)}^2`
    return `(${r.int(-6, 9)} ${r.pick(['+', '-'])} ${r.int(1, 9)})`
  }
  for (let i = 0; i < 2500; i++) {
    let s = numero()
    const n = r.int(1, 3)
    for (let k = 0; k < n; k++) s += ` ${r.pick(['+', '-', '·', '÷', '+', '-'])} ${numero()}`
    yield s
  }
  const coef = () => r.pick(['', '-', `${r.int(2, 9)}`, `-${r.int(2, 9)}`, `${r.int(1, 5)}/${r.int(2, 4)}`])
  const num = () => `${r.pick(['+', '-'])} ${r.int(1, 15)}`
  for (let i = 0; i < 1500; i++) {
    const k = r.int(0, 4)
    if (k === 0) yield `${coef()}x ${num()} = ${coef()}x ${num()}`
    else if (k === 1) yield `${r.int(2, 6)}(x ${num()}) = ${coef()}x ${num()}`
    else if (k === 2) yield `-(x ${num()}) = ${r.int(-9, 9)}`
    else if (k === 3) yield `x/${r.int(2, 6)} ${num()}/${r.int(2, 6)} = ${r.int(-9, 9)}`
    else yield `${coef()}x ${num()} = ${r.int(-20, 20)}`
  }
}

/** Respuestas de "Revisar mi respuesta" en los dos motores, con cada problema. */
export function* deResolver(): Generator<Linea> {
  const r = crearRng(2911)
  for (const entrada of problemasDeResolver()) {
    let texto = entrada
    let semilla = 0
    let soloMotor: string | null = null
    const m0 = /^@([^:]+):(\d+):(.*)$/.exec(entrada)
    if (m0) {
      soloMotor = m0[1]
      semilla = Number(m0[2])
      texto = m0[3]
    }
    const l = leerProblema(texto)
    if (!l.ok) continue
    for (const m of [aritmetica, ecuacion] as const) {
      if (soloMotor && m.id !== soloMotor) continue
      const detectar = m.detectar as (n: Nodo) => unknown
      const p0 = detectar(l.ast)
      if (!p0) continue
      const p = semilla ? (m.parecido as (p: unknown, s: number) => unknown)(p0, semilla) : p0
      if (!p) continue
      const ast = (m.expresion as (p: unknown) => Nodo)(p)
      const revisar = m.revisar as (p: unknown, s: string) => Revision
      let correcta: Fraction | null = null
      let errores: Fraction[] = []
      if (m.id === 'aritmetica') {
        const v = evaluar(ast)
        correcta = v.ok ? v.valor : null
        errores = ejercicioDe(ast)?.errores.map((e) => e.valor) ?? []
      } else {
        const res = resolverEcuacion(ast).resultado
        correcta = res.tipo === 'solucion' ? res.valor : null
        errores = erroresDeEcuacion(ast).map((e) => e.valor)
      }
      const clave = `${m.id} ${entrada}`
      for (const v of candidatos(correcta, errores, r)) {
        const t = v.toString()
        yield [`${clave} ${t}`, resumirResolver(revisar(p, t))]
        if (m.id === 'ecuacion-lineal') yield [`${clave} x = ${t}`, resumirResolver(revisar(p, `x = ${t}`))]
      }
      for (const t of ['no está definido', 'no tiene solución', 'infinitas', 'indefinido']) yield [`${clave} ${t}`, resumirResolver(revisar(p, t))]
    }
  }
}

/** Ejercicios de "Practicar uno igual" en aritmética: usan la lista de errores del motor con verificar. */
export function* dePracticar(): Generator<Linea> {
  const r = crearRng(1130)
  for (const texto of problemasDeResolver()) {
    if (texto.startsWith('@')) continue
    const l = leerProblema(texto)
    if (!l.ok || !aritmetica.detectar(l.ast)) continue
    const ej = ejercicioDe(l.ast)
    if (!ej) continue
    yield [`${texto} errores`, listaDe(ej)]
    for (const v of candidatos(ej.respuesta, ej.errores.map((e) => e.valor), r)) {
      yield [`${texto} ${v.toString()}`, resumirAprender(verificar(ej, v.toString()))]
    }
  }
}
