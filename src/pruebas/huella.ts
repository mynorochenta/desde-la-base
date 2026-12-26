import { expect } from 'vitest'

/**
 * Huellas para las pruebas (solo pruebas, nunca llega a la página).
 *
 * Una huella resume muchas líneas [clave, resultado] en "cantidad hash".
 * Además del total, guarda un hash por cada grupo de 1 000 líneas, con la
 * clave de la primera y la última. Así, cuando una huella cambia, la prueba
 * dice en qué grupo y entre qué entradas está el cambio.
 *
 * Los grupos se guardan en src/pruebas/huellas/<nombre>.txt, un grupo por
 * línea, con `toMatchFileSnapshot` de Vitest. Si una huella cambia, Vitest
 * muestra justo las líneas (los grupos) que cambiaron. Para volver a
 * grabarlas, solo cuando el cambio es a propósito y está aprobado:
 *   npx vitest run -u <archivo de la prueba>
 */

export type Linea = [clave: string, resultado: string]

export const TAMANO_GRUPO = 1000

/** Dos FNV-1a de 32 bits con semillas distintas: el mismo cálculo de siempre. */
class Resumen {
  private a = 0x811c9dc5
  private b = 0x01000193
  n = 0

  agrega(clave: string, resultado: string) {
    const linea = `${clave}\u0000${resultado}\u0001`
    for (let i = 0; i < linea.length; i++) {
      const c = linea.charCodeAt(i)
      this.a = Math.imul(this.a ^ c, 0x01000193)
      this.b = Math.imul(this.b ^ c, 0x5bd1e995)
    }
    this.n++
  }

  texto(): string {
    const hex = (x: number) => (x >>> 0).toString(16).padStart(8, '0')
    return `${this.n} ${hex(this.a)}${hex(this.b)}`
  }
}

/** Huella de muchas líneas: "cantidad hash". */
export function huella(lineas: Iterable<Linea>): string {
  const r = new Resumen()
  for (const [clave, resultado] of lineas) r.agrega(clave, resultado)
  return r.texto()
}

export type Grupo = { desde: string; hasta: string; hash: string }
export type HuellaConGrupos = { total: string; grupos: Grupo[] }

/** Las claves pueden ser largas: en el archivo basta con el principio. */
const corta = (s: string) => {
  // Tabuladores y saltos de línea romperían el archivo: se cambian por ·.
  const limpia = Array.from(s, (c) => (c.charCodeAt(0) < 32 ? '·' : c)).join('')
  return limpia.length > 120 ? `${limpia.slice(0, 117)}…` : limpia
}

/** El total (igual al de `huella`) y un hash por cada grupo de `tamano` líneas. */
export function huellaConGrupos(lineas: Iterable<Linea>, tamano = TAMANO_GRUPO): HuellaConGrupos {
  const total = new Resumen()
  const grupos: Grupo[] = []
  let grupo = new Resumen()
  let desde = ''
  let hasta = ''
  const cierra = () => {
    grupos.push({ desde: corta(desde), hasta: corta(hasta), hash: grupo.texto() })
    grupo = new Resumen()
  }
  for (const [clave, resultado] of lineas) {
    if (grupo.n === 0) desde = clave
    hasta = clave
    total.agrega(clave, resultado)
    grupo.agrega(clave, resultado)
    if (grupo.n === tamano) cierra()
  }
  if (grupo.n > 0) cierra()
  return { total: total.texto(), grupos }
}

/** El archivo de la huella: el total arriba y después un grupo por línea. */
export function textoDeHuella(h: HuellaConGrupos): string {
  const lineas = h.grupos.map((g, i) => `${i + 1}\t${g.hash}\t${g.desde}\t→\t${g.hasta}`)
  return `total\t${h.total}\n${lineas.join('\n')}\n`
}

/**
 * Compara las líneas con la huella guardada en src/pruebas/huellas/<nombre>.txt
 * y devuelve el total, para que la prueba también lo compare con el número
 * escrito en el código. `tamano` es cuántas líneas van en cada grupo (1 para
 * ver cada línea por separado). Solo sirve en pruebas de src/<carpeta>/, porque
 * Vitest busca el archivo a partir de la prueba que llama.
 */
export async function revisarHuella(nombre: string, lineas: Iterable<Linea>, tamano = TAMANO_GRUPO): Promise<string> {
  const h = huellaConGrupos(lineas, tamano)
  await expect(textoDeHuella(h), `huella ${nombre}`).toMatchFileSnapshot(`../pruebas/huellas/${nombre}.txt`)
  return h.total
}
