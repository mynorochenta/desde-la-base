import { f, mcd, type Fraction } from '../../engine/fraction'
import { crudo, fr, frPar } from '../../engine/latex'
import type { Rng } from '../../engine/rng'
import type { Plantillas } from './tipos'
import {
  denominadorComunAlMultiplicar,
  divisionSinVoltear,
  enteroPorLosDos,
  enteroSoloArriba,
  multiplicarEnCruz,
  soloDenominador,
  FORMA_ANTERIOR_APRENDER,
  FORMAS_SUMA_DIRECTA,
  sumaDirectaCreible,
  negativos,
  sumasDirectas,
  type Escrita,
  voltearLaPrimera,
} from '../../errores/aritmetica'
import { signoCambiado, valoresGenerales } from '../../errores/generales'
import { reglaDelSigno } from './signos'

/** Fracción propia ya simplificada, como 3/4. */
function fraccionSimple(r: Rng, denMax = 9): { n: number; d: number } {
  const d = r.int(2, denMax)
  let n = r.int(1, d - 1)
  while (mcd(n, d) !== 1) n = r.int(1, d - 1)
  return { n, d }
}

/**
 * Sumar arriba con arriba y abajo con abajo, con los números como se
 * escriben y simplificados, restando o sumando abajo (errores/aritmetica.ts).
 * `antes` es la forma que Aprender ya detectaba. Las `nuevas` solo si son
 * creíbles (sumaDirectaCreible), van al final de la lista y no toman el valor
 * de una regla general de verificar (signo, volteada), para que ninguna
 * respuesta que ya se reconocía cambie de error.
 */
function sumaDirectaAprender(x: Escrita, y: Escrita, op: 'suma' | 'resta', correcta: Fraction) {
  const antes = sumasDirectas(x, y, op).filter((e) => e.forma === FORMA_ANTERIOR_APRENDER)
  const nuevas: Array<{ valor: Fraction; abajo: 'suma' | 'resta' }> = []
  const generales = valoresGenerales(correcta)
  for (const forma of FORMAS_SUMA_DIRECTA) {
    if (forma === FORMA_ANTERIOR_APRENDER) continue
    const valor = sumaDirectaCreible(x, y, op, forma)
    if (!valor || generales.some((g) => g.equals(valor)) || [...antes, ...nuevas].some((e) => e.valor.equals(valor))) continue
    nuevas.push({ valor, abajo: forma.abajo === 'misma' ? op : 'suma' })
  }
  return { antes, nuevas }
}

/** En una resta, lo que hizo el estudiante: es el mismo comienzo que usa Resolver. */
const queHiciste = (abajo: 'suma' | 'resta') =>
  abajo === 'resta' ? 'Parece que restaste arriba con arriba y abajo con abajo. ' : 'Parece que restaste arriba pero sumaste abajo. '

export const fraccionesSimplificar: Plantillas = {
  simplificar(r) {
    const { n, d } = fraccionSimple(r)
    const k = r.int(2, 6)
    const s = r.bool(0.25) ? -1 : 1
    const num = s * n * k
    const den = d * k
    return {
      tipo: 'simplificar',
      enunciado: 'Simplifica la fracción lo más que puedas.',
      latex: crudo(num, den),
      respuesta: f(num, den),
      pedirSimplificada: true,
      pista: `Busca un número que divida exacto al ${Math.abs(num)} y al ${den}, y divide los dos.`,
      errores: [],
      datos: { num, den, k },
    }
  },
}

