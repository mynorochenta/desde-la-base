import { useSyncExternalStore } from 'react'
import { velocidades, velocidadInicial, type VelocidadId } from './movimiento'

/**
 * La velocidad elegida para las animaciones de los pasos. Se recuerda en este
 * navegador (localStorage). Si el navegador no deja guardar, funciona igual
 * mientras la página esté abierta.
 */

const CLAVE = 'desde-la-base:velocidad'

type Almacen = Pick<Storage, 'getItem' | 'setItem'>

function almacenPorDefecto(): Almacen | null {
  try {
    return globalThis.localStorage ?? null
  } catch {
    // Modo privado o cookies apagadas: localStorage puede lanzar error.
    return null
  }
}

function esVelocidad(x: unknown): x is VelocidadId {
  return velocidades.some((v) => v.id === x)
}

/** Lee la velocidad guardada. Si no hay, o es un valor desconocido, da la inicial. Nunca lanza error. */
export function leerVelocidad(almacen = almacenPorDefecto()): VelocidadId {
  try {
    const v = almacen?.getItem(CLAVE)
    return esVelocidad(v) ? v : velocidadInicial
  } catch {
    return velocidadInicial
  }
}

/** Guarda la velocidad. Devuelve false si no se pudo. Nunca lanza error. */
export function guardarVelocidad(v: VelocidadId, almacen = almacenPorDefecto()): boolean {
  try {
    if (!almacen) return false
    almacen.setItem(CLAVE, v)
    return true
  } catch {
    return false
  }
}

// Estado en memoria, para que todos los que usan la velocidad se enteren del cambio.
let actual: VelocidadId | null = null
const oyentes = new Set<() => void>()

function obtener(): VelocidadId {
  if (actual === null) actual = leerVelocidad()
  return actual
}

export function elegirVelocidad(v: VelocidadId): void {
  actual = v
  guardarVelocidad(v)
  oyentes.forEach((o) => o())
}

function suscribir(o: () => void) {
  oyentes.add(o)
  return () => {
    oyentes.delete(o)
  }
}

/** La velocidad elegida y cómo cambiarla. */
export function useVelocidad(): [VelocidadId, (v: VelocidadId) => void] {
  const v = useSyncExternalStore(suscribir, obtener, () => velocidadInicial)
  return [v, elegirVelocidad]
}
