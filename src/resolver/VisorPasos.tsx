import { Suspense, lazy, useEffect, useState } from 'react'
import { conceptos } from '../content/concepts'
import { final, rangoPara, type Saltos } from '../lessons/ley-de-signos/saltos'
import type { Paso, Visual } from '../motores/tipos'
import { href, rutas } from '../router'
import { Balanza } from '../ui/Balanza'
import { ExpresionAnimada } from '../ui/ExpresionAnimada'
import { dur, factorDe, velocidades } from '../ui/movimiento'
import { usePrefersReducedMotion } from '../ui/useReducedMotion'
import { useVelocidad } from '../ui/velocidad'
import './Pasos.css'

// La recta (Mafs y GSAP) pesa: se carga solo cuando un paso la usa.
const RectaNumerica = lazy(() => import('../ui/RectaNumerica').then((m) => ({ default: m.RectaNumerica })))

const menos = (n: number) => (n < 0 ? `−${-n}` : `${n}`)

/** La recta en palabras, para lectores de pantalla. */
function describirRecta(m: Saltos): string {
  const fin = final(m)
  const paso = Math.abs(fin - m.inicio)
  if (paso === 0) return `Recta numérica: empiezas en ${menos(m.inicio)} y te quedas ahí.`
  const lado = fin > m.inicio ? 'derecha' : 'izquierda'
  return `Recta numérica: empiezas en ${menos(m.inicio)}, te mueves ${paso} hacia la ${lado} y llegas a ${menos(fin)}.`
}

function Dibujo({ visual, repetir, escala, pausado }: { visual: Visual; repetir: number; escala: number; pausado: boolean }) {
  if (visual.tipo === 'balanza') {
    return (
      <div className="pasos-visual">
        <p className="pasos-visual-titulo">En la balanza</p>
        <Balanza
          key={repetir}
          izq={visual.izq}
          der={visual.der}
          operacion={visual.operacion}
          equilibrada={visual.equilibrada}
          escala={escala}
        />
      </div>
    )
  }
  const modelo: Saltos = { inicio: visual.inicio, saltos: visual.saltos, voltear: visual.voltear }
  return (
    <div className="pasos-visual">
      <p className="pasos-visual-titulo">En la recta numérica</p>
      <Suspense fallback={<p className="sr-only">{describirRecta(modelo)}</p>}>
        <RectaNumerica
          modelo={modelo}
          rango={rangoPara(modelo)}
          repetir={repetir}
          descripcion={describirRecta(modelo)}
          escala={escala}
          pausado={pausado}
        />
      </Suspense>
    </div>
  )
}

/** Botones del árbol del porqué: cada uno abre la mini lección de su tema. */
export function Temas({ paso, problema }: { paso: Paso; problema: string }) {
  return (
    <div className="pasos-temas">
      <span className="pasos-temas-titulo">¿Por qué? Repasa:</span>
      <ul>
        {paso.conceptos.map((c) => (
          <li key={c}>
            <a className="pasos-tema" href={href(rutas.resolver(problema, [c]))}>
              {conceptos[c].nombre}
            </a>
          </li>
        ))}
      </ul>
    </div>
  )
}

