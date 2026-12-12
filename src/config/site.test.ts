import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { site } from './site'
import { ReportarError } from '../ui/ReportarError'
import { AvisoAlgoSalioMal } from '../ui/RedDeSeguridad'
import indexHtml from '../../index.html?raw'
import readme from '../../README.md?raw'

// El texto de cada archivo de código (sin las pruebas), para revisar los enlaces.
const codigo: Record<string, string> = import.meta.glob(['../**/*.{ts,tsx}', '!../**/*.test.ts'], {
  query: '?raw',
  import: 'default',
  eager: true,
})

describe('formularios externos', () => {
  it('usan los enlaces reales, sin datos prellenados', () => {
    expect(site.reportarError.url).toBe('https://forms.gle/iX7MCj4Q3zzwoPXx7')
    expect(site.sugerencias.url).toBe('https://forms.gle/xnsE2nrN591XQyyi6')
  })

  it('ningún archivo usa todavía el enlace de ejemplo', () => {
    const todos = { ...codigo, 'index.html': indexHtml, 'README.md': readme }
    expect(Object.keys(codigo).length).toBeGreaterThan(50)
    for (const [f, texto] of Object.entries(todos)) {
      expect(texto, f).not.toMatch(/tally\.so|CAMBIAR/)
    }
  })

  it('todo enlace que abre otra pestaña lleva rel="noopener noreferrer"', () => {
    for (const [f, texto] of Object.entries(codigo)) {
      const enPestana = texto.match(/<a\b[^>]*target="_blank"[^>]*>/g) ?? []
      for (const a of enPestana) expect(a, f).toContain('rel="noopener noreferrer"')
      expect(texto, f).not.toMatch(/window\.open\(/)
    }
  })

  it('"Reportar un error" y "Reportar error" abren el formulario vacío', () => {
    const esperado = `href="${site.reportarError.url}" target="_blank" rel="noopener noreferrer"`
    expect(renderToStaticMarkup(createElement(ReportarError))).toContain(esperado)
    expect(renderToStaticMarkup(createElement(AvisoAlgoSalioMal, { alReintentar: () => {} }))).toContain(esperado)
  })
})
