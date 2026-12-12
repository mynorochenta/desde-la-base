import { site } from '../config/site'

/**
 * Enlace discreto para avisar que un ejercicio está mal. Abre el formulario
 * vacío en otra pestaña: no se manda nada del ejercicio ni de la persona.
 */
export function ReportarError() {
  return (
    <div className="reporte">
      <a className="boton-texto reporte-enlace" href={site.reportarError.url} target="_blank" rel="noopener noreferrer">
        Reportar un error en este ejercicio
      </a>
      <p className="reporte-nota">Se abre un formulario en otra pestaña. Escribe ahí el ejercicio y lo que crees que está mal.</p>
    </div>
  )
}
