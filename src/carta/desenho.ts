// Textos da carta desenhados em canvas: a frente (nome e tipos) e o verso (atributos).
import type { Detalhe } from '../api.ts'
import { numero, type Pokemon } from '../dados.ts'
import { GERACOES, TIPOS } from '../tipos.ts'

export const LARGURA = 630
export const ALTURA = 880
const FONTE = "'Bricolage Grotesque Variable', system-ui, sans-serif"

function pilula(c: CanvasRenderingContext2D, x: number, y: number, texto: string, fundo: string) {
  c.font = `700 30px ${FONTE}`
  const l = c.measureText(texto).width + 44
  c.fillStyle = fundo
  c.beginPath()
  c.roundRect(x, y, l, 50, 25)
  c.fill()
  c.strokeStyle = 'rgba(255,255,255,.75)'
  c.lineWidth = 2
  c.stroke()
  c.fillStyle = '#fff'
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  c.fillText(texto, x + l / 2, y + 27)
  return l
}

/** Diminui a fonte até o nome caber. */
function ajustar(c: CanvasRenderingContext2D, texto: string, tamanho: number, maximo: number) {
  do c.font = `800 ${tamanho}px ${FONTE}`
  while (c.measureText(texto).width > maximo && (tamanho -= 2) > 24)
}

export function desenharFrente(c: CanvasRenderingContext2D, p: Pokemon, shiny: boolean) {
  c.clearRect(0, 0, LARGURA, ALTURA)
  const sombra = (y0: number, y1: number) => {
    const g = c.createLinearGradient(0, y0, 0, y1)
    g.addColorStop(0, 'rgba(0,0,0,.5)')
    g.addColorStop(1, 'rgba(0,0,0,0)')
    c.fillStyle = g
    c.fillRect(0, Math.min(y0, y1), LARGURA, Math.abs(y1 - y0))
  }
  sombra(0, 190)
  sombra(ALTURA, ALTURA - 200)

  c.shadowColor = 'rgba(0,0,0,.45)'
  c.shadowBlur = 8
  c.fillStyle = '#fff'
  c.textBaseline = 'alphabetic'
  c.textAlign = 'left'
  ajustar(c, p.nome, 66, 430)
  c.fillText(p.nome, 52, 108)
  c.textAlign = 'right'
  c.font = `600 28px ${FONTE}`
  c.fillText(numero(p.id), LARGURA - 50, 104)
  const selo = [p.raridade === 2 ? 'Mítico' : p.raridade === 1 ? 'Lendário' : '', shiny ? '✦ Shiny' : ''].filter(Boolean).join('  ')
  c.textAlign = 'left'
  if (selo) c.fillText(selo, 52, 150)
  c.textAlign = 'right'
  c.font = `600 24px ${FONTE}`
  c.fillText(`Geração ${GERACOES[p.geracao - 1] ?? p.geracao}`, LARGURA - 50, ALTURA - 56)
  c.shadowBlur = 0

  let x = 48
  for (const t of p.tipos) x += pilula(c, x, ALTURA - 90, TIPOS[t].nome, TIPOS[t].escuro) + 12
}

const ROTULOS = ['PS', 'Ataque', 'Defesa', 'At. esp.', 'Def. esp.', 'Velocidade']
// ordem em volta do hexágono: PS no alto, ataque e defesa à direita, velocidade, especiais à esquerda
const VOLTA = [0, 1, 2, 5, 4, 3]

export function desenharVerso(c: CanvasRenderingContext2D, p: Pokemon, d: Detalhe | null, k: number, falhou = false) {
  const cor = TIPOS[p.tipos[0]]
  const fundo = c.createLinearGradient(0, 0, LARGURA, ALTURA)
  fundo.addColorStop(0, cor.claro)
  fundo.addColorStop(1, cor.escuro)
  c.fillStyle = fundo
  c.fillRect(0, 0, LARGURA, ALTURA)
  c.fillStyle = 'rgba(255,255,255,.93)'
  c.beginPath()
  c.roundRect(26, 26, LARGURA - 52, ALTURA - 52, 26)
  c.fill()

  c.fillStyle = '#17181c'
  c.textAlign = 'center'
  c.textBaseline = 'alphabetic'
  ajustar(c, p.nome, 52, 520)
  c.fillText(p.nome, LARGURA / 2, 100)

  if (!d) {
    c.font = `500 30px ${FONTE}`
    c.fillStyle = '#5c616a'
    c.fillText(falhou ? 'A PokéAPI não respondeu.' : 'Buscando na PokéAPI…', LARGURA / 2, ALTURA / 2)
    return
  }

  const cx = LARGURA / 2
  const cy = 368
  const raio = 168
  const ponto = (i: number, r: number) => {
    const a = -Math.PI / 2 + (i * Math.PI) / 3
    return [cx + Math.cos(a) * r, cy + Math.sin(a) * r] as const
  }
  const hexagono = (r: (i: number) => number) => {
    c.beginPath()
    for (let i = 0; i < 6; i++) c.lineTo(...ponto(i, r(i)))
    c.closePath()
  }
  c.strokeStyle = '#d5d6da'
  c.lineWidth = 2
  for (const f of [0.25, 0.5, 0.75, 1]) {
    hexagono(() => raio * f)
    c.stroke()
  }
  const avanco = 1 - (1 - k) ** 3
  hexagono((i) => raio * Math.max(0.04, Math.min(1, d.status[VOLTA[i]] / 180)) * avanco)
  c.fillStyle = cor.claro + 'b3'
  c.fill()
  c.strokeStyle = cor.escuro
  c.lineWidth = 5
  c.lineJoin = 'round'
  c.stroke()

  for (let i = 0; i < 6; i++) {
    const [x, y] = ponto(i, raio + 52)
    c.textAlign = 'center'
    c.fillStyle = '#5c616a'
    c.font = `600 22px ${FONTE}`
    c.fillText(ROTULOS[VOLTA[i]], x, y - 6)
    c.fillStyle = '#17181c'
    c.font = `800 30px ${FONTE}`
    c.fillText(String(Math.round(d.status[VOLTA[i]] * avanco)), x, y + 24)
  }

  const bloco = (x: number, y: number, rotulo: string, valor: string, maximo = 250) => {
    c.textAlign = 'center'
    c.fillStyle = '#5c616a'
    c.font = `600 22px ${FONTE}`
    c.fillText(rotulo, x, y)
    c.fillStyle = '#17181c'
    ajustar(c, valor, 36, maximo)
    c.fillText(valor, x, y + 40)
  }
  const br = (n: number) => n.toLocaleString('pt-BR')
  bloco(130, 680, 'Altura', `${br(d.altura)} m`, 150)
  bloco(cx, 680, 'Total', br(d.status.reduce((a, b) => a + b, 0)), 150)
  bloco(LARGURA - 130, 680, 'Peso', `${br(d.peso)} kg`, 150)
  bloco(cx, 772, 'Habilidades', d.habilidades.join(' · '), 520)
}
