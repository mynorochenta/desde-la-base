import { useCallback, useState } from 'react'

/**
 * Los errores dentro de un botón o un formulario no llegan solos a la red de
 * seguridad. Con esta función, un error así se lanza en el siguiente dibujo
 * del componente, y la red lo atrapa.
 */
export function useLanzarALaRed(): (error: unknown) => void {
  const [, setEstado] = useState(0)
  return useCallback((error: unknown) => {
    setEstado(() => {
      throw error
    })
  }, [])
}

/** Corre `f` y, si falla, manda el error a la red de seguridad. */
export function useProtegido() {
  const lanzar = useLanzarALaRed()
  return useCallback(
    <T>(f: () => T): T | undefined => {
      try {
        return f()
      } catch (e) {
        lanzar(e)
        return undefined
      }
    },
    [lanzar],
  )
}
