// A carta aberta em Three.js: frente holográfica, verso com atributos, partículas e movimentos.
// A câmera fica a uma distância em que 1 unidade da cena vale 1 pixel da tela.
import gsap from 'gsap'
import * as THREE from 'three'
import type { Detalhe } from '../api.ts'
import { arte, type Pokemon } from '../dados.ts'
import { ORDEM, TIPOS, type Tipo } from '../tipos.ts'
import { ALTURA, desenharFrente, desenharVerso, LARGURA } from './desenho.ts'
import { fragmento, vertice } from './shader.ts'

const ALTO = 88 / 63
const FOV = 24

const rgb = (hex: string) => new THREE.Vector3(...[1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255))

function contorno(r = 0.052) {
  const s = new THREE.Shape()
  const x = 0.5
  const y = ALTO / 2
  s.moveTo(-x + r, -y)
  s.lineTo(x - r, -y)
  s.quadraticCurveTo(x, -y, x, -y + r)
  s.lineTo(x, y - r)
  s.quadraticCurveTo(x, y, x - r, y)
  s.lineTo(-x + r, y)
  s.quadraticCurveTo(-x, y, -x, y - r)
  s.lineTo(-x, -y + r)
  s.quadraticCurveTo(-x, -y, -x + r, -y)
  return s
}

function telaDeTexto() {
  const tela = document.createElement('canvas')
  tela.width = LARGURA
  tela.height = ALTURA
  return tela.getContext('2d')!
}

// Para onde as partículas de cada tipo andam (x, y por segundo, em larguras de carta)
const VENTO: Record<Tipo, [number, number]> = {
  normal: [0.02, 0.03], fire: [0, 0.32], water: [0, 0.14], electric: [0.3, 0.02], grass: [0.1, -0.12], ice: [0.04, -0.14],
  fighting: [0, 0.2], poison: [0, 0.16], ground: [0.12, -0.1], flying: [0.4, 0], psychic: [0, 0.1], bug: [0.08, 0.08],
  rock: [0, -0.2], ghost: [0.03, 0.09], dragon: [0.1, 0.16], dark: [-0.05, 0.07], steel: [0.06, -0.04], fairy: [0, 0.08],
}

export interface Alvo {
  x: number
  y: number
  largura: number
}

export class Palco {
  private renderer: THREE.WebGLRenderer
  private cena = new THREE.Scene()
  private camera = new THREE.PerspectiveCamera(FOV, 1, 1, 20000)
  private carta = new THREE.Group()
  private corpo = new THREE.Group()
  private frente: THREE.ShaderMaterial
  private borda = new THREE.MeshBasicMaterial({ color: 0xc9ccd4 })
  private textoFrente = telaDeTexto()
  private textoVerso = telaDeTexto()
  private mapaFrente: THREE.CanvasTexture
  private mapaVerso: THREE.CanvasTexture
  private particulas: THREE.ShaderMaterial
  private nuvem: THREE.Points
  private sombra: THREE.Mesh
  private texturas = new Map<string, Promise<THREE.Texture>>()
  private pokemon!: Pokemon
  /** o que já chegou da PokéAPI, por número: pode chegar antes de a carta terminar de trocar */
  private detalhes = new Map<number, Detalhe>()
  private falhas = new Set<number>()
  /** o Pokémon que a carta vai mostrar quando a troca acabar */
  private escolhido!: Pokemon
  private troca: gsap.core.Timeline | null = null
  private alvo: Alvo = { x: 0, y: 0, largura: 300 }
  /** valores que o GSAP anima */
  private anim = { voo: 1, giro: 0, deslize: 0, escala: 1, radar: 0 }
  private origem: Alvo | null = null
  private inclina = new THREE.Vector2()
  private desejada = new THREE.Vector2()
  private arrasto: { x: number; giro: number; vel: number; andou: boolean } | null = null
  private giroLivre = 0
  private face = 0
  private tempo = 0
  private relogio = performance.now()
  private base: { beta: number; gamma: number } | null = null
  private tela: HTMLCanvasElement
  private calmo: boolean
  private aoClicarFora: () => void
  private aoVirar: (verso: boolean) => void
  private limpar: (() => void)[] = []
  private pedido = 0

