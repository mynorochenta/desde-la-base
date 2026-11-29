import { describe, expect, it } from 'vitest'
import { factorDe, velocidades, velocidadInicial } from './movimiento'
import { guardarVelocidad, leerVelocidad } from './velocidad'

function memoria() {
  const m = new Map<string, string>()
  return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v) }
}

const roto = {
  getItem: () => {
    throw new Error('bloqueado')
  },
  setItem: () => {
    throw new Error('lleno')
  },
}

describe('velocidad de las animaciones', () => {
  it('empieza en lento', () => {
    expect(velocidadInicial).toBe('lento')
    expect(leerVelocidad(memoria())).toBe('lento')
    expect(leerVelocidad(null)).toBe('lento')
  })

  it('recuerda la velocidad elegida', () => {
    const a = memoria()
    expect(guardarVelocidad('muy-lento', a)).toBe(true)
    expect(leerVelocidad(a)).toBe('muy-lento')
    guardarVelocidad('rapido', a)
    expect(leerVelocidad(a)).toBe('rapido')
  })

  it('ignora un valor desconocido guardado', () => {
    const a = memoria()
    a.setItem('desde-la-base:velocidad', '<img src=x>')
    expect(leerVelocidad(a)).toBe('lento')
  })

  it('no lanza error si el navegador no deja leer ni guardar', () => {
    expect(leerVelocidad(roto)).toBe('lento')
    expect(guardarVelocidad('normal', roto)).toBe(false)
    expect(guardarVelocidad('normal', null)).toBe(false)
  })

  it('ordena de más lento a más rápido y normal no cambia nada', () => {
    const f = velocidades.map((v) => v.factor)
    expect([...f].sort((a, b) => b - a)).toEqual(f)
    expect(factorDe('normal')).toBe(1)
    expect(factorDe('lento')).toBeGreaterThan(1)
  })
})
