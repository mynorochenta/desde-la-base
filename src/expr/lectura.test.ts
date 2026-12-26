import { describe, expect, it } from 'vitest'
import { revisarHuella } from '../pruebas/huella'
import { CASOS_ESCOGIDOS, dibujos, lecturas } from './lectura.casos'

/**
 * Huellas del parser, grabadas sobre main antes del núcleo algebraico.
 * Cada huella es "cantidad de líneas" y un resumen; los hashes por grupo de
 * 1 000 entradas están en src/pruebas/huellas/parser-*.txt. Si una cambia,
 * la prueba muestra qué grupos cambiaron. Un cambio solo se graba si es a
 * propósito y el autor lo aprobó (ver CLAUDE.md, "Huellas").
 */
describe('el parser lee lo mismo que antes', () => {
  // Un grupo por caso: si uno cambia, se ve cuál.
  it('los casos escogidos (ambiguos, MathLive y convenciones)', async () => {
    expect(await revisarHuella('parser-escogidos', lecturas(CASOS_ESCOGIDOS), 1)).toBe('163 6e72b395ac2369a3')
  })

  it('AST, avisos y errores de todas las entradas', async () => {
    expect(await revisarHuella('parser-lecturas', lecturas())).toBe('166280 a8760e9870ccbf60')
  }, 120_000)

  it('lo que dibuja "Así entendí tu problema"', async () => {
    expect(await revisarHuella('parser-dibujos', dibujos())).toBe('32775 9a2a1ff9d538d875')
  }, 120_000)
})
