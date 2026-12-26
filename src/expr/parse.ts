import type { Nodo } from './ast'
import { textoDe } from './tokens'

/**
 * Lee un problema escrito como texto ("3/4 + 2·(-5)") o como el LaTeX que
 * produce MathLive ("\frac{3}{4}+2\cdot\left(-5\right)") y lo convierte en AST.
 *
 * Seguridad: lo que llega aquí puede venir de la URL, así que es texto no
 * confiable. El parser solo acepta una lista cerrada de símbolos y comandos;
 * cualquier otra cosa es un error. Nada de lo que entra se muestra como HTML.
 */

export const LARGO_MAXIMO = 300
const PROFUNDIDAD_MAXIMA = 40
const DIGITOS_MAXIMOS = 9

export type AvisoId = 'menos-potencia' | 'division-implicita' | 'fraccion-pegada' | 'exponente-barra' | 'potencia-doble'

/**
 * Una parte del problema que se puede leer de dos maneras. "Así entendí tu
 * problema" muestra la lectura elegida con · y paréntesis (aclarar.ts) y
 * ofrece la otra.
 */
export type Aviso = {
  id: AvisoId
  mensaje: string
  /** La pregunta del botón con la otra lectura. */
  pregunta: string
  /** El problema completo escrito con paréntesis para que se lea de la otra manera. */
  otra: string
  /** ids de los nodos que se aclaran entre paréntesis. */
  agrupar: string[]
  /** ids de los productos sin signo que se aclaran con ·. */
  punto: string[]
}

/** Un aviso mientras se lee: guarda dónde van los paréntesis de la otra lectura. */
type AvisoAbierto = Omit<Aviso, 'otra'> & { parentesis: { abre: number; cierra: number }[] }

export type ErrorLectura =
  | { tipo: 'vacio'; mensaje: string }
  | { tipo: 'largo'; mensaje: string }
  | { tipo: 'decimal'; mensaje: string }
  | { tipo: 'simbolo'; mensaje: string }
  | { tipo: 'sintaxis'; mensaje: string }
  /**
   * "1 1/2" o "1\frac{1}{2}": puede ser un número mixto o una multiplicación.
   * No adivinamos: la pantalla pregunta. Las alternativas son el problema
   * completo reescrito de cada forma.
   */
  | {
      tipo: 'mixto-ambiguo'
      mensaje: string
      entero: number
      num: number
      den: number
      comoMixto: string
      comoProducto: string
    }

export type Lectura = { ok: true; ast: Nodo; avisos: Aviso[] } | { ok: false; error: ErrorLectura }

// ── Tokens ───────────────────────────────────────────────────────────────

export type Tok =
  | { t: 'num'; v: number; i: number; f: number }
  | { t: 'var'; v: string; i: number; f: number }
  | { t: '+' | '-' | '/' | '÷' | '^' | '=' | '(' | ')' | '{' | '}'; i: number; f: number }
  | { t: '*'; forma: 'punto' | 'cruz'; i: number; f: number }
  | { t: 'frac' | 'mixto'; i: number; f: number }
  /** Solo en el modo de respuestas: un decimal como 0.25, con sus dígitos tal cual. */
  | { t: 'dec'; entero: string; decimales: string; i: number; f: number }

class Fallo extends Error {
  readonly error: ErrorLectura
  constructor(error: ErrorLectura) {
    super(error.mensaje)
    this.error = error
  }
}

const falla = (tipo: 'sintaxis' | 'simbolo' | 'decimal', mensaje: string): never => {
  throw new Fallo({ tipo, mensaje })
}

/** Comandos de LaTeX que entendemos. Todo lo demás se rechaza. */
const COMANDOS: Record<string, Tok['t'] | 'punto' | 'cruz' | 'espacio' | 'ignorar'> = {
  frac: 'frac',
  dfrac: 'frac',
  tfrac: 'frac',
  mixto: 'mixto',
  cdot: 'punto',
  times: 'cruz',
  div: '÷',
  left: 'ignorar',
  right: 'ignorar',
  ',': 'espacio',
  ';': 'espacio',
  ':': 'espacio',
  '!': 'espacio',
  ' ': 'espacio',
  quad: 'espacio',
}

