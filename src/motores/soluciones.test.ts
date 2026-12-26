import { describe, expect, it } from 'vitest'
import { revisarHuella } from '../pruebas/huella'
import { soluciones } from './soluciones.casos'

/**
 * Huella de las soluciones de Resolver, grabada sobre main antes del núcleo
 * algebraico: pasos (textos, conceptos, dibujos y cada frame con su AST),
 * resultado y comprobación de los dos motores, y lo que se dice cuando
 * ningún motor reconoce el problema. Los hashes por grupo están en
 * src/pruebas/huellas/soluciones.txt.
 */
describe('los motores resuelven igual que antes', () => {
  it('aritmética, ecuaciones lineales y problemas que no reconocen', async () => {
    expect(await revisarHuella('soluciones', soluciones())).toBe('60522 548e3d86010be0ee')
  }, 300_000)
})
