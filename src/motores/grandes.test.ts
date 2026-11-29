import { describe, expect, it } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import { createElement } from 'react'
import { armar } from '../engine/ejercicio'
import { f } from '../engine/fraction'
import { crearRng } from '../engine/rng'
import { verificar } from '../engine/verify'
import { leerProblema } from '../expr/parse'
import { DEMASIADO_GRANDE, leerRespuesta } from '../expr/respuesta'
import { latexDe } from '../expr/tokens'
import { AvisoAlgoSalioMal, RedDeSeguridad } from '../ui/RedDeSeguridad'
import { porQueNo, temaCercano } from './cercano'
import { despachar } from './registro'

/**
 * Números gigantes: la app nunca se cae por ellos. Antes, un mixto como
 * "999999999 1/99999999" en "Revisar mi respuesta" lanzaba un error, porque
 * su valor (999999999 · 99999999 + 1) pasa de 2^53 − 1 y ya no cabe exacto.
 */

const GIGANTES = [
  '999999999 1/99999999',
  '-999999999 1/99999999',
  '− 999999999 1/99999999',
  '999999999 999999998/999999999',
  '99999999 1/99999999', // apenas se pasa: 9 999 999 800 000 002
  '1234567890', // 10 cifras
  '-12345678901',
  '1234567890.5',
  '3/12345678901',
  '1234567890 1/2',
]

describe('respuestas gigantes', () => {
  it.each(GIGANTES)('"%s" da un mensaje amable, sin caerse', (s) => {
    expect(leerRespuesta(s)).toEqual({ ok: false, mensaje: DEMASIADO_GRANDE })
  })

  it('el límite: un mixto que todavía cabe exacto se lee bien', () => {
    // 90071992 · 100000000 + 1 = 9 007 199 200 000 001 ≤ 2^53 − 1
    const r = leerRespuesta('90071992 1/100000000')
    expect(r.ok && r.valor.toString()).toBe('9007199200000001/100000000')
  })

  it('números normales no cambian', () => {
    expect(leerRespuesta('1 1/2')).toMatchObject({ ok: true, tipo: 'mixto' })
    expect(leerRespuesta('999999999')).toMatchObject({ ok: true, tipo: 'entero' })
    expect(leerRespuesta('999999999/999999998')).toMatchObject({ ok: true, tipo: 'fraccion' })
    expect(leerRespuesta('999999999.999999')).toMatchObject({ ok: true, tipo: 'decimal' })
    // Lo que no es un número sigue diciendo que no se entiende, aunque traiga muchas cifras.
    const noSeEntiende = 'No se entiende esa respuesta. Escribe un número como 5, -3 o 3/4.'
    expect(leerRespuesta('0.1234567')).toEqual({ ok: false, mensaje: noSeEntiende })
    expect(leerRespuesta('1234567890/2/3')).toEqual({ ok: false, mensaje: noSeEntiende })
    expect(leerRespuesta('1234567890x').ok).toBe(false)
    expect(leerRespuesta('1234567890x')).not.toEqual({ ok: false, mensaje: DEMASIADO_GRANDE })
  })
})

describe('Revisar mi respuesta con números gigantes', () => {
  const resuelto = (p: string) => {
    const l = leerProblema(p)
    if (!l.ok) throw new Error(l.error.mensaje)
    const d = despachar(l.ast)
    if (d.estado !== 'resuelto') throw new Error(`No se resolvió ${p}`)
    return d
  }

  it.each(['3 + 4 · 2', '1/2 + 1/3', '2x + 3 = 7', '2(x - 1) = x/3'])('en %s', (p) => {
    const d = resuelto(p)
    const conX = d.motor.id === 'ecuacion-lineal' ? [`x = ${GIGANTES[0]}`] : []
    for (const g of [...GIGANTES, ...conX]) {
      expect(d.motor.revisar(d.problema, g)).toEqual({ estado: 'invalido', mensaje: DEMASIADO_GRANDE })
    }
  })
})