/** Unifica los signos que escribe la gente: −, ×, ·, ÷, ², ³. */
export function normalizarProblema(texto: string): string {
  return texto
    .normalize('NFC')
    .replace(/[−–—‐]/g, '-')
    .replace(/[⋅∙•]/g, '·')
    .replace(/²/g, '^2')
    .replace(/³/g, '^3')
    .trim()
}

export type OpcionesTokens = {
  /**
   * Lee decimales como 0.25 en vez de rechazarlos. Solo lo usa el lector de
   * respuestas (respuesta.ts); al leer un problema siempre está apagado.
   */
  decimales?: boolean
}

export function tokenizar(s: string, opciones: OpcionesTokens = {}): Tok[] {
  const toks: Tok[] = []
  let i = 0
  const empuja = (t: Tok) => toks.push(t)
  while (i < s.length) {
    const c = s[i]
    if (c === ' ' || c === '\t' || c === '\n' || c === '~') {
      i++
      continue
    }
    if (/[0-9]/.test(c)) {
      let f = i
      while (f < s.length && /[0-9]/.test(s[f])) f++
      if ((s[f] === '.' || s[f] === ',') && /[0-9]/.test(s[f + 1] ?? '')) {
        if (opciones.decimales) {
          let g = f + 1
          while (g < s.length && /[0-9]/.test(s[g])) g++
          empuja({ t: 'dec', entero: s.slice(i, f), decimales: s.slice(f + 1, g), i, f: g })
          i = g
          continue
        }
        falla('decimal', 'Todavía no resuelvo problemas con decimales. Si puedes, escríbelo con fracciones: 0.5 es 1/2.')
      }
      const texto = s.slice(i, f)
      if (texto.length > DIGITOS_MAXIMOS) falla('sintaxis', `El número ${texto} es demasiado grande para este problema.`)
      empuja({ t: 'num', v: Number(texto), i, f })
      i = f
      continue
    }
    if (/[a-zA-Z]/.test(c)) {
      let f = i
      while (f < s.length && /[a-zA-Z]/.test(s[f])) f++
      if (f - i >= 3) falla('simbolo', `No entiendo «${s.slice(i, f)}». Usa números, letras sueltas como x y los signos de operación.`)
      for (let k = i; k < f; k++) empuja({ t: 'var', v: s[k], i: k, f: k + 1 })
      i = f
      continue
    }
    if (c === '\\') {
      let f = i + 1
      if (/[a-zA-Z]/.test(s[f] ?? '')) {
        while (f < s.length && /[a-zA-Z]/.test(s[f])) f++
      } else {
        f++
      }
      const nombre = s.slice(i + 1, f)
      const que = Object.hasOwn(COMANDOS, nombre) ? COMANDOS[nombre] : undefined
      if (que === undefined) {
        falla('simbolo', nombre === 'placeholder' ? 'Falta llenar un espacio del problema.' : `Todavía no entiendo el símbolo «\\${nombre}».`)
      } else if (que === 'punto' || que === 'cruz') {
        empuja({ t: '*', forma: que, i, f })
      } else if (que !== 'espacio' && que !== 'ignorar') {
        empuja({ t: que, i, f } as Tok)
      }
      i = f
      continue
    }
    const simple: Record<string, Tok['t']> = {
      '+': '+',
      '-': '-',
      '/': '/',
      '÷': '÷',
      ':': '÷',
      '^': '^',
      '=': '=',
      '(': '(',
      '[': '(',
      ')': ')',
      ']': ')',
      '{': '{',
      '}': '}',
    }
    if (c === '*' || c === '·') {
      empuja({ t: '*', forma: 'punto', i, f: i + 1 })
    } else if (c === '×') {
      empuja({ t: '*', forma: 'cruz', i, f: i + 1 })
    } else if (Object.hasOwn(simple, c)) {
      empuja({ t: simple[c], i, f: i + 1 } as Tok)
    } else if ((c === '.' || c === ',') && /[0-9]/.test(s[i + 1] ?? '')) {
      if (opciones.decimales) {
        let g = i + 1
        while (g < s.length && /[0-9]/.test(s[g])) g++
        empuja({ t: 'dec', entero: '', decimales: s.slice(i + 1, g), i, f: g })
        i = g
        continue
      }
      falla('decimal', 'Todavía no resuelvo problemas con decimales. Si puedes, escríbelo con fracciones: 0.5 es 1/2.')
    } else {
      falla('simbolo', `No reconozco el símbolo «${c}».`)
    }
    i++
  }
  return toks
}

