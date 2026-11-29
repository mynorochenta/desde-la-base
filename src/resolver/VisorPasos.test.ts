import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { leerProblema } from '../expr/parse'
import { despachar } from '../motores/registro'
import type { Paso } from '../motores/tipos'
import { MapaPasos } from './VisorPasos'

function pasosDe(problema: string): Paso[] {
  const r = leerProblema(problema)
  if (!r.ok) throw new Error(r.error.mensaje)
  const d = despachar(r.ast)
  if (d.estado !== 'resuelto') throw new Error(`${problema}: ${d.estado}`)
  return d.solucion.pasos
}

const dibujar = (pasos: Paso[], actual?: number) =>
  renderToStaticMarkup(createElement(MapaPasos, { pasos, actual, alElegir: () => {} }))

// Solo presentación: la lista "Resumen de los pasos" dice el número de cada paso,
// igual que "Paso X de Y", en los dos motores.
describe('lista numerada de pasos', () => {
  const problemas = ['2 + 3 · 4', '-3 + 5 - (-2) · 4 ÷ 2', '1/2 + 3/4 · 2', '2x - 1 = 8x + 11', '3(x - 2) + x/2 = 5 - (x + 1)']

  for (const problema of problemas) {
    it(`numera cada paso de ${problema}`, () => {
      const pasos = pasosDe(problema)
      expect(pasos.length).toBeGreaterThan(0)
      const html = dibujar(pasos)
      expect(html.startsWith('<ol')).toBe(true)
      expect(html).toContain('role="list"')
      const numeros = [...html.matchAll(/<span class="pasos-lista-numero">Paso (\d+)<\/span>/g)].map((m) => Number(m[1]))
      expect(numeros).toEqual(pasos.map((_, i) => i + 1))
      expect((html.match(/<li/g) ?? []).length).toBe(pasos.length)
    })
  }

  it('marca solo el paso actual y su número coincide con "Paso X de Y"', () => {
    const pasos = pasosDe('3(x - 2) + x/2 = 5 - (x + 1)')
    expect(pasos.length).toBeGreaterThan(3)
    const actual = 2
    const html = dibujar(pasos, actual)
    expect((html.match(/aria-current="step"/g) ?? []).length).toBe(1)
    const marcado = html.match(/<li class="pasos-lista-actual">.*?<span class="pasos-lista-numero">Paso (\d+)<\/span>/)
    expect(Number(marcado?.[1])).toBe(actual + 1)
  })

  it('sin paso actual no marca ninguno', () => {
    const html = dibujar(pasosDe('2 + 3 · 4'))
    expect(html).not.toContain('aria-current')
  })
})
