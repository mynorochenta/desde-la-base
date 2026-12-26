# Desde la base: guía del proyecto

Plataforma web **gratuita** para estudiantes de Guatemala y Latinoamérica, que les ayuda a salir adelante en matemática. También es un proyecto de portafolio en GitHub.

Este archivo describe la visión completa. Algunas partes ya existen y otras solo están planeadas; cada sección dice cuál es cuál. **No construyas lo planeado sin que te lo pidan.**

## Reglas que no cambian

- **Sin IA y sin APIs de pago.** Nada de modelos de lenguaje, ni en el navegador ni en un servidor. Todo es determinista:
  - generadores con semilla;
  - revisión exacta de respuestas;
  - reglas escritas a mano para reconocer errores.
- **Gratis y sin cuentas.** El progreso vive en `localStorage` y se podrá llevar a otro dispositivo con un código. No hay backend.
- **Sitio estático.** Se publica en Vercel o GitHub Pages con rutas por hash. Debe funcionar bien en un teléfono de gama baja con datos limitados.
- **Cuentas exactas.** Las cuentas usan fracciones exactas (`src/engine/fraction.ts`), nunca decimales de punto flotante.

## Idioma y tono

- **Textos de la interfaz:** español sencillo y neutral, con **tú** ("revisa", "arrastra", "toca").
  - Nada de voseo ni de modismos de un país.
  - También los comentarios del código van con tú.
- **Commits:**
  - autor **Mynor Arias**;
  - mensaje en español, empezando con un verbo en presente ("Agrega…", "Corrige…", "Separa…").
- **Mensajes al usuario en el chat:** en español.

## Las dos secciones

La app tiene dos secciones, con una barra de navegación abajo en el teléfono: **Resolver** y **Aprender**. Comparten el mapa de conceptos (`src/content/concepts.ts`).

### Resolver: la sección principal (en construcción)

Es para el estudiante que tiene un problema **hoy**, por ejemplo uno de la tarea o de una guía de examen. Lo escribe y la app:

