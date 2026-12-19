import { crearRng } from '../engine/rng'
import { problemasDeResolver } from '../errores/huellas.casos'
import type { Linea } from '../pruebas/huella'
import { leerProblema } from './parse'
import { latexDe, tokens } from './tokens'

/**
 * Entradas para las huellas del parser (solo pruebas). Se grabaron antes de
 * empezar el núcleo algebraico, para que cada cambio del parser sea a
 * propósito: lo que se leía antes tiene que seguir dando el mismo AST, los
 * mismos avisos, los mismos errores y el mismo dibujo en "Así entendí tu problema".
 */

/**
 * Casos escogidos a mano: los del plan del núcleo algebraico (casos ambiguos
 * y lo que produce MathLive al escribirlos con el teclado físico) y las
 * convenciones de CLAUDE.md.
 */
export const CASOS_ESCOGIDOS = [
  // Multiplicación sin signo
  '2x', 'xy', 'ab', 'x2', '2x3', '2(x+1)', '(x+1)(x-1)', '(x+1)2', 'x(x+1)', '2·x', '2×x', '2*x', '-2x', '2 x', 'x y',
  // 1/2x: en texto es ½·x; en MathLive la x se va abajo
  '1/2x', '1/(2x)', '(1/2)x', '1/2 x', '3/4x+1=7', '3/4x + 1 = 7', '\\frac{3}{4}x+1=7', '\\frac{3}{4x+1}=7', '\\frac{1}{2x}', '\\frac{1}{2}x',
  '6 ÷ 2(1 + 2)', '6÷3/4', '6 ÷ 3/4', '1/2/3', '2/3^2', 'x/2', '2/x', 'x/2x', '5x/2 = 3',
  // Potencias
  '-x^2', '(-x)^2', '-3^2', '(-3)^2', '−3²', '(−3)²', '2^3^2', '(2^3)^2', '2^{3^{2}}', '2^2', 'x^-1', 'x^{-1}', 'x^(-1)', 'x^{\\left(-1\\right)}',
  'x^(1/2)', 'x^{\\left(\\frac12\\right)}', 'x^1/2', '\\frac{x^1}{2}', 'x^2+1', 'x^2y', 'x^{2}y', '2^-2', '0^0', '0^-1', '2^13', '2^12', 'x^x',
  // Raíces (hoy no se aceptan)
  '√x', '√(x+1)', '√2x', 'sqrt(x)', 'raiz(x)', 'raiz(3, x)', '\\sqrt{x}', '\\sqrt{\\left(x\\right)}', '\\sqrt{\\left(x+1\\right)+2}', '\\sqrt[3]{x}', '\\sqrt2',
  // e, i y otras palabras
  'e^x', 'e^{x}', 'e^{x+1}', 'e^{\\left(x+1\\right)}', '2i', 'i^2', 'ei', 'ab+ba', '\\sin\\left(x\\right)', 'sin(x)', 'sen x', '\\pi r^2', 'pi', 'ln x', 'log(2)',
  '\\exponentialE', '\\imaginaryI', '\\mathrm{e}',
  // Valor absoluto y desigualdades (hoy no se aceptan)
  '|x-3|', '|x|', '\\left|x\\right|', 'x<=3', 'x\\le3', 'x < 3', 'x > 3', 'x ≥ 3',
  // Números mixtos y decimales
  '1 1/2', '1 1/2 + 1', '2 + 1 1/2', '1\\frac{1}{2}', '\\mixto{1}{1}{2}', '\\mixto{1}{3}{2}', '0.5x', '0,5', '.5', '1.5 + 2',
  // Ecuaciones
  'x = 3', '2x - 1 = 8x + 11', '3(x + 2) = 2x - 5', 'x/3 + 1/2 = 2', 'x^2 = 4', 'x·x = 4', '1/x = 2', 'x + y = 3', '2^x = 8', '0 = 5', 'x = x', '3 = 3', 'x = = 3', '= 3', 'x =',
  // Errores de escritura
  '', ' ', '(', ')', '()', '(3', '3)', '3+', '+', '-', '--3', '-(-3)', '3 4', '3 + + 4', '3 · · 4', '\\frac{}{}', '\\frac{1}{}', '\\left(3\\right', '{3', '3}', '\\placeholder{}',
  '\\foo', '\\\\', '<script>alert(1)</script>', '<b>3</b>', '&amp;', '"3"', "'3'", '3;4', '3,4', '3:4', '%', '3%', '#', '@', '1e5', '١٢', '３', '9999999999', '999999999 + 1',
] as const