/**
 * Dónde va un número. En un lugar normal, 3/4 entre dos números se agrupa como
 * una fracción: 6 ÷ 3/4 = 8. Después de una barra o en un exponente no se
 * agrupa: x/2/3 = (x/2)/3 y 2^4/2 = (2^4)/2.
 */
type Lugar = 'normal' | 'barra' | 'exponente'

// ── Parser ───────────────────────────────────────────────────────────────

class Lector {
  private pos = 0
  private cuenta = 0
  private profundidad = 0
  private readonly abiertos: AvisoAbierto[] = []
  /** Fracciones con / y divisiones con ÷: en qué token empieza lo de abajo. */
  private readonly divisores = new Map<string, number>()
  /** Dónde termina en el texto la base de cada potencia. */
  private readonly finBases = new Map<string, number>()
  /** La última potencia con un exponente sin paréntesis ni llaves: 2^4, x^-1. */
  private ultimaPotencia: { id: string; inicioExp: number; fin: number } | null = null
  private readonly toks: Tok[]
  private readonly fuente: string

  constructor(toks: Tok[], fuente: string) {
    this.toks = toks
    this.fuente = fuente
  }

  private id() {
    return `n${++this.cuenta}`
  }

  /** Los avisos, con el problema reescrito de la otra manera. */
  avisos(): Aviso[] {
    return this.abiertos.map(({ parentesis, ...aviso }) => {
      const cortes = parentesis.flatMap(({ abre, cierra }) => [
        { en: abre, signo: '(' },
        { en: cierra, signo: ')' },
      ])
      // De atrás hacia adelante, para no mover las posiciones que faltan.
      cortes.sort((a, b) => b.en - a.en)
      let otra = this.fuente
      for (const c of cortes) otra = otra.slice(0, c.en) + c.signo + otra.slice(c.en)
      return { ...aviso, otra }
    })
  }

  /** Agrega un aviso. Si ya hay uno igual, le suma este lugar: el botón cambia todos a la vez. */
  private avisa(id: AvisoId, textos: { mensaje: string; pregunta: string }, lugar: { abre: number; cierra: number; agrupar?: string; punto?: string }) {
    let a = this.abiertos.find((x) => x.id === id)
    if (!a) {
      a = { id, ...textos, agrupar: [], punto: [], parentesis: [] }
      this.abiertos.push(a)
    }
    a.parentesis.push({ abre: lugar.abre, cierra: lugar.cierra })
    if (lugar.agrupar) a.agrupar.push(lugar.agrupar)
    if (lugar.punto) a.punto.push(lugar.punto)
  }

  /** Donde termina, en el texto, lo último que se leyó. */
  private finLeido() {
    return this.toks[this.pos - 1].f
  }

  private mira(k = 0): Tok | undefined {
    return this.toks[this.pos + k]
  }
  private toma(): Tok {
    const t = this.toks[this.pos++]
    if (!t) falla('sintaxis', 'El problema está incompleto: falta algo al final.')
    return t
  }
  private espera(t: Tok['t'], mensaje: string) {
    const x = this.mira()
    if (!x || x.t !== t) falla('sintaxis', mensaje)
    this.pos++
  }
  private entra() {
    if (++this.profundidad > PROFUNDIDAD_MAXIMA) falla('sintaxis', 'El problema tiene demasiados paréntesis anidados.')
  }
  private sale() {
    this.profundidad--
  }

  problema(): Nodo {
    if (this.toks.length === 0) throw new Fallo({ tipo: 'vacio', mensaje: 'Escribe un problema.' })
    const izq = this.expresion()
    let r: Nodo = izq
    if (this.mira()?.t === '=') {
      this.pos++
      if (!this.mira()) falla('sintaxis', 'Después del signo = falta el otro lado.')
      const der = this.expresion()
      r = { tipo: 'igual', id: this.id(), izq, der }
      if (this.mira()?.t === '=') falla('sintaxis', 'Solo puede haber un signo = en el problema.')
    }
    const resto = this.mira()
    if (resto) {
      if (resto.t === ')' || resto.t === '}') falla('sintaxis', 'Hay un paréntesis que se cierra pero nunca se abrió.')
      falla('sintaxis', 'No entiendo cómo sigue el problema después de esta parte.')
    }
    return r
  }