  constructor(tela: HTMLCanvasElement, opcoes: { calmo: boolean; aoClicarFora: () => void; aoVirar: (verso: boolean) => void }) {
    this.tela = tela
    this.calmo = opcoes.calmo
    this.aoClicarFora = opcoes.aoClicarFora
    this.aoVirar = opcoes.aoVirar
    this.renderer = new THREE.WebGLRenderer({ canvas: tela, antialias: true, alpha: true })
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, 2))
    this.tempo = this.calmo ? 3 : 0

    this.mapaFrente = new THREE.CanvasTexture(this.textoFrente.canvas)
    this.mapaVerso = new THREE.CanvasTexture(this.textoVerso.canvas)
    this.mapaVerso.colorSpace = THREE.SRGBColorSpace
    this.mapaVerso.anisotropy = this.mapaFrente.anisotropy = 8

    this.frente = new THREE.ShaderMaterial({
      vertexShader: vertice,
      fragmentShader: fragmento,
      uniforms: {
        uTamanho: { value: new THREE.Vector2(1, ALTO) },
        uArte: { value: null },
        uTexto: { value: this.mapaFrente },
        uTempo: { value: 0 },
        uTipo: { value: 0 },
        uClaro: { value: new THREE.Vector3() },
        uEscuro: { value: new THREE.Vector3() },
        uSegundo: { value: new THREE.Vector3() },
        uRaro: { value: 0 },
        uGiro: { value: new THREE.Vector2() },
        uTemArte: { value: 0 },
        uClarao: { value: 0 },
      },
    })

    const forma = contorno()
    const face = new THREE.ShapeGeometry(forma, 8)
    const pos = face.attributes.position
    const uv = face.attributes.uv
    for (let i = 0; i < pos.count; i++) uv.setXY(i, pos.getX(i) + 0.5, pos.getY(i) / ALTO + 0.5)

    const frente = new THREE.Mesh(face, this.frente)
    frente.position.z = 0.0102
    const verso = new THREE.Mesh(face, new THREE.MeshBasicMaterial({ map: this.mapaVerso }))
    verso.position.z = -0.0102
    verso.rotation.y = Math.PI
    const lado = new THREE.ExtrudeGeometry(forma, { depth: 0.02, bevelEnabled: false, curveSegments: 8 })
    lado.translate(0, 0, -0.01)
    const espessura = new THREE.Mesh(lado, [new THREE.MeshBasicMaterial({ visible: false }), this.borda])
    this.corpo.add(frente, verso, espessura)

    const mancha = telaDeTexto()
    mancha.filter = 'blur(46px)'
    mancha.fillStyle = 'rgba(0,0,0,.42)'
    mancha.beginPath()
    mancha.roundRect(110, 150, LARGURA - 220, ALTURA - 300, 40)
    mancha.fill()
    this.sombra = new THREE.Mesh(
      new THREE.PlaneGeometry(1.45, ALTO * 1.45),
      new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(mancha.canvas), transparent: true, depthWrite: false }),
    )
    this.sombra.position.set(0, -0.07, -0.25)
    this.carta.add(this.sombra, this.corpo)

    // partículas do tipo, em volta da carta
    const n = this.calmo ? 0 : 110
    const semente = new Float32Array(n * 3)
    for (let i = 0; i < n * 3; i++) semente[i] = Math.random()
    const geo = new THREE.BufferGeometry()
    geo.setAttribute('position', new THREE.BufferAttribute(semente, 3))
    this.particulas = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { uTempo: { value: 0 }, uVento: { value: new THREE.Vector2() }, uCor: { value: new THREE.Vector3() }, uEscala: { value: 300 }, uForca: { value: 0 }, uDpr: { value: this.renderer.getPixelRatio() } },
      vertexShader: /* glsl */ `
        uniform float uTempo, uEscala, uDpr;
        uniform vec2 uVento;
        varying float vA;
        void main() {
          vec2 q = position.xy + uVento * uTempo * (0.5 + position.z) / vec2(2.8, 2.4);
          q = fract(q) - 0.5;
          vec3 p = vec3(q.x * 2.8, q.y * 2.4, (position.z - 0.5) * 0.9) * uEscala;
          p.x += sin(uTempo * 1.3 + position.z * 40.0) * 0.03 * uEscala;
          vA = smoothstep(0.5, 0.3, max(abs(q.x), abs(q.y))) * (0.35 + 0.65 * position.z);
          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          gl_PointSize = (0.008 + 0.022 * position.z * position.z) * uEscala * uDpr;
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform vec3 uCor;
        uniform float uForca;
        varying float vA;
        void main() {
          float d = length(gl_PointCoord - 0.5);
          gl_FragColor = vec4(uCor, smoothstep(0.5, 0.15, d) * vA * uForca);
        }
      `,
    })
    this.nuvem = new THREE.Points(geo, this.particulas)
    this.nuvem.frustumCulled = false
    this.cena.add(this.carta, this.nuvem)

    this.ligar()
    this.renderer.setAnimationLoop(() => this.quadro())
  }

  private textura(url: string) {
    let t = this.texturas.get(url)
    if (!t) {
      t = new THREE.TextureLoader().loadAsync(url)
      t.catch(() => this.texturas.delete(url))
      this.texturas.set(url, t)
    }
    return t
  }

  private async vestir(p: Pokemon, shiny: boolean) {
    const pedido = ++this.pedido
    this.pokemon = p
    const u = this.frente.uniforms
    const a = TIPOS[p.tipos[0]]
    u.uTipo.value = ORDEM.indexOf(p.tipos[0])
    u.uClaro.value.copy(rgb(a.claro))
    u.uEscuro.value.copy(rgb(a.escuro))
    u.uSegundo.value.copy(rgb(TIPOS[p.tipos[1] ?? p.tipos[0]].claro))
    u.uRaro.value = p.raridade
    u.uTemArte.value = 0
    this.borda.color.set(p.raridade ? 0xd9b04a : 0xc9ccd4)
    this.particulas.uniforms.uCor.value.copy(rgb(p.raridade ? '#e0a92e' : a.escuro))
    this.particulas.uniforms.uVento.value.set(...VENTO[p.tipos[0]])
    const escrever = () => {
      if (pedido !== this.pedido) return
      desenharFrente(this.textoFrente, p, shiny)
      this.mapaFrente.needsUpdate = true
      this.desenharVerso()
    }
    this.anim.radar = this.face % 2 ? 0 : 1
    escrever()
    if (this.face % 2) this.animarRadar()
    void Promise.all([document.fonts.load("800 60px 'Bricolage Grotesque Variable'"), document.fonts.load("600 24px 'Bricolage Grotesque Variable'")]).then(escrever)
    try {
      const t = await this.textura(arte(p.id, shiny))
      if (pedido !== this.pedido) return
      u.uArte.value = t
      gsap.to(u.uTemArte, { value: 1, duration: 0.35, overwrite: true })
    } catch {
      // sem a imagem, a carta continua com o fundo do tipo e o nome
    }
  }

  private desenharVerso() {
    const id = this.pokemon.id
    const d = this.detalhes.get(id) ?? null
    const falhou = !d && this.falhas.has(id)
    desenharVerso(this.textoVerso, this.pokemon, d, this.anim.radar, falhou)
    this.mapaVerso.needsUpdate = true
    this.tela.dataset.verso = `${id}:${d ? 'pronto' : falhou ? 'falhou' : 'buscando'}`
  }

  private animarRadar() {
    if (!this.detalhes.has(this.pokemon.id)) return
    gsap.fromTo(this.anim, { radar: 0 }, { radar: 1, duration: this.calmo ? 0 : 1.1, delay: this.calmo ? 0 : 0.25, overwrite: 'auto', onUpdate: () => this.desenharVerso() })
  }

  /** Onde a carta deve ficar na tela (centro e largura, em pixels). */
  mirar(alvo: Alvo) {
    this.alvo = alvo
  }

  abrir(p: Pokemon, origem: Alvo | null) {
    this.escolhido = p
    this.face = 0
    this.giroLivre = 0
    this.corpo.userData.face = 0
    this.aoVirar(false)
    void this.vestir(p, false)
    this.origem = origem ?? { x: this.alvo.x, y: innerHeight + this.alvo.largura, largura: this.alvo.largura * 0.6 }
    gsap.killTweensOf(this.anim)
    Object.assign(this.anim, { voo: 0, giro: this.calmo ? 0 : -Math.PI * 2, deslize: 0, escala: 1, radar: 0 })
    gsap.to(this.anim, { voo: 1, duration: this.calmo ? 0 : 0.95, ease: 'power3.out' })
    gsap.to(this.anim, { giro: 0, duration: this.calmo ? 0 : 1.15, ease: 'power3.out' })
  }

  /** Volta a carta para o lugar dela na grade. */
  fechar(origem: Alvo | null) {
    this.origem = origem ?? { x: this.alvo.x, y: innerHeight + this.alvo.largura, largura: this.alvo.largura * 0.6 }
    this.interromper()
    gsap.killTweensOf(this.anim)
    return new Promise<void>((pronto) => {
      this.face = 0
      this.giroLivre = 0
      gsap.to(this.anim, { voo: 0, giro: this.calmo ? 0 : -Math.PI * 2, duration: this.calmo ? 0 : 0.55, ease: 'power2.inOut', onComplete: () => pronto() })
    })
  }

  /** Cancela uma troca no meio do caminho, para ela não vestir a carta antiga por cima da nova. */
  private interromper() {
    this.troca?.kill()
    this.troca = null
    this.frente.uniforms.uClarao.value = 0
    this.anim.escala = 1
  }

  /** Passa para o vizinho (lado -1 ou 1) ou evolui (lado 0). */
  trocar(p: Pokemon, lado: -1 | 0 | 1) {
    if (p.id === this.escolhido.id) return
    this.escolhido = p
    if (this.calmo) return void this.vestir(p, false)
    this.interromper()
    gsap.killTweensOf(this.anim, 'deslize,escala,giro')
    const clarao = this.frente.uniforms.uClarao
    if (lado === 0) {
      this.face = 0
      this.giroLivre = 0
      this.aoVirar(false)
      this.troca = gsap
        .timeline()
        .to(clarao, { value: 1, duration: 0.45, ease: 'power2.in' })
        .to(this.anim, { escala: 1.12, duration: 0.45, ease: 'power2.in' }, 0)
        .fromTo(this.anim, { giro: 0 }, { giro: Math.PI * 4, duration: 1.1, ease: 'power2.inOut' }, 0.1)
        .add(() => void this.vestir(p, false), 0.62)
        .to(clarao, { value: 0, duration: 0.6, ease: 'power2.out' }, 0.75)
        .to(this.anim, { escala: 1, duration: 0.6, ease: 'back.out(2)' }, 0.75)
    } else {
      this.troca = gsap
        .timeline()
        .to(this.anim, { deslize: -lado, giro: -lado * 0.9, duration: 0.2, ease: 'power2.in' })
        .add(() => void this.vestir(p, false))
        .set(this.anim, { deslize: lado, giro: lado * 0.9 })
        .to(this.anim, { deslize: 0, giro: 0, duration: 0.45, ease: 'power3.out' })
    }
  }

  detalhar(id: number, d: Detalhe) {
    this.detalhes.set(id, d)
    this.falhas.delete(id)
    if (id !== this.pokemon.id) return // ainda trocando: vestir() usa quando chegar a vez
    this.anim.radar = this.face % 2 ? 0 : 1
    this.desenharVerso()
    if (this.face % 2) this.animarRadar()
  }

  /** A PokéAPI não respondeu: o verso avisa em vez de ficar "buscando". */
  falhar(id: number) {
    this.falhas.add(id)
    if (id === this.pokemon.id) this.desenharVerso()
  }

  virar() {
    this.face += 1
    this.giroLivre = 0
    const verso = Boolean(this.face % 2)
    this.aoVirar(verso)
    if (verso) this.animarRadar()
  }

  alternarShiny(ligado: boolean) {
    const clarao = this.frente.uniforms.uClarao
    const p = this.escolhido
    this.face += this.face % 2 // volta para a frente
    this.aoVirar(false)
    if (this.calmo) return void this.vestir(p, ligado)
    this.interromper()
    gsap.killTweensOf(this.anim, 'deslize,escala,giro')
    this.anim.deslize = this.anim.giro = 0
    this.troca = gsap
      .timeline()
      .to(clarao, { value: 1, duration: 0.3, ease: 'power2.in' })
      .add(() => void this.vestir(p, ligado))
      .to(clarao, { value: 0, duration: 0.7, ease: 'power2.out' }, 0.45)
      .fromTo(this.anim, { escala: 1.1 }, { escala: 1, duration: 0.7, ease: 'back.out(3)' }, 0.3)
  }

  redimensionar() {
    const l = this.tela.clientWidth
    const a = this.tela.clientHeight
    this.renderer.setSize(l, a, false)
    this.camera.aspect = l / a
    this.camera.position.z = a / 2 / Math.tan((FOV * Math.PI) / 360)
    this.camera.updateProjectionMatrix()
  }

  private sobreACarta(x: number, y: number) {
    return Math.abs(x - this.alvo.x) < this.alvo.largura / 2 && Math.abs(y - this.alvo.y) < (this.alvo.largura * ALTO) / 2
  }

  private ligar() {
    const ouvir = <K extends keyof WindowEventMap>(alvo: Window | HTMLElement, tipo: K, f: (e: WindowEventMap[K]) => void) => {
      alvo.addEventListener(tipo, f as EventListener)
      this.limpar.push(() => alvo.removeEventListener(tipo, f as EventListener))
    }
    ouvir(window, 'pointermove', (e) => {
      if (this.arrasto) {
        const passo = ((e.clientX - this.arrasto.x) / this.alvo.largura) * Math.PI
        this.arrasto.vel = passo - this.giroLivre
        this.giroLivre = passo
        if (Math.abs(passo) > 0.08) this.arrasto.andou = true
      }
      if (e.pointerType === 'mouse' && !this.calmo)
        this.desejada.set(
          THREE.MathUtils.clamp((e.clientX - this.alvo.x) / (this.alvo.largura * 1.2), -1, 1),
          THREE.MathUtils.clamp((e.clientY - this.alvo.y) / (this.alvo.largura * 1.4), -1, 1),
        )
    })
    ouvir(this.tela, 'pointerdown', (e) => {
      if (!this.sobreACarta(e.clientX, e.clientY)) return this.aoClicarFora()
      this.tela.setPointerCapture(e.pointerId)
      this.arrasto = { x: e.clientX, giro: this.giroLivre, vel: 0, andou: false }
    })
    const soltar = () => {
      const a = this.arrasto
      if (!a) return
      this.arrasto = null
      // um toque sem arrastar vira a carta; um arrasto encaixa na face mais próxima
      if (!a.andou) return this.virar()
      const meias = Math.round((this.giroLivre + a.vel * 6) / Math.PI)
      // a face muda sem a carta pular: o que sai do arrasto entra no ângulo da face
      this.corpo.userData.face = (this.corpo.userData.face ?? this.face * Math.PI) + meias * Math.PI
      this.face += meias
      this.giroLivre -= meias * Math.PI
      gsap.to(this, { giroLivre: 0, duration: 0.6, ease: 'power3.out' })
      const verso = Boolean(((this.face % 2) + 2) % 2)
      this.aoVirar(verso)
      if (verso) this.animarRadar()
    }
    ouvir(window, 'pointerup', soltar)
    ouvir(window, 'pointercancel', soltar)
    // inclinar o celular mexe a carta (no iPhone, só depois de permitir no botão)
    ouvir(window, 'deviceorientation', (e) => {
      if (this.calmo || e.beta === null || e.gamma === null) return
      this.base ??= { beta: e.beta, gamma: e.gamma }
      this.desejada.set(THREE.MathUtils.clamp((e.gamma - this.base.gamma) / 28, -1, 1), THREE.MathUtils.clamp((e.beta - this.base.beta) / 28, -1, 1))
    })
    ouvir(window, 'resize', () => this.redimensionar())
    this.redimensionar()
  }

  private quadro() {
    const agora = performance.now()
    const dt = Math.min((agora - this.relogio) / 1000, 0.05)
    this.relogio = agora
    if (!this.pokemon) return
    if (!this.calmo) this.tempo += dt
    this.inclina.lerp(this.desejada, 1 - Math.exp(-dt * 7))

    const { voo, giro, deslize, escala } = this.anim
    const de = this.origem ?? this.alvo
    const x = THREE.MathUtils.lerp(de.x, this.alvo.x, voo) + deslize * innerWidth * 0.6
    const y = THREE.MathUtils.lerp(de.y, this.alvo.y, voo)
    const largura = THREE.MathUtils.lerp(de.largura, this.alvo.largura, voo) * escala
    this.carta.position.set(x - this.tela.clientWidth / 2, this.tela.clientHeight / 2 - y, 0)
    this.carta.scale.setScalar(largura)

    // um balanço leve quando ninguém está mexendo, para a folha brilhar sozinha
    const balanco = this.calmo ? 0 : Math.sin(this.tempo * 0.8) * 0.08
    const ry = this.face * Math.PI + giro + this.giroLivre + this.inclina.x * 0.42 + balanco
    const rx = this.inclina.y * 0.3
    const suave = this.corpo.userData.face ?? this.face * Math.PI
    const alvoFace = this.face * Math.PI
    const face = this.calmo ? alvoFace : suave + (alvoFace - suave) * (1 - Math.exp(-dt * 8))
    this.corpo.userData.face = face
    this.corpo.rotation.set(rx, ry - alvoFace + face, 0)

    const u = this.frente.uniforms
    u.uTempo.value = this.tempo
    u.uGiro.value.set(Math.sin(this.corpo.rotation.y), Math.sin(rx))
    this.sombra.visible = voo > 0.9

    const p = this.particulas.uniforms
    p.uTempo.value = this.tempo
    p.uEscala.value = this.alvo.largura
    p.uForca.value = THREE.MathUtils.clamp((voo - 0.6) * 2.5, 0, 0.75)
    this.nuvem.position.set(this.alvo.x - this.tela.clientWidth / 2, this.tela.clientHeight / 2 - this.alvo.y, 0)

    this.renderer.render(this.cena, this.camera)
  }

  destruir() {
    this.renderer.setAnimationLoop(null)
    this.troca?.kill()
    gsap.killTweensOf(this.anim)
    gsap.killTweensOf(this)
    this.limpar.forEach((f) => f())
    this.texturas.forEach((t) => void t.then((x) => x.dispose(), () => {}))
    this.renderer.dispose()
  }
}