/** Velocidad, pausa y repetir de la animación del paso. */
function Controles({
  pausado,
  alPausar,
  alRepetir,
}: {
  pausado: boolean
  alPausar: () => void
  alRepetir: () => void
}) {
  const [velocidad, elegir] = useVelocidad()
  return (
    <div className="pasos-control">
      <div className="pasos-control-botones">
        <button type="button" className="pasos-control-boton" onClick={alPausar}>
          <span aria-hidden="true">{pausado ? '▶' : '❚❚'}</span> {pausado ? 'Seguir' : 'Pausar'}
        </button>
        <button type="button" className="pasos-control-boton" onClick={alRepetir}>
          <span aria-hidden="true">↺</span> Repetir
        </button>
      </div>
      <div className="pasos-velocidad">
        <span className="pasos-velocidad-titulo" id="pasos-velocidad">
          Velocidad
        </span>
        <div className="pasos-segmento" role="group" aria-labelledby="pasos-velocidad">
          {velocidades.map((v) => (
            <button key={v.id} type="button" aria-pressed={v.id === velocidad} onClick={() => elegir(v.id)}>
              {v.nombre}
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}

/**
 * Un paso a la vez. Al llegar a un paso, la expresión pasa sola por sus
 * momentos (antes → después) y los términos viajan a su lugar nuevo. La
 * velocidad elegida multiplica las duraciones de movimiento.ts, y la pausa
 * detiene el avance donde va. Con "reducir movimiento" se muestra directo el
 * último momento, sin controles.
 */
export function VisorPasos({
  pasos,
  problema,
  indice,
  alCambiar,
}: {
  pasos: Paso[]
  problema: string
  indice: number
  alCambiar: (i: number) => void
}) {
  const reducir = usePrefersReducedMotion()
  const [velocidad] = useVelocidad()
  const escala = factorDe(velocidad)
  const [rep, setRep] = useState(0)
  const paso = pasos[indice]
  const n = paso.frames.length
  const clave = `${indice}-${rep}`
  // `clave` dice a qué paso y repetición corresponden el momento y la pausa.
  // Al cambiar de paso o repetir, la animación empieza sin pausa.
  const [momento, setMomento] = useState({ clave: '', f: 0 })
  const [pausa, setPausa] = useState('')
  const pausado = pausa === clave
  const f = reducir ? n - 1 : momento.clave === clave ? momento.f : 0

  useEffect(() => {
    if (reducir || pausado || f >= n - 1) return
    const reloj = window.setTimeout(() => setMomento({ clave, f: f + 1 }), dur.pausa * escala * 1000)
    return () => window.clearTimeout(reloj)
  }, [clave, f, n, reducir, pausado, escala])

  const ultimo = indice === pasos.length - 1
  const seMueve = n > 1 || !!paso.visual

  return (
    <div className="pasos">
      <div className="pasos-principal">
        <p className="pasos-cuenta">
          Paso {indice + 1} de {pasos.length}
        </p>
        <div aria-live="polite">
          <h3 className="pasos-titulo">{paso.titulo}</h3>
        </div>
        <div className="pasos-expresion">
          <ExpresionAnimada frame={paso.frames[f]} grande escala={escala} />
        </div>
        {seMueve && !reducir && (
          <Controles pausado={pausado} alPausar={() => setPausa(pausado ? '' : clave)} alRepetir={() => setRep((r) => r + 1)} />
        )}
        <p className="pasos-explicacion">{paso.explicacion}</p>
        {paso.nota && <p className="pasos-nota">{paso.nota}</p>}
        <Temas paso={paso} problema={problema} />
      </div>

      <aside className="pasos-lado" aria-label="Dibujo y lista de pasos">
        {paso.visual && <Dibujo visual={paso.visual} repetir={indice * 1000 + rep} escala={escala} pausado={pausado} />}
        <div className="pasos-mapa">
          <p className="pasos-visual-titulo">Resumen de los pasos</p>
          <MapaPasos pasos={pasos} actual={indice} alElegir={alCambiar} />
        </div>
      </aside>

      <div className="pasos-botones">
        <button type="button" className="boton boton-chico boton-secundario" disabled={indice === 0} onClick={() => alCambiar(indice - 1)}>
          Anterior
        </button>
        <button type="button" className="boton boton-chico" disabled={ultimo} onClick={() => alCambiar(indice + 1)}>
          Siguiente
        </button>
      </div>
    </div>
  )
}

/**
 * La lista de todos los pasos, numerada igual que "Paso X de Y". El número
 * se escribe en el texto del botón, así se ve grande y el lector de pantalla
 * lo lee junto con el título. `role="list"` conserva la lista para VoiceOver,
 * que la ignora cuando se quitan las viñetas con CSS.
 */
export function MapaPasos({ pasos, actual, alElegir }: { pasos: Paso[]; actual?: number; alElegir: (i: number) => void }) {
  return (
    <ol className="pasos-lista-ol" role="list">
      {pasos.map((p, i) => (
        <li key={i} className={i === actual ? 'pasos-lista-actual' : undefined}>
          <button type="button" className="pasos-lista-titulo" aria-current={i === actual ? 'step' : undefined} onClick={() => alElegir(i)}>
            <span className="pasos-lista-numero">Paso {i + 1}</span>
            <span aria-hidden="true"> · </span>
            {p.titulo}
          </button>
          <ExpresionAnimada frame={{ expr: p.frames[p.frames.length - 1].expr }} />
        </li>
      ))}
    </ol>
  )
}

/** Todos los pasos de una vez, para repasar o para quien prefiere leer (en el teléfono). */
export function ListaPasos({ pasos, actual, alElegir }: { pasos: Paso[]; actual?: number; alElegir: (i: number) => void }) {
  return (
    <details className="pasos-lista">
      <summary>Ver todos los pasos juntos</summary>
      <MapaPasos pasos={pasos} actual={actual} alElegir={alElegir} />
    </details>
  )
}
