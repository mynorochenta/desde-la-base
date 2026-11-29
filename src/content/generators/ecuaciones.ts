import { f } from '../../engine/fraction'
import { mas, tx } from '../../engine/latex'
import type { Plantillas } from './tipos'
import { dividirAlReves, formaDe, pasoMultiplicando, restarCoeficiente, signoNumero, signoX } from '../../errores/ecuacion'

const ENUNCIADO = 'Encuentra el valor de x.'


/**
 * Explicación principal: una ecuación es una balanza, y se hace lo mismo en los
 * dos lados. "Pasa con el signo contrario" solo aparece como atajo.
 */
const TRANSPONER =
  'Para quitar un número de un lado, haz la operación contraria en los dos lados: si está sumando, réstalo en los dos lados (y al revés). Atajo: es como pasarlo al otro lado con el signo contrario.'

export const ecuacionesLineales: Plantillas = {
  unPaso(r) {
    const x = r.nonZero(-12, 12)
    const b = r.nonZero(-15, 15)
    const c = x + b
    return {
      tipo: 'unPaso',
      enunciado: ENUNCIADO,
      latex: `x${mas(b)} = ${c}`,
      respuesta: f(x),
      pista: `Para dejar la x sola, quita el ${b} de la izquierda haciendo la operación contraria en los dos lados.`,
      errores: [{ id: 'transponer', valor: signoNumero(formaDe(1, b, 0, c)), mensaje: TRANSPONER }],
      datos: { a: 1, b, c },
    }
  },

  dosPasos(r) {
    const x = r.nonZero(-9, 9)
    const a = r.int(2, 9) * r.signo()
    const b = r.nonZero(-15, 15)
    const c = a * x + b
    const lineal = formaDe(a, b, 0, c)
    return {
      tipo: 'dosPasos',
      enunciado: ENUNCIADO,
      latex: `${tx(a)}${mas(b)} = ${c}`,
      respuesta: f(x),
      pista: `Primero quita el ${b} haciendo la operación contraria en los dos lados. Después divide los dos lados entre ${a}.`,
      errores: [
        { id: 'transponer', valor: signoNumero(lineal), mensaje: TRANSPONER },
        {
          id: 'paso-multiplicando',
          valor: pasoMultiplicando(lineal),
          mensaje: `El ${a} está multiplicando a la x. Para quitarlo, divide los dos lados entre ${a}; no multipliques.`,
        },
        {
          id: 'paso-restando',
          valor: restarCoeficiente(lineal),
          mensaje: `El ${a} no está sumando: está multiplicando a la x. Por eso se quita dividiendo los dos lados entre ${a}.`,
        },
        {
          id: 'divide-invertido',
          valor: dividirAlReves(lineal),
          mensaje: `Dividiste al revés. Si ${a}·x = ${c - b}, entonces x = ${c - b} ÷ ${a}.`,
        },
      ],
      datos: { a, b, c },
    }
  },

  resultadoFraccion(r) {
    const a = r.int(2, 9) * r.signo()
    let p = r.nonZero(-20, 20)
    while (p % a === 0) p = r.nonZero(-20, 20)
    const b = r.nonZero(-10, 10)
    const c = b + p
    const lineal = formaDe(a, b, 0, c)
    return {
      tipo: 'resultadoFraccion',
      enunciado: `${ENUNCIADO} Puede salir una fracción.`,
      latex: `${tx(a)}${mas(b)} = ${c}`,
      respuesta: f(p, a),
      pedirSimplificada: true,
      pista: 'Despeja igual que siempre. Si la división no es exacta, deja el resultado como fracción.',
      errores: [
        { id: 'transponer', valor: signoNumero(lineal), mensaje: TRANSPONER },
        { id: 'paso-multiplicando', valor: pasoMultiplicando(lineal), mensaje: `El ${a} está multiplicando a la x. Para quitarlo, divide los dos lados entre ${a}.` },
        { id: 'divide-invertido', valor: dividirAlReves(lineal), mensaje: `Dividiste al revés. Si ${a}·x = ${p}, entonces x = ${p}/${a}.` },
      ],
      datos: { a, b, c },
    }
  },

  ambosLados(r) {
    const x = r.nonZero(-8, 8)
    const a = r.nonZero(-7, 9)
    let c = r.nonZero(-7, 9)
    while (c === a) c = r.nonZero(-7, 9)
    const b = r.int(-15, 15)
    const d = (a - c) * x + b
    const lineal = formaDe(a, b, c, d)
    return {
      tipo: 'ambosLados',
      enunciado: ENUNCIADO,
      latex: `${tx(a)}${b === 0 ? '' : mas(b)} = ${tx(c)}${d === 0 ? '' : mas(d)}`,
      respuesta: f(x),
      pista: 'Junta las x en un lado y los números en el otro. Para mover un término, haz la operación contraria en los dos lados. Atajo: es como pasarlo al otro lado con el signo contrario.',
      errores: [
        {
          id: 'x-sin-cambiar-signo',
          valor: signoX(lineal),
          mensaje: `Para quitar ${tx(c)} de la derecha, réstalo en los dos lados. A la izquierda queda (${a} − ${c < 0 ? `(${c})` : c})x.`,
        },
        { id: 'transponer', valor: signoNumero(lineal), mensaje: TRANSPONER },
      ],
      datos: { a, b, c, d },
    }
  },
}
