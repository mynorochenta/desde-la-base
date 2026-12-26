import { describe, expect, it } from 'vitest'
import { revisarHuella } from '../pruebas/huella'
import { CASOS_ESCOGIDOS, dibujos, lecturas } from './lectura.casos'

/**
 * Huellas del parser, grabadas sobre main antes del núcleo algebraico.
 * Cada huella es "cantidad de líneas" y un resumen; los hashes por grupo de
 * 1 000 entradas están en src/pruebas/huellas/parser-*.txt. Si una cambia,
 * la prueba muestra qué grupos cambiaron. Un cambio solo se graba si es a
 * propósito y el autor lo aprobó (ver CLAUDE.md, "Huellas").
 * Cambiaron con "Es decir:": avisos nuevos, y x^2/3 pasó de x^(2/3) a (x^2)/3.
 */
describe('el parser lee lo mismo que antes', () => {
  // Un grupo por caso: si uno cambia, se ve cuál.
  it('los casos escogidos (ambiguos, MathLive y convenciones)', async () => {
    expect(await revisarHuella('parser-escogidos', lecturas(CASOS_ESCOGIDOS), 1)).toBe('163 8a71db734e375627')
  })

  it('AST, avisos y errores de todas las entradas', async () => {
    expect(await revisarHuella('parser-lecturas', lecturas())).toBe('166280 8e0ad467e96045ab')
  }, 120_000)

  it('lo que dibuja "Así entendí tu problema"', async () => {
    expect(await revisarHuella('parser-dibujos', dibujos())).toBe('32775 27431ca9f2d0f88d')
  }, 120_000)
})