  private expresion(): Nodo {
    this.entra()
    if (this.mira()?.t === '=') falla('sintaxis', 'Antes del signo = falta un lado.')
    let n = this.termino()
    for (let t = this.mira(); t && (t.t === '+' || t.t === '-'); t = this.mira()) {
      this.pos++
      if (!this.mira()) falla('sintaxis', `Después del ${t.t === '+' ? '+' : '−'} falta un número.`)
      const der = this.termino()
      n = t.t === '+' ? { tipo: 'suma', id: this.id(), izq: n, der } : { tipo: 'resta', id: this.id(), izq: n, der }
    }
    this.sale()
    return n
  }

  /** ¿El siguiente token empieza algo que se multiplica sin signo (2x, 3(4))? */
  private empiezaPrimario(t: Tok | undefined) {
    return !!t && (t.t === 'num' || t.t === 'var' || t.t === '(' || t.t === '{' || t.t === 'frac' || t.t === 'mixto')
  }

  private termino(): Nodo {
    let n = this.unario()
    for (;;) {
      const t = this.mira()
      if (!t) break
      if (t.t === '*' || t.t === '÷' || t.t === '/') {
        if (t.t === '/') this.revisaExponenteBarra()
        this.pos++
        if (!this.mira()) falla('sintaxis', 'Después del último signo falta un número.')
        const inicio = this.pos
        // Varias barras van de izquierda a derecha: x/2/3 = (x/2)/3. Por eso, después de una, 2/3 no se agrupa.
        const der = this.unario(t.t === '/' ? 'barra' : 'normal')
        if (t.t === '*') n = { tipo: 'producto', id: this.id(), izq: n, der, forma: t.forma }
        else if (t.t === '÷') n = { tipo: 'division', id: this.id(), izq: n, der }
        else n = { tipo: 'frac', id: this.id(), num: quitaPar(n), den: quitaPar(der) }
        if (t.t !== '*') this.divisores.set(n.id, inicio)
        continue
      }
      if (this.empiezaPrimario(t)) {
        n = this.pegados(n)
        continue
      }
      break
    }
    return n
  }

  /** Lo que se multiplica sin signo después de `n`: 2x, 3(4), 3/4x(x + 1). */
  private pegados(n: Nodo): Nodo {
    const dividido = ultimoFactor(n)
    const inicio = this.divisores.get(dividido.id)
    let primero: { id: string; der: Nodo } | null = null
    let cuantos = 0
    for (let t = this.mira(); t && this.empiezaPrimario(t); t = this.mira()) {
      this.revisaJuntos(n, t)
      const der = this.potencia()
      n = { tipo: 'producto', id: this.id(), izq: n, der, forma: 'implicita' }
      primero ??= { id: n.id, der }
      cuantos++
    }
    if (inicio !== undefined && primero) {
      const lugar = { abre: this.toks[inicio].i, cierra: this.finLeido(), punto: primero.id }
      if (dividido.tipo === 'division') this.avisa('division-implicita', textosDivision(dividido), { ...lugar, agrupar: dividido.id })
      else this.avisa('fraccion-pegada', textosFraccion(dividido, primero.der, cuantos), lugar)
    }
    return n
  }

  /** 2^4/2 se lee (2^4)/2. Avisa, porque también se podría querer 2^(4/2). */
  private revisaExponenteBarra() {
    const p = this.ultimaPotencia
    const abajo = this.mira(1)
    if (p?.fin !== this.pos || abajo?.t !== 'num' || this.mira(2)?.t === '^') return
    this.avisa(
      'exponente-barra',
      {
        mensaje: 'Sin paréntesis, el exponente es solo lo que está antes de la barra /. Primero va la potencia y después la división.',
        pregunta: '¿Toda la fracción va en el exponente? Toca aquí:',
      },
      { abre: this.toks[p.inicioExp].i, cierra: abajo.f, agrupar: p.id },
    )
  }

