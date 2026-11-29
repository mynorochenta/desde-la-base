import { Fraction, mcd } from '../engine/fraction'
import type { Nodo } from './ast'
import { evaluar } from './evaluar'
import { leerTokens, tokenizar, type Tok } from './parse'

/**
 * Lector de la respuesta de un estudiante: un solo número, escrito como
 * entero, fracción, número mixto o decimal. Lo usan Aprender (diagnóstico,
 * lecciones y práctica) y "Revisar mi respuesta" de Resolver.
 *
 * Usa el mismo tokenizador y el mismo parser que los problemas
 * (parse.ts), en modo de respuestas: aquí sí se aceptan decimales y el
 * mixto "1 1/2", porque una respuesta es un solo número y no hay
 * multiplicación que confundir. Cualquier otra forma se rechaza.
 */

export type TipoRespuesta = 'entero' | 'fraccion' | 'mixto' | 'decimal'

export type LecturaRespuesta =
  | {
      ok: true
      valor: Fraction
      tipo: TipoRespuesta
      /** true si la persona la escribió ya simplificada (4/6 → false, 2/3 → true). */
      simplificada: boolean
    }
  | { ok: false; mensaje: string }

const AYUDA = 'Escribe un número como 5, -3 o 3/4.'
const CERO_ABAJO = 'Abajo de la fracción no puede ir un cero.'
const DIGITOS = 9
/**
 * Para números que se pasan del límite. El límite: cada número de hasta 9
 * cifras (el mismo de los problemas) y un valor que quepa exacto en una
 * fracción (numerador y denominador enteros seguros, hasta 2^53 − 1).
 */
export const DEMASIADO_GRANDE = 'Ese número es demasiado grande para revisarlo. Prueba con uno más pequeño.'

/** Una tira de 10 cifras o más que no va después del punto decimal. */
const MUCHAS_CIFRAS = /(?<![.\d])\d{10,}/

/** El valor no cabe exacto en una fracción: no se puede revisar. */
class Grande extends Error {}
const DECIMALES = 6

/** Limpia lo que la gente escribe en el teléfono: signos raros, comas, espacios. */
export function normalizarRespuesta(texto: string): string {
  return texto
    .trim()
    .replace(/[−–—‐]/g, '-')
    .replace(/[÷⁄∕]/g, '/')
    .replace(/,/g, '.')
    .replace(/\s*\/\s*/g, '/')
    .replace(/^([+-])\s+/, '$1')
    .replace(/\s+/g, ' ')
}

type Num = Extract<Tok, { t: 'num' }>
const esNum = (t: Tok | undefined): t is Num => t?.t === 'num'
const esSigno = (t: Tok | undefined) => t?.t === '+' || t?.t === '-'
/** Dos tokens pegados, sin espacio entre ellos. */
const pegados = (a: Tok, b: Tok) => a.f === b.i
const todosPegados = (ts: Tok[]) => ts.every((t, k) => k === 0 || pegados(ts[k - 1], t))

const valorDe = (ast: Nodo): Fraction => {
  const v = evaluar(ast)
  if (!v.ok && v.motivo === 'demasiado-grande') throw new Grande()
  if (!v.ok) throw new Error(`No se pudo evaluar la respuesta: ${v.motivo}`)
  return v.valor
}

/**
 * Lee la respuesta de un estudiante y la convierte en fracción exacta.
 * Acepta: 5, -3, +2, 3/4, -3/4, 3/-4, 1 1/2, -1 1/2, 0.5, 0,25
 */
export function leerRespuesta(texto: string): LecturaRespuesta {
  const s = normalizarRespuesta(texto)
  if (s === '') return { ok: false, mensaje: 'Escribe una respuesta.' }
  let lectura: LecturaRespuesta | null
  try {
    lectura = leerNumero(s)
  } catch (e) {
    if (e instanceof Grande) return { ok: false, mensaje: DEMASIADO_GRANDE }
    throw e
  }
  if (lectura) return lectura
  // Un número de 10 cifras o más: si con cifras de menos sí se leería, no es
  // que no se entienda, es que es demasiado grande.
  if (MUCHAS_CIFRAS.test(s) && leerRespuesta(s.replace(new RegExp(MUCHAS_CIFRAS, 'g'), '1')).ok) return { ok: false, mensaje: DEMASIADO_GRANDE }
  if (/[a-zA-Z]/.test(s)) return { ok: false, mensaje: `Escribe solo el número, sin letras. ${AYUDA}` }
  return { ok: false, mensaje: `No se entiende esa respuesta. ${AYUDA}` }
}

/** null si el texto no tiene la forma de un número. */
function leerNumero(s: string): LecturaRespuesta | null {
  let toks: Tok[]
  try {
    toks = tokenizar(s, { decimales: true })
  } catch {
    return null
  }
  const signo = esSigno(toks[0]) ? toks[0] : null
  const resto = signo ? toks.slice(1) : toks
  if (resto.length === 0) return null
  if (signo && !pegados(signo, resto[0])) return null
  const negativo = signo?.t === '-'

  // Entero (5) o fracción (3/4, 3/-4): los lee el parser de problemas.
  const [a, barra, c, d] = resto
  const esEntero = resto.length === 1 && esNum(a)
  const esFraccion =
    esNum(a) &&
    barra?.t === '/' &&
    ((resto.length === 3 && esNum(c)) || (resto.length === 4 && esSigno(c) && esNum(d))) &&
    todosPegados(resto)
  if (esEntero || esFraccion) {
    const den = esFraccion ? (resto.at(-1) as Num).v : 1
    if (den === 0) return { ok: false, mensaje: CERO_ABAJO }
    const valor = valorDe(leerTokens(toks, s))
    if (esEntero) return { ok: true, valor, tipo: 'entero', simplificada: true }
    return { ok: true, valor, tipo: 'fraccion', simplificada: den !== 1 && mcd((a as Num).v, den) === 1 }
  }

  // Número mixto: 1 1/2, con un espacio entre el entero y la fracción.
  const [ent, num, b2, den] = resto
  if (resto.length === 4 && esNum(ent) && esNum(num) && b2?.t === '/' && esNum(den) && !pegados(ent, num) && todosPegados([num, b2, den])) {
    if (den.v === 0) return { ok: false, mensaje: CERO_ABAJO }
    const mixto: Nodo = { tipo: 'mixto', id: 'r1', entero: ent.v, num: num.v, den: den.v }
    const valor = valorDe(negativo ? { tipo: 'neg', id: 'r2', arg: mixto } : mixto)
    return { ok: true, valor, tipo: 'mixto', simplificada: num.v < den.v && num.v > 0 && mcd(num.v, den.v) === 1 }
  }

  // Decimal: 0.5, .75 o 0,25 (la coma ya se cambió por punto).
  const dec = resto[0]
  if (resto.length === 1 && dec.t === 'dec' && dec.entero.length <= DIGITOS && dec.decimales.length <= DECIMALES) {
    const escala = 10 ** dec.decimales.length
    const n = Number(dec.entero || '0') * escala + Number(dec.decimales)
    const frac: Nodo = {
      tipo: 'frac',
      id: 'r1',
      num: { tipo: 'num', id: 'r2', valor: n },
      den: { tipo: 'num', id: 'r3', valor: escala },
    }
    const valor = valorDe(negativo ? { tipo: 'neg', id: 'r4', arg: frac } : frac)
    return { ok: true, valor, tipo: 'decimal', simplificada: true }
  }
  return null
}
