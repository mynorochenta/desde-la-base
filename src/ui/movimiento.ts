/**
 * Tokens de movimiento: espejo de --dur-* y --curva-* en styles/tokens.css.
 * Ninguna animación nueva escribe una duración a mano: usa estos valores.
 */

/** Duraciones en segundos (Motion y GSAP usan segundos). */
export const dur = {
  rapida: 0.15,
  media: 0.3,
  lenta: 0.6,
  /** Tiempo para leer un momento de un paso antes de pasar al siguiente. */
  pausa: 1.1,
} as const

/** Curvas como bezier, para Motion. */
export const curva = {
  entrada: [0.22, 1, 0.36, 1],
  salida: [0.55, 0, 1, 0.45],
  rebote: [0.34, 1.56, 0.64, 1],
} as const satisfies Record<string, readonly [number, number, number, number]>

/** Las mismas curvas con nombres de GSAP (lo más cercano sin plugins). */
export const curvaGsap = {
  entrada: 'expo.out',
  salida: 'power3.in',
  rebote: 'back.out(1.7)',
} as const

/**
 * Velocidades de los pasos de Resolver. Cada una multiplica las duraciones de
 * arriba (`dur`): 2 hace que todo tarde el doble. No son duraciones nuevas.
 */
export const velocidades = [
  { id: 'muy-lento', nombre: 'Muy lento', factor: 2.5 },
  { id: 'lento', nombre: 'Lento', factor: 1.75 },
  { id: 'normal', nombre: 'Normal', factor: 1 },
  { id: 'rapido', nombre: 'Rápido', factor: 0.6 },
] as const

export type VelocidadId = (typeof velocidades)[number]['id']

/** La velocidad inicial: quien está aprendiendo necesita tiempo para seguir cada paso. */
export const velocidadInicial: VelocidadId = 'lento'

export function factorDe(id: VelocidadId): number {
  return velocidades.find((v) => v.id === id)?.factor ?? 1
}