  /** Revisa dos cosas pegadas sin signo: "x2" y "1 1/2" no se aceptan tal cual. */
  private revisaJuntos(izq: Nodo, t: Tok) {
    const ultimo = this.toks[this.pos - 1]
    if (ultimo?.t === 'var' && t.t === 'num') falla('sintaxis', `Escribe el número antes de la letra: ${t.v}${ultimo.v}, no ${ultimo.v}${t.v}.`)
    if (ultimo?.t !== 'num') return
    if (t.t === 'num' || t.t === 'frac') {
      const frac = this.fraccionLiteral()
      if (frac && izq.tipo === 'num') {
        const entero = izq.valor
        const ini = ultimo.i
        const antes = this.fuente.slice(0, ini)
        const despues = this.fuente.slice(frac.fin)
        throw new Fallo({
          tipo: 'mixto-ambiguo',
          mensaje: `No sé si «${entero} ${frac.num}/${frac.den}» es un número mixto o una multiplicación.`,
          entero,
          num: frac.num,
          den: frac.den,
          comoMixto: `${antes}\\mixto{${entero}}{${frac.num}}{${frac.den}}${despues}`,
          comoProducto: `${antes}${entero}\\cdot\\frac{${frac.num}}{${frac.den}}${despues}`,
        })
      }
      if (t.t === 'num') falla('sintaxis', `Entre ${izq.tipo === 'num' ? izq.valor : 'un número'} y ${t.v} falta un signo de operación.`)
    }
  }

  /** Si lo que sigue es una fracción de dos enteros (1/2 o \frac{1}{2}), dice dónde termina. */
  private fraccionLiteral(): { num: number; den: number; fin: number } | null {
    const a = this.mira()
    if (a?.t === 'num') {
      const b = this.mira(1)
      const c = this.mira(2)
      if (b?.t === '/' && c?.t === 'num') return { num: a.v, den: c.v, fin: c.f }
      return null
    }
    if (a?.t === 'frac') {
      const t = this.toks.slice(this.pos + 1, this.pos + 7)
      if (t[0]?.t === '{' && t[1]?.t === 'num' && t[2]?.t === '}' && t[3]?.t === '{' && t[4]?.t === 'num' && t[5]?.t === '}') {
        return { num: (t[1] as { v: number }).v, den: (t[4] as { v: number }).v, fin: t[5].f }
      }
    }
    return null
  }

  private unario(lugar: Lugar = 'normal'): Nodo {
    const t = this.mira()
    if (t?.t === '-' || t?.t === '+') {
      this.pos++
      this.entra()
      if (!this.mira()) falla('sintaxis', 'Después del signo falta un número.')
      const arg = this.unario(lugar)
      this.sale()
      if (t.t === '+') return arg
      const finBase = this.finBases.get(arg.id)
      if (arg.tipo === 'pot' && arg.base.tipo === 'num' && finBase !== undefined) {
        this.avisa(
          'menos-potencia',
          {
            mensaje: `Ojo: el exponente solo afecta al ${arg.base.valor}, no al signo menos. Si quieres elevar el número negativo, escríbelo entre paréntesis: (−${arg.base.valor})${exponenteTexto(arg.exp)}.`,
            pregunta: '¿Querías elevar el número negativo? Toca aquí:',
          },
          { abre: t.i, cierra: finBase, agrupar: arg.id },
        )
      }
      return { tipo: 'neg', id: this.id(), arg }
    }
    return this.potencia(lugar)
  }

  private potencia(lugar: Lugar = 'normal'): Nodo {
    const inicio = this.pos
    const base = this.primario(lugar)
    if (this.mira()?.t !== '^') return base
    const finBase = this.finLeido()
    this.pos++
    if (!this.mira()) falla('sintaxis', 'Falta el exponente.')
    const inicioExp = this.pos
    const finPrimerExp = this.finPrimerExponente()
    this.entra()
    const exp = this.unario('exponente')
    this.sale()
    const n: Nodo = { tipo: 'pot', id: this.id(), base, exp }
    this.finBases.set(n.id, finBase)
    if (exp.tipo === 'pot') {
      // 2^3^2, no 2^{3^2}: con llaves ya se ve cuál es el exponente.
      if (lugar !== 'exponente' && finPrimerExp !== null) {
        this.avisa(
          'potencia-doble',
          {
            mensaje: 'Hay dos exponentes seguidos. Sin paréntesis, primero se calcula el de más arriba.',
            pregunta: '¿Primero va la potencia de abajo? Toca aquí:',
          },
          { abre: this.toks[inicio].i, cierra: finPrimerExp, agrupar: exp.id },
        )
      }
      if (this.ultimaPotencia?.fin === this.pos) this.ultimaPotencia = { ...this.ultimaPotencia, id: n.id }
    } else if (esSimple(exp) && this.toks[this.pos - 1].t !== '}') {
      this.ultimaPotencia = { id: n.id, inicioExp, fin: this.pos }
    }
    return n
  }