export const fraccionesSuma: Plantillas = {
  mismoDenominador(r) {
    const d = r.int(3, 12)
    const a = r.int(1, d - 1)
    const c = r.int(1, d - 1)
    const resta = r.bool(0.4)
    const resp = resta ? f(a - c, d) : f(a + c, d)
    // Como se escriben y simplificados: 2/4 + 1/4 → 3/8 o 1/3.
    const { antes, nuevas } = sumaDirectaAprender({ n: a, d }, { n: c, d }, resta ? 'resta' : 'suma', resp)
    return {
      tipo: 'mismoDenominador',
      enunciado: 'Resuelve y simplifica.',
      latex: `${crudo(a, d)} ${resta ? '-' : '+'} ${crudo(c, d)}`,
      respuesta: resp,
      pedirSimplificada: true,
      pista: 'Si el número de abajo es el mismo, se queda igual. Solo operas los de arriba.',
      errores: [...antes, ...nuevas].map((e) => ({
        id: 'opero-denominadores',
        valor: e.valor,
        mensaje: `${resta ? queHiciste(e.abajo) : ''}Cuando el número de abajo es el mismo, no se ${e.abajo === 'suma' ? 'suma' : 'resta'}: se queda igual. Solo ${resta ? 'restas' : 'sumas'} los de arriba.`,
      })),
      datos: { a, c, d, resta: resta ? 1 : 0 },
    }
  },

  distintoDenominador(r) {
    const x = fraccionSimple(r, 8)
    let y = fraccionSimple(r, 8)
    while (y.d === x.d) y = fraccionSimple(r, 8)
    const resta = r.bool(0.4)
    const A = f(x.n, x.d)
    const B = f(y.n, y.d)
    const op = resta ? '-' : '+'
    const respuesta = resta ? A.sub(B) : A.add(B)
    // Restando o sumando abajo: 3/8 − 1/3 → 2/5 o 2/11.
    const directa = sumaDirectaAprender(x, y, resta ? 'resta' : 'suma', respuesta)
    const sumaDenominadores = (e: { valor: Fraction; abajo: 'suma' | 'resta' }) => ({
      id: 'suma-denominadores',
      valor: e.valor,
      mensaje: `${resta ? queHiciste(e.abajo) : ''}Los de abajo no se ${e.abajo === 'resta' ? 'restan' : 'suman'}. Primero busca un denominador común: ${x.d} y ${y.d} caben los dos en ${x.d * y.d}.`,
    })
    return {
      tipo: 'distintoDenominador',
      enunciado: 'Resuelve y simplifica.',
      latex: `${fr(A)} ${op} ${fr(B)}`,
      respuesta,
      pedirSimplificada: true,
      pista: `Primero pasa las dos fracciones al mismo denominador, por ejemplo ${x.d * y.d}.`,
      errores: [
        ...directa.antes.map(sumaDenominadores),
        {
          id: 'solo-denominador',
          valor: soloDenominador(x.n, x.d, y.n, y.d, resta ? 'resta' : 'suma'),
          mensaje: 'Cambiaste el de abajo, pero falta ajustar los de arriba: cada numerador se multiplica por el denominador de la otra fracción.',
        },
        ...directa.nuevas.map(sumaDenominadores),
      ],
      datos: { a: x.n, b: x.d, c: y.n, d: y.d, resta: resta ? 1 : 0 },
    }
  },

  enteroMasFraccion(r) {
    const n = r.int(1, 5)
    const { n: a, d: b } = fraccionSimple(r)
    return {
      tipo: 'enteroMasFraccion',
      enunciado: 'Resuelve. Puedes responder como fracción.',
      latex: `${n} + ${crudo(a, b)}`,
      respuesta: f(n * b + a, b),
      pedirSimplificada: true,
      pista: `Escribe el ${n} como fracción con el mismo de abajo: ${n} = ${n * b}/${b}.`,
      errores: [
        {
          id: 'entero-arriba',
          valor: enteroSoloArriba(f(n), f(a, b), 'suma'),
          mensaje: `El ${n} es un entero, no ${n} pedazos. Conviértelo primero: ${n} = ${n * b}/${b}.`,
        },
      ],
      datos: { n, a, b },
    }
  },
}

export const fraccionesMultiplicacion: Plantillas = {
  multiplicar(r) {
    const x = fraccionSimple(r)
    const y = fraccionSimple(r)
    const s = r.bool(0.3) ? -1 : 1
    const A = f(s * x.n, x.d)
    const B = f(y.n, y.d)
    return {
      tipo: 'multiplicar',
      enunciado: 'Multiplica y simplifica.',
      latex: `${frPar(A)} \\cdot ${fr(B)}`,
      respuesta: A.mul(B),
      pedirSimplificada: true,
      pista: 'Multiplica derecho: arriba por arriba y abajo por abajo.',
      errores: [
        {
          id: 'cruzado',
          valor: multiplicarEnCruz(A, B),
          mensaje: 'Multiplicaste en cruz; eso se hace para dividir. Para multiplicar: arriba por arriba y abajo por abajo.',
        },
        {
          id: 'denominador-comun',
          valor: denominadorComunAlMultiplicar(A, B),
          mensaje: 'Para multiplicar no hace falta denominador común: los de abajo también se multiplican.',
        },
        {
          id: 'signo-producto',
          // Solo con un negativo: con dos positivos queda la regla general de signo.
          valor: negativos(A, B) === 0 ? null : signoCambiado(A.mul(B)),
          mensaje: `Revisa el signo. ${reglaDelSigno(negativos(A, B))}`,
        },
      ],
      datos: { a: s * x.n, b: x.d, c: y.n, d: y.d },
    }
  },

  dividir(r) {
    const x = fraccionSimple(r)
    let y = fraccionSimple(r)
    while (y.n === x.n && y.d === x.d) y = fraccionSimple(r)
    const A = f(x.n, x.d)
    const B = f(y.n, y.d)
    return {
      tipo: 'dividir',
      enunciado: 'Divide y simplifica.',
      latex: `${fr(A)} \\div ${fr(B)}`,
      respuesta: A.div(B),
      pedirSimplificada: true,
      pista: 'Para dividir, voltea la segunda fracción y multiplica.',
      errores: [
        {
          id: 'no-volteo',
          valor: divisionSinVoltear(A, B),
          mensaje: 'Multiplicaste directo. Para dividir hay que voltear la segunda fracción y después multiplicar.',
        },
        {
          id: 'volteo-primera',
          valor: voltearLaPrimera(A, B),
          mensaje: 'Volteaste la fracción equivocada: se voltea la segunda, la que está dividiendo.',
        },
      ],
      datos: { a: x.n, b: x.d, c: y.n, d: y.d },
    }
  },

  enteroPorFraccion(r) {
    const n = r.int(2, 9)
    const { n: a, d: b } = fraccionSimple(r)
    return {
      tipo: 'enteroPorFraccion',
      enunciado: 'Multiplica y simplifica.',
      latex: `${n} \\cdot ${crudo(a, b)}`,
      respuesta: f(n * a, b),
      pedirSimplificada: true,
      pista: `El ${n} es lo mismo que ${n}/1. Multiplica arriba por arriba y abajo por abajo.`,
      errores: [
        {
          id: 'multiplico-ambos',
          valor: enteroPorLosDos(n, a, b),
          mensaje: `El ${n} solo multiplica al de arriba, porque ${n} = ${n}/1.`,
        },
      ],
      datos: { n, a, b },
    }
  },
}