describe('Aprender con números gigantes', () => {
  const ej = armar('fracciones-suma', 1, {
    tipo: 'x',
    enunciado: 'Resuelve.',
    latex: '\\frac12 + \\frac13',
    respuesta: f(5, 6),
    pedirSimplificada: true,
    pista: 'Busca denominador común.',
    errores: [],
    datos: {},
  })
  it.each(GIGANTES)('"%s" no cuenta como intento y no se cae', (s) => {
    expect(verificar(ej, s)).toEqual({ estado: 'invalido', mensaje: DEMASIADO_GRANDE })
  })
})

describe('problemas gigantes en Resolver', () => {
  const casos: Array<[string, string]> = [
    ['999999999^999999', 'Solo resuelvo potencias con exponentes enteros de hasta 12.'],
    ['10^1000', 'Solo resuelvo potencias con exponentes enteros de hasta 12.'],
    ['2^(2^(2^(2^2)))', 'Solo resuelvo potencias con exponentes enteros de hasta 12.'],
    ['999999999^12', 'Los números son demasiado grandes para explicarlo paso a paso.'],
    ['999999999 · 999999999', 'Los números son demasiado grandes para explicarlo paso a paso.'],
    ['999999999/999999998 + 999999997/999999996', 'Los números son demasiado grandes para explicarlo paso a paso.'],
    ['\\mixto{999999999}{1}{99999999} + 1', 'Los números son demasiado grandes para explicarlo paso a paso.'],
    ['999999999x + 999999998 = 999999997x', 'Los números son demasiado grandes para explicarlo paso a paso.'],
    ['3x - 7 = 2x + 999999999^2', 'Los números son demasiado grandes para explicarlo paso a paso.'],
  ]
  it.each(casos)('%s no se resuelve y dice por qué', (p, razon) => {
    const l = leerProblema(p)
    expect(l.ok).toBe(true)
    if (!l.ok) return
    expect(despachar(l.ast).estado).toBe('no-reconocido')
    expect(porQueNo(l.ast)).toBe(razon)
  })

  it('un número de más de 9 cifras se rechaza al leer', () => {
    const l = leerProblema('9999999999 + 1')
    expect(!l.ok && l.error.mensaje).toBe('El número 9999999999 es demasiado grande para este problema.')
  })

  it('miles de textos con números enormes nunca hacen caer nada', () => {
    const r = crearRng(2026)
    const piezas = ['999999999', '99999999', '12', '0', '1', 'x', ' ', '/', '^', '+', '-', '·', '÷', '(', ')', '=', '\\mixto{999999999}{1}{99999999}']
    for (let k = 0; k < 4000; k++) {
      const texto = Array.from({ length: r.int(1, 12) }, () => r.pick(piezas)).join('')
      const l = leerProblema(texto)
      if (!l.ok) continue
      latexDe(l.ast)
      temaCercano(l.ast)
      porQueNo(l.ast)
      const d = despachar(l.ast)
      if (d.estado !== 'resuelto') continue
      for (const g of GIGANTES) d.motor.revisar(d.problema, g)
      d.motor.parecido(d.problema, k)
    }
    for (let k = 0; k < 4000; k++) {
      const texto = Array.from({ length: r.int(1, 6) }, () => r.pick(['999999999', '9', ' ', '/', '-', '.', ','])).join('')
      leerRespuesta(texto)
    }
  })
})

describe('red de seguridad', () => {
  it('muestra el aviso con "Volver a intentar" y "Reportar error"', () => {
    const html = renderToStaticMarkup(createElement(AvisoAlgoSalioMal, { alReintentar: () => {} }))
    expect(html).toContain('Algo salió mal con este problema')
    expect(html).toContain('Volver a intentar')
    expect(html).toContain('Reportar error')
  })

  it('pasa al aviso cuando algo falla', () => {
    expect(RedDeSeguridad.getDerivedStateFromError()).toEqual({ fallo: true })
  })
})