  /** En 2^3^2, dónde termina el 3. null si el exponente no es un número o una letra seguidos de otro ^. */
  private finPrimerExponente(): number | null {
    const t = this.mira()
    return (t?.t === 'num' || t?.t === 'var') && this.mira(1)?.t === '^' ? t.f : null
  }

  /** Un grupo entre llaves de LaTeX, o un solo dígito/letra (\frac12). */
  private argumento(): Nodo {
    const t = this.mira()
    if (t?.t === '{') return this.primario()
    if (t?.t === 'num') {
      // \frac12: cada argumento es un solo dígito
      this.pos++
      const texto = String(t.v)
      if (texto.length > 1) {
        this.toks.splice(this.pos, 0, { t: 'num', v: Number(texto.slice(1)), i: t.i + 1, f: t.f })
      }
      return { tipo: 'num', id: this.id(), valor: Number(texto[0]) }
    }
    if (t?.t === 'var') return this.primario()
    return falla('sintaxis', 'A la fracción le falta el número de arriba o el de abajo.')
  }

  private primario(lugar: Lugar = 'normal'): Nodo {
    const t = this.toma()
    switch (t.t) {
      case 'num': {
        const n: Nodo = { tipo: 'num', id: this.id(), valor: t.v }
        // 3/4 escrito entre dos números es una fracción: se agrupa antes que todo.
        const b = this.mira()
        const c = this.mira(1)
        if (lugar === 'normal' && b?.t === '/' && c?.t === 'num' && this.mira(2)?.t !== '^') {
          this.pos += 2
          const f: Nodo = { tipo: 'frac', id: this.id(), num: n, den: { tipo: 'num', id: this.id(), valor: c.v } }
          this.divisores.set(f.id, this.pos - 1)
          return f
        }
        return n
      }
      case 'var':
        return { tipo: 'var', id: this.id(), nombre: t.v }
      case '(': {
        this.entra()
        if (this.mira()?.t === ')') falla('sintaxis', 'Hay un paréntesis vacío.')
        const arg = this.expresion()
        this.espera(')', 'Falta cerrar un paréntesis.')
        this.sale()
        return { tipo: 'par', id: this.id(), arg }
      }
      case '{': {
        this.entra()
        if (this.mira()?.t === '}') falla('sintaxis', 'Falta llenar un espacio del problema.')
        const arg = this.expresion()
        this.espera('}', 'Falta cerrar una llave.')
        this.sale()
        return arg
      }
      case 'frac': {
        this.entra()
        const num = this.argumento()
        const den = this.argumento()
        this.sale()
        return { tipo: 'frac', id: this.id(), num, den }
      }
      case 'mixto': {
        const partes: number[] = []
        for (let k = 0; k < 3; k++) {
          this.espera('{', 'El número mixto está incompleto.')
          const x = this.toma()
          if (x.t !== 'num') falla('sintaxis', 'En un número mixto solo van números enteros.')
          this.espera('}', 'El número mixto está incompleto.')
          partes.push((x as { v: number }).v)
        }
        const [entero, num, den] = partes
        if (den < 2 || num < 1 || num >= den) falla('sintaxis', 'En un número mixto, la fracción tiene que ser menor que 1, como 1 ½ o 2 ¾.')
        return { tipo: 'mixto', id: this.id(), entero, num, den }
      }
      case ')':
      case '}':
        return falla('sintaxis', 'Hay un paréntesis que se cierra pero nunca se abrió.')
      case '=':
        return falla('sintaxis', 'Antes del signo = falta un lado.')
      default:
        return falla('sintaxis', 'Falta un número antes de este signo.')
    }
  }
}

