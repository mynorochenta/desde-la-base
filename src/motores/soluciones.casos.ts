import { f, type Fraction } from '../engine/fraction'
import { problemasDeResolver } from '../errores/huellas.casos'
import { variables, type Nodo } from '../expr/ast'
import { evaluar } from '../expr/evaluar'
import { entradasDelParser } from '../expr/lectura.casos'
import { leerProblema } from '../expr/parse'
import { sustituir } from '../expr/sustituir'
import { latexDe } from '../expr/tokens'
import type { Linea } from '../pruebas/huella'
import { porQueNo, temaCercano } from './cercano'
import { despachar, motores } from './registro'
import type { Paso, Resultado } from './tipos'

/**
 * Entradas para la huella de las soluciones (solo pruebas). Se grabó antes de
 * empezar el núcleo algebraico: los motores de aritmética y de ecuaciones
 * lineales tienen que dar exactamente los mismos pasos, frames, resultados y
 * comprobaciones, y los problemas que no reconocen tienen que decir lo mismo.
 */

const valor = (v: Fraction) => v.toString()

function resultadoTexto(r: Resultado): string {
  switch (r.tipo) {
    case 'valor':
      return `valor ${valor(r.valor)}`
    case 'solucion':
      return `solucion ${r.variable}=${valor(r.valor)}`
    case 'no-definido':
      return `no-definido ${r.explicacion}`
    default:
      return r.tipo
  }
}

/** Un paso completo: textos, conceptos, dibujo y cada frame con su AST (los ids mueven el FLIP). */
function pasoTexto(p: Paso): string {
  const frames = p.frames.map((fr) => `${latexDe(fr.expr)}⟨${JSON.stringify(fr.expr)}⟩[${fr.resaltar?.join(',') ?? ''}][${fr.tachar?.join(',') ?? ''}]`)
  return [p.titulo, p.explicacion, p.nota ?? '', p.regla ?? '', p.conceptos.join(','), JSON.stringify(p.visual ?? null), frames.join(' ⇒ ')].join('¦')
}

/** La comprobación que ve el estudiante (CajaResultado): la ecuación con el número y cuánto da cada lado. */
function comprobacion(expr: Nodo, r: Resultado): string {
  if (expr.tipo !== 'igual' || (r.tipo !== 'solucion' && r.tipo !== 'sin-solucion' && r.tipo !== 'infinitas')) return ''
  const letra = r.tipo === 'solucion' ? r.variable : (variables(expr)[0] ?? 'x')
  const numeros = r.tipo === 'solucion' ? [r.valor] : [f(0), f(5)]
  return numeros
    .map((v) => {
      const a = evaluar(expr.izq, { [letra]: v })
      const b = evaluar(expr.der, { [letra]: v })
      const lado = (x: typeof a) => (x.ok ? valor(x.valor) : x.motivo)
      return `${letra}=${valor(v)}: ${latexDe(sustituir(expr, letra, v))} → ${lado(a)} y ${lado(b)}`
    })
    .join(' | ')
}

/** El problema que se resuelve: el escrito, o su parecido si la entrada es @motor:semilla:texto. */
function problemaDe(entrada: string): Nodo | null {
  const m = /^@([^:]+):(\d+):(.*)$/.exec(entrada)
  const l = leerProblema(m ? m[3] : entrada)
  if (!l.ok) return null
  if (!m) return l.ast
  const motor = motores.find((x) => x.id === m[1])
  const p0 = motor?.detectar(l.ast)
  if (!motor || !p0) return null
  const p = motor.parecido(p0, Number(m[2]))
  return p ? motor.expresion(p) : null
}

/** Todo lo que se resuelve: los problemas de las huellas de errores (con sus parecidos) y lo que el parser lee. */
export function* entradasDeSoluciones(): Generator<string> {
  const vistas = new Set<string>()
  for (const fuente of [problemasDeResolver(), entradasDelParser()]) {
    for (const s of fuente) {
      if (vistas.has(s)) continue
      vistas.add(s)
      yield s
    }
  }
}

/** Una línea por problema (resultado y comprobación) y una por paso. */
export function* soluciones(entradas: Iterable<string> = entradasDeSoluciones()): Generator<Linea> {
  for (const entrada of entradas) {
    const ast = problemaDe(entrada)
    if (!ast) continue
    const d = despachar(ast)
    if (d.estado === 'no-reconocido') {
      yield [entrada, `no-reconocido ${temaCercano(ast)} ${porQueNo(ast) ?? '-'}`]
      continue
    }
    if (d.estado === 'no-verificado') {
      yield [entrada, `no-verificado ${d.motor.id}`]
      continue
    }
    const expr = d.motor.expresion(d.problema)
    yield [entrada, `resuelto ${d.motor.id} ${resultadoTexto(d.solucion.resultado)} ${d.solucion.pasos.length} pasos ${latexDe(expr)} ${comprobacion(expr, d.solucion.resultado)}`]
    for (const [i, p] of d.solucion.pasos.entries()) yield [`${entrada} paso ${i + 1}`, pasoTexto(p)]
  }
}