1. **Lo resuelve paso a paso**, con animaciones: las partes de la expresión se deslizan de un paso al siguiente (ver [FLIP](#flip-para-los-pasos-de-resolver)).
2. **Explica el porqué de cada paso** en una o dos frases.
3. **Árbol del porqué.** Cada paso trae botones con los temas que usa ("Ley de signos", "Sumar fracciones"). Un botón abre una mini lección ahí mismo; desde ella se puede bajar a temas más básicos (los prerrequisitos del mapa) y volver al problema. Ver [Árbol del porqué](#árbol-del-porqué).
4. **Lo muestra de forma visual** cuando se puede: recta numérica, balanza o gráfica.
5. **"Revisar mi respuesta".** El estudiante escribe lo que le dio y reglas escritas a mano reconocen el error típico.
6. **"Practicar uno igual".** Genera un ejercicio con la misma forma y otros números.

- **Cómo entra el problema:** con MathLive (aprobado), un campo matemático con teclado virtual para el celular, o tocando un ejemplo.
  - MathLive se carga solo en Resolver, sin sonidos y sin fuentes propias (usa las de KaTeX).
  - Siempre hay un campo de texto simple de respaldo: se usa mientras MathLive carga, si tarda más de 8 segundos o si falla.
  - En la computadora se escribe con el teclado físico.
- **Seguridad:** el problema que llega en la URL (`?p=`) es texto no confiable.
  - Nunca se inserta como HTML: siempre pasa por el parser (`src/expr/parse.ts`), que solo acepta una lista cerrada de símbolos.
  - Lo que se dibuja con KaTeX o se le pasa a MathLive sale del AST, no del texto crudo.
  - Si no se puede leer, se muestra como texto plano. Hay pruebas de esto en `src/expr/expr.test.ts`.
- **Números mixtos:** nunca se interpretan desde texto como "1 1/2", porque chocan con la multiplicación implícita. Solo se aceptan con la forma explícita `\mixto{1}{1}{2}` (la tecla 1½ del teclado matemático). Si alguien escribe "1 1/2", la app pregunta qué quiso decir.
- **Convenciones matemáticas:**
  - −3² = −9 y (−3)² = 9. Al escribir −3² se muestra una nota.
  - La multiplicación sin signo tiene la misma prioridad que la de con signo: 6 ÷ 2(1 + 2) = 9. Se muestra una nota que dice que algunos libros y calculadoras dan 1 y recomienda usar paréntesis.
  - "3/4" entre dos números es una fracción y se agrupa primero: 6 ÷ 3/4 = 8.
  - En un exponente no se agrupa: el exponente sin paréntesis es solo el número completo con su signo (x^10, x^-1), una letra o un paréntesis. 2^4/2 = (2^4)/2 = 8 y x^2/3 = (x^2)/3; para lo otro se escribe x^(2/3).
  - Varias barras seguidas van de izquierda a derecha: x/2/3 = (x/2)/3 y 12/2/3 = 2.
  - 3/4x es ¾ · x y 6 ÷ 2x es (6 ÷ 2) · x. 2^3^2 es 2^(3²).
  - División entre cero: "no está definido".
  - Decimales: todavía no se aceptan. **Siguiente mejora**, porque son comunes en el examen de admisión de la USAC.
- **"Así entendí tu problema" (hecho):** si el problema se puede leer de dos maneras, debajo del dibujo salen "Es decir:" (el problema con · y paréntesis), una nota corta y un botón que abre la otra lectura. Si es claro, no sale nada de eso.
  - Los casos son los de `AvisoId` en `parse.ts`: 3/4x, 6 ÷ 2(1 + 2) y 6 ÷ 2x, −3², 2^3^2 y 2^4/2. El parser marca qué nodos se aclaran y reescribe el problema con paréntesis para la otra lectura (`Aviso.otra`); `expr/aclarar.ts` arma el "Es decir:". No cambia el valor.
  - Un `\frac` ya dibujado no es ambiguo: \frac{3}{4}x no avisa. Por eso los enlaces que arma la app usan LaTeX.
  - En MathLive la tecla / escribe una barra en línea (`sinTeclaDeFraccion` en `mathlive.ts`), porque su fracción se llevaba todo lo que sigue. La fracción vertical está en el teclado virtual.
  - Límites de MathLive: después de una letra el cursor se queda en el exponente (se sale con →), y al teclear 2^3^2 se pierde el 3.
- **Ecuaciones:** la explicación principal es "hacer lo mismo en los dos lados", con la balanza. "Pasa al otro lado con el signo contrario" solo aparece como atajo, en una nota. Los generadores de Aprender enseñan lo mismo.
  - Orden de los pasos: quitar paréntesis y repartir fracciones, multiplicar los dos lados por el mcm para quitar fracciones, juntar términos parecidos, llevar la letra a la izquierda, llevar los números a la derecha y dividir entre el número que acompaña a la letra.
  - Los tres casos: una solución, sin solución (queda algo como 0 = 5) e infinitas soluciones (0 = 0). Cada uno se explica en palabras y con la balanza (inclinada si nunca se cumple).
  - La comprobación se le muestra al estudiante: el número en lugar de la letra en la ecuación original, y cuánto da cada lado. En los casos sin solución o infinitas, se prueba con dos números.
  - Lo que no es lineal (x², x·x, x en el denominador, dos letras, x en un exponente, expresión sin =) se rechaza con su razón y se ofrece el tema más cercano.
- **Diseño adaptable:** funciona en celular, tablet y computadora. En pantallas grandes se aprovecha el espacio (por ejemplo, los pasos y la visual lado a lado). Cada etapa se prueba en los tres tamaños.
- **Si no lo reconoce:** lo dice con claridad y ofrece el tema más cercano en Aprender. **Nunca inventa un resultado.**
- **Verificación antes de mostrar:** todo resultado se comprueba de forma independiente, por ejemplo sustituyendo la solución en la ecuación. Si la comprobación falla, no se muestra la solución.
- **Motores hechos:**
  1. Aritmética: enteros, ley de signos, fracciones y jerarquía de operaciones.
  2. Ecuaciones lineales con una incógnita, con balanza visual.

### Aprender: la sección secundaria (existe, fase 1)

Es lo que se construyó primero. Se queda igual, pero ya no es la portada:

1. **Diagnóstico adaptativo.** Son 12 preguntas como máximo. Recorre el mapa de conceptos: si fallas un tema baja a sus prerrequisitos, y si lo dominas sube.
   - Código: `src/diagnostic/machine.ts` y `src/screens/Diagnostico.tsx`.
2. **Mapa y ruta.** Mapa animado con lo dominado, lo que ya puedes aprender y lo bloqueado, más la ruta recomendada.
   - Código: `src/screens/Resultado.tsx` y `src/ui/MapaConceptos.tsx`.
3. **Lecciones.** Por ahora existe una sola, ley de signos (`src/lessons/ley-de-signos/`). Sigue este orden: exploración visual → ejemplo guiado → práctica generada → mini prueba que desbloquea lo siguiente.

## Navegación (aprobada, hecha en la etapa 1)

Rutas por hash:

| Ruta | Pantalla | Pestaña |
| --- | --- | --- |
| `#/` | Resolver: escribir el problema | Resolver |
| `#/resolver?p=<problema>` | La solución paso a paso | Resolver |
| `#/resolver?p=<problema>&tema=signos,enteros` | Mini lección abierta (la pila de temas va en la ruta) | Resolver |
| `#/aprender` | La portada que antes era el inicio | Aprender |
| `#/diagnostico`, `#/resultado`, `#/leccion/<id>` | Igual que ahora | Aprender |

- El problema va en la ruta. Así el botón "atrás" del teléfono funciona y un problema se puede compartir como enlace. No se guarda en ningún servidor.
- La mini lección es una hoja que sube desde abajo. "Atrás" la cierra o vuelve al tema anterior.
- La barra de secciones va abajo en el teléfono y arriba desde 48rem (tablet y computadora). Se esconde mientras el teclado matemático está abierto.
- `#/dev/flip` es una prueba de la animación FLIP que solo existe con `npm run dev`.

## Arquitectura de Resolver (aprobada; el núcleo está hecho desde la etapa 1)

No hay un sistema de álgebra general. Hay **un motor pequeño por tipo de problema**. Agregar un motor es agregar una carpeta: el registro los encuentra solo con `import.meta.glob`, sin tocar nada más.

```
src/
├─ expr/            Núcleo compartido nuevo
│                     · ast.ts       tipos del árbol (Nodo)
│                     · parse.ts     texto o LaTeX de MathLive → AST, con avisos
│                     · aclarar.ts   el mismo problema con · y paréntesis ("Es decir:")
│                     · evaluar.ts   valor exacto con Fraction
│                     · tokens.ts    AST → tokens con clave estable, y AST → LaTeX
│                     · construir.ts atajos para armar árboles con ids elegidos
│                     · sustituir.ts pone un número en lugar de la letra (la comprobación que ve el estudiante)
│                     · respuesta.ts lee la respuesta del estudiante (un solo número) con el mismo parser
├─ motores/
│  ├─ tipos.ts      Motor, Solucion, Paso, Frame, Visual
│  ├─ registro.ts   despachador: usa el primer motor que detecta el problema y verifica
│  ├─ cercano.ts    tema más cercano y la razón en palabras (porQueNo) cuando ningún motor puede
│  ├─ aritmetica/   motor.ts, pasos.ts (pasos y su porqué), numeros.ts, mensajes.ts (textos de sus errores), parecido.ts, motor.test.ts
│  ├─ cambiar.ts    cambia los números de un problema y conserva su forma (practicar uno igual)
│  └─ ecuacion-lineal/ lineal.ts (términos y por qué no es lineal), pasos.ts (balanza), mensajes.ts (textos y orden de sus errores), motor.ts, motor.test.ts
├─ errores/        Catálogo de errores típicos que usan Aprender y Resolver (ver Errores típicos)
├─ content/mini/    mini lecciones del árbol del porqué, una por concepto (index.ts las junta)
├─ resolver/       CampoProblema (MathLive + texto de respaldo), mathlive.ts (carga y teclado),
│                    VisorPasos, RevisarRespuesta, CajaResultado (resultado y comprobación),
│                    HojaTema (mini lección), temas.ts (lee ?tema=)
└─ screens/Resolver.tsx, screens/Solucion.tsx, ui/ExpresionAnimada.tsx, ui/BarraSecciones.tsx
```

Interfaz de cada motor:

```ts
type Motor<P> = {
  id: string                                  // 'aritmetica', 'ecuacion-lineal'
  prioridad: number                           // el despachador prueba de menor a mayor
  detectar(ast: Nodo): P | null               // ¿es mío? Por estructura, no por texto
  resolver(p: P): Solucion
  comprobar(p: P, s: Solucion): boolean       // verificación independiente del resultado
  revisar(p: P, respuesta: string): Revision  // "Revisar mi respuesta": correcto o error típico
  expresion(p: P): Nodo                       // el AST del problema
  parecido(p: P, semilla: number): P | null   // "Practicar uno igual"; null si no halló uno sencillo
}

type Solucion = { pasos: Paso[]; resultado: Resultado }
// Resultado: un valor exacto, x = valor, "sin solución", "infinitas soluciones"
// o "no está definido" (división entre cero)

type Paso = {
  titulo: string                              // "Multiplica primero"
  explicacion: string                         // el porqué, en una o dos frases
  frames: Frame[]                             // normalmente antes y después
  conceptos: ConceptoId[]                     // botones del árbol del porqué
  visual?: Visual                             // recta, balanza o gráfica
}

type Frame = { expr: Nodo; resaltar?: string[] }
// Cada nodo del AST lleva un id estable. Los tokens salen del AST y su clave es ese id.
```

- **El AST manda.** Cada frame guarda la expresión como AST, no solo como dibujo. Así las pruebas evalúan cada frame y comprueban que el valor no cambia entre pasos.
- **Identidad de los términos.** El motor decide qué término es "el mismo" de un paso a otro dándole el mismo id. Es parte de la solución, no de la vista.
- **Núcleo que se reutiliza:** `engine/fraction.ts`, `engine/rng.ts`, `expr/respuesta.ts` (para leer respuestas), `engine/verify.ts` (revisa una respuesta de Aprender) y el catálogo de errores `src/errores/`.
- **Un solo parser (hecho).** Problemas y respuestas se leen con el tokenizador y el parser de `src/expr/parse.ts`. Antes había un lector aparte para respuestas (`src/engine/parse.ts`), que se borró. Decisiones:
  - `expr/respuesta.ts` tiene el mismo `leerRespuesta`, con los mismos mensajes. Lo usan Aprender (`engine/verify.ts` y `Responder`) y "Revisar mi respuesta" de los dos motores.
  - Una respuesta es un solo número, así que ahí sí se aceptan decimales (0.5 y 0,5) y el mixto "1 1/2". El tokenizador tiene la opción `decimales`, apagada al leer problemas; Resolver sigue rechazando decimales y preguntando por "1 1/2".
  - Antes de borrar el lector viejo, el nuevo se comparó con él en más de un millón de entradas (todas las combinaciones del teclado de Aprender hasta 5 teclas, textos al azar, respuestas de cada generador y de "Revisar mi respuesta") y dio lo mismo en todas. `expr/respuesta.test.ts` guarda ese resultado como huellas, para que no cambie.
  - Un mixto enorme como "999999999 1/99999999" ya no hace caer la app: ver [Números grandes](#números-grandes-y-red-de-seguridad).
- **Errores típicos (hecho):** un solo catálogo para Aprender y Resolver. Ver [Errores típicos](#errores-típicos-hecho).
- **El porqué del orden.** Cada paso de una operación dice por qué va en ese momento (paréntesis, potencias, multiplicar antes de sumar, izquierda a derecha). Lo calcula `porQueAhora` en `pasos.ts`, y en ese caso el paso también ofrece el botón de "Orden de las operaciones".
- **Revisar mi respuesta.** Cada error típico es una forma equivocada de calcular, por ejemplo ir de izquierda a derecha sin jerarquía o sumar numeradores con numeradores y denominadores con denominadores. Si la respuesta del estudiante coincide con una, se explica ese error y se señala el paso donde se separó del camino correcto.
- **Practicar uno igual.** Cambia los números del AST con una semilla y conserva la forma. Repite hasta que el resultado sea sencillo: sin división entre cero y con denominadores pequeños.
- **Pruebas por motor** (Vitest), con muchas semillas:
  - el resultado coincide con la evaluación independiente;
  - cada paso conserva el valor de la expresión, o el conjunto solución de la ecuación;
  - casos borde: negativos, fracciones, ceros, división entre cero, ecuaciones sin solución o con infinitas soluciones;
  - no detecta problemas que no son suyos (por ejemplo, x² = 4 no es una ecuación lineal).

## Errores típicos (hecho)

Un solo catálogo calcula los errores típicos de las dos secciones: `src/errores/`. Cada función es una forma equivocada de calcular y da el valor al que lleva, o `null` si no aplica. El catálogo no tiene textos: cada sección conserva los suyos.

- **Archivos:**
  - `aritmetica.ts`: errores de operaciones (izquierda a derecha, entero solo arriba, restar un negativo, potencias, dividir sin voltear…).
  - `evaluar-con-error.ts`: evalúa un problema completo de Resolver (el AST) con un solo error del catálogo.
  - `ecuacion.ts`: errores al despejar ax + b = cx + d (signo de x, signo del número, restar el coeficiente, dividir al revés…).
  - `generales.ts`: signo cambiado, fracción volteada y volteada con signo.
- **Quién usa qué:**
  - Aprender: cada plantilla de `content/generators/*.ts` llama al catálogo para el `valor` de sus errores, y deja sus textos (con los números del ejercicio) y su orden. `engine/verify.ts` usa `generales.ts`.
  - Resolver: `motores/aritmetica/mensajes.ts` y `motores/ecuacion-lineal/mensajes.ts` tienen los textos, los pasos que señalan y el orden.
  - **El orden importa:** si dos errores dan el mismo valor, gana el primero de la lista de esa sección.
- **Errores de una sola sección:** están en el catálogo con la marca "Solo Aprender" o "Solo Resolver" y siguen activos solo ahí hasta que el autor decida. Activar uno en la otra sección es agregarlo a su lista, con su texto.
- **Tres errores que antes cada sección calculaba distinto (unificados).** Ahora se detectan igual en Aprender y en "Revisar mi respuesta":
  1. **Sumar arriba con arriba y abajo con abajo** (`sumaDirecta` y `sumasDirectas` en `aritmetica.ts`): con los números tal como se escribieron y después de simplificar cada fracción. 2/4 + 1/4 → 3/8 y → 1/3 son el mismo error.
  2. **El mismo error en una resta:** restar arriba y abajo (3/8 − 1/3 → 2/5) o restar arriba y sumar abajo (3/8 − 1/3 → 2/11; 5/7 − 2/7 → 3/14), también como se escribe y simplificado. Si abajo queda 0, esa forma se ignora.
     - Son las cuatro formas de `FORMAS_SUMA_DIRECTA`. En Resolver, la forma de siempre se aplica en todas las sumas y restas; las demás, en una sola suma o resta (`evaluar-con-error.ts`, `Variante`).
     - En una resta, el texto de las dos secciones empieza con lo que hizo el estudiante: "Parece que restaste arriba con arriba y abajo con abajo." o "Parece que restaste arriba pero sumaste abajo." Resolver sigue con "…después se restan solo los de arriba"; Aprender, con su texto de siempre y los números del ejercicio ("Los de abajo no se restan / no se suman…", o con el mismo denominador "…Solo restas los de arriba"). En una suma no cambia nada.
     - En Resolver, `ConError.resta` dice qué se hizo abajo; si el error también se cometió en una suma del mismo problema, queda el texto de la suma.
  3. **Signo del producto o del cociente:** se detecta cuando el valor está bien y el signo no y al menos uno de los dos números es negativo (7 · (−2) → 14, −3 · −4 → −12, 14 ÷ (−2) → 7). En Resolver también dentro de un problema largo: prueba el signo al revés en un solo producto o cociente, de afuera hacia adentro. Con dos positivos queda el mensaje general.
     - Las dos secciones usan el texto de Aprender, `reglaDelSigno` en `content/generators/signos.ts`: "Revisa el signo. Negativo por negativo da positivo." (o "entre" en la división) y "…Cuando un número es negativo y el otro positivo, el resultado es negativo."
     - En Resolver el error se llama `signo-producto` (antes `menos-por-menos`). En Aprender también lo tiene la multiplicación de fracciones.
- **Solo formas creíbles (criterio aprobado por el autor).** Lo que cada sección ya detectaba antes de unificar no cambia. Las formas nuevas solo cuentan si:
  - el error pasa en una sola operación del problema y lo demás está bien hecho;
  - sumar arriba y abajo: las dos fracciones están escritas en el problema (no salen de otra cuenta), ninguna es un entero disfrazado (3/3, 6/3), el resultado no es 0 y, si se resta abajo, el de abajo queda positivo (`sumaDirectaCreible`);
  - signo: al menos uno de los dos números es negativo.
  - Si no es creíble, se muestra el mensaje general. Por eso hay casos que cada sección ya detectaba con su forma de antes y la otra no: Resolver 1/10 − 5/10 → 0, Aprender 3/4 − 1/5 → −2.
- **Las formas nuevas no le quitan respuestas a los errores de antes.** Cada sección prueba primero lo que ya detectaba, en su orden de siempre, y después las formas nuevas (Resolver: segunda vuelta de `erroresPosibles`; Aprender: `sumaDirectaAprender` en `fracciones.ts` las pone al final de la lista). Una forma nueva tampoco toma el valor de una regla general de `verify.ts` (signo cambiado, volteada). La única excepción pedida: el signo del producto le gana a la regla general de signo, porque su texto explica la regla.
- **Pruebas de huella** (`errores/huellas.test.ts`, entradas en `huellas.casos.ts`): antes de borrar los cálculos viejos se guardó lo que detectaban en 1,5 millones de líneas. Cubren cada plantilla de Aprender con 400 semillas (su lista de errores y muchas respuestas), "Revisar mi respuesta" en los dos motores (ejemplos, mini lecciones, sus parecidos, los problemas de Aprender y 4 000 al azar) y "Practicar uno igual". Cada respuesta es un valor de error, la correcta, su negativo, su inversa, los enteros de −20 a 20 o fracciones al azar. Con el catálogo dieron lo mismo en todas.
  - Al unificar los tres errores cambiaron a propósito. Comparadas línea por línea con las de antes (y las respuestas nuevas también con el código de antes): 1 299 detecciones nuevas, 1 143 respuestas que ahora muestran el texto de la regla del signo (antes el genérico "revisa el signo" o "menos por menos da más"), ninguna detección perdida, ninguna respuesta que pasara a otro error y ninguna respuesta correcta cambiada. La huella de `expr/respuesta.test.ts` que usa los errores de Aprender también cambió, solo porque hay más valores de error que leer.
  - `errores/unificados.test.ts`: los ejemplos de los tres errores en las dos secciones, el criterio de lo creíble, y que una respuesta correcta (también sin simplificar) nunca es un error (cada plantilla de Aprender con 400 semillas y todos los problemas de las huellas en Resolver).
- **Lo que se borró:** las variantes `sumaDirectaSimplificada`, `sumaDirectaComoSeEscribe` y `menosPorMenos` (al unificar). Antes, el cálculo de `motores/aritmetica/errores.ts` y `motores/ecuacion-lineal/errores.ts`, la copia de la regla de signo en el motor de ecuaciones, las reglas sueltas de `verify.ts`, las fórmulas escritas a mano en los 6 generadores y el ayudante `intentar` de `engine/ejercicio.ts`.

## Números grandes y red de seguridad (hecho)

Las cuentas usan `Fraction` con números de JavaScript, que solo son exactos hasta 2^53 − 1 (unos 9 000 billones). Si un número se pasa, `Fraction.of` lanza un `RangeError`.

- **Límite:** cada número escrito tiene hasta 9 cifras (`DIGITOS_MAXIMOS` en `parse.ts`), los exponentes van hasta 12 (`EXPONENTE_MAXIMO` en `evaluar.ts`) y todo valor, incluso a mitad de una cuenta, tiene que caber exacto en una fracción. Ningún problema de estudiante se acerca a eso.
- **Respuestas** (`expr/respuesta.ts`): si el valor no cabe, `leerRespuesta` devuelve el mensaje `DEMASIADO_GRANDE`: "Ese número es demasiado grande para revisarlo. Prueba con uno más pequeño." Lo ven "Revisar mi respuesta" de los dos motores y las respuestas de Aprender, y no cuenta como intento.
  - Antes, `valorDe` lanzaba un error con el mixto "999999999 1/99999999" (999999999 · 99999999 + 1 ≈ 10^17), y nadie lo atrapaba.
  - Una respuesta con un número de 10 cifras o más (fuera de los decimales), que se leería bien con menos cifras, también dice "demasiado grande". Antes decía "No se entiende esa respuesta…". El autor aprobó el cambio, que movió 2 casos reales y la huella de textos al azar (7 de 200 000 entradas) en `respuesta.test.ts`.
- **Problemas** en Resolver: ya estaban protegidos. `evaluar` convierte el `RangeError` en `demasiado-grande`, el despachador atrapa cualquier error de un motor, y `porQueNo` lo dice en palabras ("Los números son demasiado grandes para explicarlo paso a paso" o "Solo resuelvo potencias con exponentes enteros de hasta 12").
- **Red de seguridad** (`ui/RedDeSeguridad.tsx`): envuelve cada pantalla en `App.tsx` y se reinicia al cambiar de ruta. Ante cualquier error inesperado muestra "Algo salió mal con este problema", un botón "Volver a intentar" y el enlace "Reportar error" (abre el formulario vacío de `site.ts`). No envía ningún dato; el error solo va a la consola del navegador.
  - Los errores de botones y formularios no llegan solos a la red: `useProtegido` (`ui/useProtegido.ts`) los manda. Lo usan `RevisarRespuesta` y `Responder`.
- **Pruebas:** `src/motores/grandes.test.ts` (respuestas, problemas, los dos motores, Aprender, miles de textos al azar con números enormes y la red de seguridad).

## Huellas (pruebas que cuidan que nada cambie sin querer)

Una huella resume miles de entradas y lo que da cada una en "cantidad hash". Si cambia una sola línea, la prueba falla.

- **Código:** `src/pruebas/huella.ts` (solo pruebas). Además del total, guarda un hash por cada grupo de 1 000 líneas en `src/pruebas/huellas/<nombre>.txt`, con la primera y la última entrada del grupo. Si una huella falla, Vitest muestra justo los grupos que cambiaron.
- **Lo que cuidan:**
  - `parser-escogidos` (un grupo por caso: los ambiguos, lo que produce MathLive y las convenciones), `parser-lecturas` (AST con sus ids, avisos y errores de unas 166 000 entradas) y `parser-dibujos` (lo que dibuja "Así entendí tu problema"): `src/expr/lectura.test.ts`.
  - `soluciones`: pasos, frames con su AST, resultado y comprobación de los dos motores, y lo que se dice cuando ningún motor reconoce el problema: `src/motores/soluciones.test.ts`.
  - `errores-*` (errores típicos) y `respuesta-*` (lector de respuestas), las de antes, con los mismos totales.
- **Cambiarlas** solo cuando el cambio es a propósito y el autor lo aprobó: `npx vitest run -u <prueba>` vuelve a grabar los archivos, y el total escrito en la prueba se cambia a mano.

## Árbol del porqué

Cada paso tiene botones con los conceptos que usa. Cada botón abre la **mini lección** de ese concepto:

```
Paso: 2x − 1 = 8x + 11  →  2x − 8x = 11 + 1
  [Ecuaciones lineales] [Ley de signos]
        └─ Mini lección: Ley de signos
           · la regla en una frase y un ejemplo
           · 2 o 3 ejercicios cortos para probar
           · ¿Te cuesta? Baja a: [Números enteros]   ← prerrequisitos del mapa
           · Abrir la lección completa en Aprender    ← si existe
           · Volver al problema
```

- **El árbol es el mapa de conceptos.** Bajar es ir a los prerrequisitos de `concepts.ts`. No hay otro grafo.
- **Es contenido escrito a mano**, en `src/content/mini/<concepto>.ts`. Los ejercicios cortos salen de los generadores que ya existen.
- **Se ve como una hoja** que sube desde abajo, con una fila de migas ("Ley de signos › Enteros") para volver.

## Animaciones: tokens y FLIP

### Lo que ya existe

- **Motion** para la interfaz (entradas, retroalimentación, marcas de bien y mal).
- **GSAP** para secuencias: el mapa del resultado y los saltos de la recta numérica.
- Siempre se respeta `prefers-reduced-motion`. Con movimiento reducido se muestra directamente el estado final (ver `src/ui/useReducedMotion.ts`).

### Tokens de movimiento (hechos en la etapa 1)

Hoy las duraciones y curvas de animación están escritas en cada componente. La meta es moverlas a tokens, como ya están los colores y las letras en `src/styles/tokens.css`:

- **En CSS:** `--dur-rapida`, `--dur-media`, `--dur-lenta`, `--dur-pausa` (tiempo para leer un momento de un paso), `--curva-entrada`, `--curva-salida`, `--curva-rebote`.
- **En TypeScript:** un módulo espejo (por ejemplo `src/ui/movimiento.ts`) para Motion y GSAP, con los mismos nombres y valores.
- **Regla:** ninguna animación nueva escribe una duración a mano; usa un token. Las animaciones viejas se pasan a tokens cuando se toquen.

### FLIP para los pasos de Resolver (hecho en la etapa 1: `src/ui/ExpresionAnimada.tsx`)

Cada frame se dibuja como una lista de tokens con clave estable. Al pasar de un frame al siguiente, cada token **viaja** de su lugar anterior al nuevo. Así se ve que el 8x cruzó al otro lado y cambió de signo, en vez de que la línea se redibuje entera.

1. **First:** se mide la posición de cada token en el frame de antes.
2. **Last:** se dibuja el frame nuevo y se mide otra vez.
3. **Invert:** se aplica a cada token el `transform` que lo devuelve a su lugar anterior.
4. **Play:** se anima hasta `transform: none`.

- **Implementación:** `layout="position"` y `layoutId` de Motion dentro de un `LayoutGroup` por expresión. No agrega peso.
- **Tokens que aparecen o desaparecen:** los nuevos entran con fade; los que se cancelan salen tachados con la pluma roja.
- **Fracciones:** un token de fracción tiene su numerador y su denominador como tokens hijos, para que un número pueda subir o bajar.
- **Movimiento reducido:** sin desplazamiento, solo el cambio de estado.

### Velocidad, pausa y repetir (hecho)

Los pasos de Resolver tienen controles debajo de la expresión (`VisorPasos.tsx`):

- **Velocidad:** muy lento, lento, normal y rápido; **lento** es la inicial. Cada una es un factor (`velocidades` en `src/ui/movimiento.ts`) que multiplica los tokens `dur`; no hay duraciones nuevas. La expresión, la balanza y la recta usan el mismo factor (prop `escala`).
- **Se recuerda** en el navegador con `localStorage` (`src/ui/velocidad.ts`, clave `desde-la-base:velocidad`, con try/catch). Si no se puede guardar, funciona igual mientras la página esté abierta.
- **Pausar / Seguir** detiene el avance de los momentos del paso y la secuencia de la recta (GSAP). Las transiciones cortas de Motion que ya empezaron terminan solas.
- **Repetir** vuelve a empezar el paso actual, sin pausa. Cambiar de paso también quita la pausa.
- Con **movimiento reducido** no se muestran estos controles: el paso aparece ya terminado.

### Lista numerada de pasos (hecho)

La lista "Resumen de los pasos" (columna derecha en computadora; antes se llamaba "Todos los pasos" y el autor eligió el título nuevo porque se entendía mal) y "Ver todos los pasos juntos" (teléfono y tablet) salen del mismo componente, `MapaPasos` en `VisorPasos.tsx`, así que se ven igual en todos los motores y con cualquier cantidad de pasos.

- Cada paso dice su número escrito: **"Paso 1 · Quita los paréntesis"**, con la expresión que queda debajo. El número es el mismo de "Paso X de Y".
- Es un `<ol role="list">` sin viñetas: el número va en el texto del botón para que se vea grande y el lector de pantalla lo lea con el título. `role="list"` es porque VoiceOver deja de anunciar la lista cuando se quitan las viñetas con CSS.
- El paso actual lleva resaltador, letra gruesa, `aria-current="step"` y una raya de tinta a la izquierda (para quien no distingue el amarillo). En el teléfono también se marca.
- Solo presentación: los motores no cambian. Pruebas en `src/resolver/VisorPasos.test.ts`.

## Diseño

La dirección visual es **"A · Cuaderno"**:

- **Fondo:** papel con cuadrícula azul claro y margen rojo.
- **Colores con significado:**
  - tinta azul `#1F3FBF` para enseñar;
  - rojo `#E0322B` para corregir;
  - resaltador `#F5E34A` para lo importante.
- **Letras:** Kalam (escrita a mano) para títulos y anotaciones, y Atkinson Hyperlegible para leer.
- **Lo que se evita:** el aspecto genérico de páginas hechas con IA. Nada de tarjetas iguales con sombra gris, degradados decorativos ni etiquetas en mayúsculas.
- **Diseño mobile-first.**
- **Accesibilidad:**
  - foco visible;
  - etiquetas para lectores de pantalla;
  - toda figura animada tiene su descripción en palabras.

## Estructura actual

```
src/
├─ engine/        Motor matemático
│                   · fracciones exactas
│                   · RNG con semilla
│                   · verificador
├─ content/       Mapa de conceptos (concepts.ts, grafo.ts) y generadores por tema
├─ diagnostic/    Máquina del diagnóstico adaptativo
├─ lessons/       Avance de lecciones (leccion.ts); cada lección en su carpeta
├─ storage/       Progreso versionado en localStorage
│                   · schema.ts valida y migra
│                   · también tiene codificar/decodificar para el código de exportación
├─ expr/          Parser → AST, evaluador exacto, tokens y LaTeX, y lector de respuestas (Resolver y Aprender)
├─ motores/       Contrato de motores, despachador con verificación, tema cercano
├─ errores/       Catálogo de errores típicos (cálculo sin textos) que usan Aprender y Resolver
├─ resolver/      Campo para escribir el problema, visor de pasos, revisar mi respuesta y la hoja de mini lección
├─ screens/       Resolver, Solucion, Inicio (portada de Aprender), Diagnóstico, Resultado, LeccionSignos
├─ ui/            BarraSecciones, ExpresionAnimada, movimiento.ts, velocidad.ts, Teclado, Responder, RectaNumerica (Mafs), MapaConceptos, Formula (KaTeX)…
├─ config/        site.ts: enlaces de los formularios externos (Google Forms: reportar error, sugerencias)
└─ pruebas/       Huellas para las pruebas (huella.ts) y sus hashes por grupo (huellas/*.txt); no llega a la página
```

Tecnologías: Vite 8, React 19, TypeScript estricto (sin `enum`), Mafs, KaTeX, MathLive, Motion, GSAP, Vitest y oxlint.

## Comandos

```bash
npm run dev      # servidor local (puerto 5173)
npm test         # Vitest
npm run lint     # oxlint
npm run build    # tsc -b y vite build → dist/
```

Antes de cada commit tienen que pasar sin errores:

- las pruebas;
- el lint;
- `tsc -b`.

## Forma de trabajo

- Se construye **por etapas**. Al terminar cada etapa se avisa para que el autor la pruebe antes de seguir.
- No se construyen fases futuras sin que se pidan.
- **Un solo hilo de trabajo a la vez.** En Resolver se construye un motor a la vez, con las pruebas pasando, y se avisa para probarlo.
- **Si algo falta o no se puede, se dice exactamente qué y se para.** No se inventa ni se simula.
- **Se revisa que el contenido matemático sea correcto.**
- **Se pide aprobación al autor antes de:**
  - cambiar la arquitectura, o borrar o reescribir partes grandes del código;
  - agregar una dependencia nueva (con el porqué, cuánto pesa y si tiene costo o licencia restrictiva);
  - usar cualquier servicio externo, API o base de datos, o algo que pueda costar dinero;
  - recolectar cualquier dato de usuarios;
  - publicar en internet o cambiar la configuración del repositorio;
  - reescribir el historial de git o borrar ramas;
  - manejar claves o secretos (nunca se suben al repositorio).
- **Este archivo se actualiza al terminar cada etapa.**
- **Publicación pendiente.** Todavía no se publica el sitio, ni en Vercel ni en GitHub Pages, hasta que el autor lo pida. El workflow de Pages solo corre a mano. Ver [Publicación en Vercel](#publicación-en-vercel-lista-sin-publicar).

## Publicación en Vercel (lista, sin publicar)

El repositorio está listo para importarse en Vercel; el autor lo conecta cuando quiera. Nadie más publica ni conecta servicios.

- **Se publica desde `main`.** Cada push a `main` (por ejemplo, al fusionar un PR) publica el sitio de producción.
- **Cada PR genera una vista previa** con su propio enlace, para probarlo antes de fusionar.
- **Ajustes al importar:** framework **Vite**, comando de build `npm run build`, carpeta de salida `dist`, instalación `npm install` (o `npm ci`), sin variables de entorno. `vercel.json` ya los fija, junto con un caché largo para `assets/` (archivos con hash).
- **Sin rewrite a `index.html`:** las rutas van en el hash (`#/resolver?p=…`). El servidor siempre recibe `/`, así que recargar cualquier pantalla no da 404.
- **`base: './'`** en `vite.config.ts`, a propósito: el mismo build sirve en la raíz de Vercel y en `usuario.github.io/repositorio/`. Fuentes, íconos y scripts salen con rutas relativas.
- **Enlaces que se comparten:** `/#/resolver?p=<problema codificado>`. El `?p=` antes del `#` (por ejemplo `/?p=3/4`) no se lee.
- **Nada de analítica, cookies ni recolección de datos** sin aprobación del autor (tampoco `@vercel/analytics` ni Speed Insights).
- **Formularios** (`src/config/site.ts`): Google Forms para reportar un error y para sugerencias. Todos los enlaces abren el formulario **vacío** en otra pestaña con `rel="noopener noreferrer"`; no se prellenan con datos del ejercicio ni de la persona. Lo revisa `src/config/site.test.ts`.

## Fases

1. **Prototipo (hecho):**
   - mapa de conceptos;
   - diagnóstico;
   - mapa de resultado;
   - lección de ley de signos;
   - retroalimentación sin IA;
   - progreso local.
2. **Fase 2: Resolver (hecha; falta que el autor la pruebe).** Va por etapas, y cada una se prueba antes de seguir:
   1. **(Hecha)** Núcleo y navegación: parser → AST, evaluador exacto, despachador, tokens y FLIP, barra Resolver / Aprender y entrada del problema. Sin motores todavía: todo problema dice "todavía no sé resolverlo".
   2. **(Hecha)** Motor de aritmética: pasos animados, recta numérica, revisar mi respuesta, practicar uno igual y las mini lecciones de sus conceptos.
   3. **(Hecha)** Motor de ecuaciones lineales: balanza, casos sin solución o con infinitas soluciones y su mini lección.
3. **Núcleo algebraico (aprobado el 2026-12-18; va por etapas).** Meta: llegar a cálculo siguiendo el orden del repaso de álgebra de Stewart, sin copiar ejercicios ni textos de ningún libro. Cada tema trae mini lección, motor con pasos y revisión de respuestas, y práctica.
   - **Decisiones:** todo propio, sin librerías en la página (una librería solo para pruebas se pide aparte, si hace falta al factorizar); "1/2x" en texto es ½·x, con aviso; e e i siguen siendo letras; √(x²) = |x| con nota, y responder x es "casi" (solo vale si x ≥ 0); sin BigInt por ahora.
   - **Interfaz:** se mejora "Así entendí tu problema" (no hay pantalla nueva) para aclarar casos ambiguos con · y paréntesis; teclado con letras y √; la tarea (Simplificar, Expandir, Factorizar) se elige antes de resolver, con Simplificar marcada. Cada pantalla se describe al autor antes de hacerla.
   - **Arquitectura aprobada:** `Resultado` de tipo expresión con condiciones de dominio, tareas por motor, comprobación con forma normal y con puntos (si no están de acuerdo, no se muestra la solución) y la carpeta `src/algebra/`. Separar `detectar` y `resolver` para cargar cada motor solo cuando se usa va en su propio PR.
   - **Etapas:** 0, huellas **(hecha)** → mejorar "Así entendí tu problema" **(hecha)** → 1, núcleo sin cambios visibles → carga perezosa de motores → 2, motor "Expandir y simplificar" → 2b, Aprender (nodos nuevos, lección y diagnóstico) → 3, fracciones algebraicas → factorizar → …
   - **Para después (no se construye todavía):** modo "¿Qué harías ahora?" (elegir el paso entre 2 o 3 opciones; las equivocadas salen del catálogo de errores) y botón "Me perdí aquí" en cada paso.
4. **Después de Resolver:**
   - decimales en los motores (siguiente mejora, por el examen de la USAC);
   - portada y pantallas de Aprender aprovechando el ancho en tablet y computadora;
   - lecciones completas de todas las bases en Aprender;
   - pantalla para exportar e importar el progreso con un código.
5. **Fase 3:** simulacro cronometrado del examen de admisión de la USAC y uso sin internet (PWA).
6. **Fase 4:** precálculo, trigonometría, álgebra lineal y cálculo.