const SUPERINDICES = '⁰¹²³⁴⁵⁶⁷⁸⁹'
/** "²" si el exponente es un número; si no, "^…". */
function exponenteTexto(e: Nodo): string {
  return e.tipo === 'num' ? [...String(e.valor)].map((d) => SUPERINDICES[Number(d)]).join('') : ' elevado a la potencia'
}

/** Un número o una letra, con su signo: 4, −1, x. */
function esSimple(n: Nodo): boolean {
  return n.tipo === 'num' || n.tipo === 'var' || (n.tipo === 'neg' && esSimple(n.arg))
}

/** Lo último que se multiplica: en −3/4 y en 2 · 3/4 es la fracción 3/4. */
function ultimoFactor(n: Nodo): Nodo {
  while (n.tipo === 'neg' || n.tipo === 'producto') n = n.tipo === 'neg' ? n.arg : n.der
  return n
}

/** Una división corta, como "3/4" o "6 ÷ 2", para nombrarla en el aviso. */
function divisionCorta(n: Nodo): string | null {
  if (n.tipo === 'frac') return esSimple(n.num) && esSimple(n.den) ? textoDe(n) : null
  if (n.tipo === 'division') return esSimple(n.izq) && esSimple(n.der) ? textoDe(n) : null
  return null
}

function textosDivision(n: Nodo) {
  return {
    mensaje: `Esta forma de escribir se presta a confusión. Aquí voy de izquierda a derecha: primero ${divisionCorta(n) ?? 'la división'}. Algunos libros y calculadoras lo leen distinto y les da otro resultado. Para que no haya duda, usa paréntesis.`,
    pregunta: '¿Querías dividir entre todo lo que sigue? Toca aquí:',
  }
}

function textosFraccion(frac: Nodo, der: Nodo, cuantos: number) {
  const corta = divisionCorta(frac)
  if (corta && der.tipo === 'var' && cuantos === 1) {
    return {
      mensaje: `Escribiste ${corta}${der.nombre} sin paréntesis. Lo leí como ${corta} por ${der.nombre}: la ${der.nombre} no está abajo en la fracción.`,
      pregunta: `¿La ${der.nombre} va abajo? Toca aquí:`,
    }
  }
  return {
    mensaje: `Después de ${corta ?? 'la fracción'} hay una multiplicación sin signo. Lo leí como ${corta ?? 'la fracción'} por lo que sigue: eso no está abajo en la fracción.`,
    pregunta: '¿Lo que sigue va abajo? Toca aquí:',
  }
}

function quitaPar(n: Nodo): Nodo {
  return n.tipo === 'par' ? n.arg : n
}

/**
 * Lee una lista de tokens ya hecha con el mismo parser. La usa el lector de
 * respuestas después de revisar que los tokens tienen la forma de un número.
 * Lanza un error si no se puede leer.
 */
export function leerTokens(toks: Tok[], fuente: string): Nodo {
  return new Lector(toks, fuente).problema()
}

/** Punto de entrada: nunca lanza; devuelve el AST o un error para mostrar como texto. */
export function leerProblema(entrada: string): Lectura {
  if (typeof entrada !== 'string') return { ok: false, error: { tipo: 'vacio', mensaje: 'Escribe un problema.' } }
  if (entrada.length > LARGO_MAXIMO * 3) {
    return { ok: false, error: { tipo: 'largo', mensaje: `El problema es demasiado largo. Escribe uno de menos de ${LARGO_MAXIMO} caracteres.` } }
  }
  const s = normalizarProblema(entrada)
  if (s === '') return { ok: false, error: { tipo: 'vacio', mensaje: 'Escribe un problema.' } }
  if (s.length > LARGO_MAXIMO) {
    return { ok: false, error: { tipo: 'largo', mensaje: `El problema es demasiado largo. Escribe uno de menos de ${LARGO_MAXIMO} caracteres.` } }
  }
  try {
    const lector = new Lector(tokenizar(s), s)
    const ast = lector.problema()
    return { ok: true, ast, avisos: lector.avisos() }
  } catch (e) {
    if (e instanceof Fallo) return { ok: false, error: e.error }
    return { ok: false, error: { tipo: 'sintaxis', mensaje: 'No pude leer el problema. Revisa que esté bien escrito.' } }
  }
}