/** Piezas para armar textos al azar: lo que se escribe con el teléfono, la computadora y MathLive. */
const PIEZAS = [
  '0', '1', '2', '3', '4', '5', '7', '9', '12', '100', 'x', 'x', 'y', 'a', 'e', 'i', 'ab',
  '+', '-', '−', '·', '×', '*', '÷', ':', '/', '/', '^', '^', '=', '(', '(', ')', ')', '{', '}', ' ', ' ', '²', '³',
  '\\frac', '\\frac{1}{2}', '\\cdot', '\\times', '\\div', '\\left(', '\\right)', '\\sqrt', '√', 'sqrt', 'sin', '\\pi',
  '.', ',', '1.5', '|', '<', '\\le', '\\mixto{1}{1}{2}', '\\,', '~',
]

/** Textos al azar hechos de piezas: la mayoría no se pueden leer, y así se prueban los errores. */
export function* textosAlAzar(cantidad = 150_000): Generator<string> {
  const r = crearRng(20261219)
  for (let i = 0; i < cantidad; i++) {
    const n = r.int(1, 10)
    let s = ''
    for (let k = 0; k < n; k++) s += r.pick(PIEZAS)
    yield s
  }
}

/** Expresiones al azar con la forma del LaTeX de MathLive: casi todas se pueden leer. */
export function* latexAlAzar(cantidad = 50_000): Generator<string> {
  const r = crearRng(1219)
  const hoja = () => r.pick(['x', 'y', 'a', `${r.int(0, 12)}`, `${r.int(0, 12)}`, `${r.int(2, 9)}x`])
  const expr = (prof: number): string => {
    if (prof <= 0) return hoja()
    const k = r.int(0, 9)
    const a = () => expr(prof - 1)
    if (k === 0) return `\\frac{${a()}}{${a()}}`
    if (k === 1) return `${hoja()}^{${a()}}`
    if (k === 2) return `\\left(${a()}\\right)`
    if (k === 3) return `-${a()}`
    if (k === 4) return `${a()}\\cdot${a()}`
    if (k === 5) return `${a()}\\div${a()}`
    if (k === 6) return `${a()}${a()}`
    return `${a()}${r.pick(['+', '-'])}${a()}`
  }
  for (let i = 0; i < cantidad; i++) {
    const s = expr(r.int(1, 3))
    yield r.int(0, 3) === 0 ? `${s}=${expr(r.int(0, 2))}` : s
  }
}

/** Todas las entradas del parser, sin repetir. */
export function* entradasDelParser(): Generator<string> {
  const vistas = new Set<string>()
  const fuentes: Iterable<string>[] = [CASOS_ESCOGIDOS, problemasSinMarca(), textosAlAzar(), latexAlAzar()]
  for (const fuente of fuentes) {
    for (const s of fuente) {
      if (vistas.has(s)) continue
      vistas.add(s)
      yield s
    }
  }
}

/** Los problemas de las huellas de errores, sin la marca @motor:semilla: de los parecidos. */
function* problemasSinMarca(): Generator<string> {
  for (const s of problemasDeResolver()) yield s.replace(/^@[^:]+:\d+:/, '')
}

const avisosDe = (avisos: { id: string; mensaje: string }[]) => avisos.map((a) => `${a.id}:${a.mensaje}`).join('|')

/** Cómo se lee cada entrada: el AST con sus ids, los avisos, o el error con todos sus datos. */
export function* lecturas(entradas: Iterable<string> = entradasDelParser()): Generator<Linea> {
  for (const s of entradas) {
    try {
      const l = leerProblema(s)
      yield [s, l.ok ? `ok ${JSON.stringify(l.ast)} ${avisosDe(l.avisos)}` : `error ${JSON.stringify(l.error)}`]
    } catch (e) {
      yield [s, `lanza ${e instanceof Error ? e.constructor.name : 'algo'}`]
    }
  }
}

/** Lo que dibuja "Así entendí tu problema" con cada entrada que se puede leer: los tokens y su LaTeX. */
export function* dibujos(entradas: Iterable<string> = entradasDelParser()): Generator<Linea> {
  for (const s of entradas) {
    const l = leerProblema(s)
    if (!l.ok) continue
    yield [s, `${latexDe(l.ast)} ${JSON.stringify(tokens(l.ast))}`]
  }
}
