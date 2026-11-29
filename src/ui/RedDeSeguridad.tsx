import { Component, type ErrorInfo, type ReactNode } from 'react'
import { site } from '../config/site'
import './RedDeSeguridad.css'

/**
 * Red de seguridad: si algo falla sin que lo esperemos, la página no queda
 * en blanco. Se muestra un aviso con un botón para volver a intentar y el
 * enlace para reportar el error. No se envía ningún dato: el enlace solo
 * abre el formulario vacío, y el error se queda en la consola del navegador.
 */

export function AvisoAlgoSalioMal({ alReintentar }: { alReintentar: () => void }) {
  return (
    <main className="hoja red-seguridad" role="alert">
      <h1 className="red-seguridad-titulo">Algo salió mal con este problema</h1>
      <p>No es tu culpa. Puedes volver a intentarlo o escribir otro problema.</p>
      <div className="red-seguridad-acciones">
        <button type="button" className="boton" onClick={alReintentar}>
          Volver a intentar
        </button>
        <a className="boton-texto" href={site.reportarError.url} target="_blank" rel="noopener noreferrer">
          Reportar error
        </a>
      </div>
      <p className="red-seguridad-nota">El reporte abre un formulario aparte. No se envía nada tuyo.</p>
    </main>
  )
}

type Estado = { fallo: boolean }

export class RedDeSeguridad extends Component<{ children: ReactNode }, Estado> {
  state: Estado = { fallo: false }

  static getDerivedStateFromError(): Estado {
    return { fallo: true }
  }

  componentDidCatch(error: unknown, info: ErrorInfo) {
    // Solo en la consola de este navegador, para quien esté depurando.
    console.error('Error inesperado', error, info.componentStack)
  }

  reintentar = () => this.setState({ fallo: false })

  render() {
    return this.state.fallo ? <AvisoAlgoSalioMal alReintentar={this.reintentar} /> : this.props.children
  }
}
