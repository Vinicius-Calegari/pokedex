// A carta aberta: o palco 3D no fundo e os controles por cima.
import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { detalhar, type Detalhe } from '../api.ts'
import type { Alvo, Palco } from '../carta/palco.ts'
import { arte, numero, type Pokemon } from '../dados.ts'
import { TIPOS } from '../tipos.ts'
import { Evolucao } from './Evolucao.tsx'

interface Props {
  pokemon: Pokemon
  lado: -1 | 0 | 1
  origem: Alvo | null
  fechando: boolean
  anterior: number | null
  proximo: number | null
  nome: (id: number) => string
  destino: () => Alvo | null
  onFechar: () => void
  onFechado: () => void
  onIr: (id: number, lado: -1 | 0 | 1) => void
}

type PedeSensor = { requestPermission?: () => Promise<string> }

export function Aberta({ pokemon, lado, origem, fechando, anterior, proximo, nome, destino, onFechar, onFechado, onIr }: Props) {
  const tela = useRef<HTMLCanvasElement>(null)
  const vaga = useRef<HTMLDivElement>(null)
  const fechar = useRef<HTMLButtonElement>(null)
  const palco = useRef<Palco | null>(null)
  const atual = useRef(pokemon)
  const detalheAtual = useRef<Detalhe | null>(null)
  const falhouEm = useRef(0)
  const [pronto, setPronto] = useState(false)
  const [semPalco, setSemPalco] = useState(false)
  const [detalhe, setDetalhe] = useState<{ id: number; d: Detalhe } | null>(null)
  const [erroEm, setErroEm] = useState('')
  const [tentativa, setTentativa] = useState(0)
  const [shiny, setShiny] = useState(false)
  const [verso, setVerso] = useState(false)
  const [sensor, setSensor] = useState(
    () => typeof DeviceOrientationEvent !== 'undefined' && 'requestPermission' in DeviceOrientationEvent && matchMedia('(pointer: coarse)').matches,
  )
  const acoes = useRef({ onFechar, onIr, anterior, proximo })
  useEffect(() => {
    acoes.current = { onFechar, onIr, anterior, proximo }
  })
  // o shiny vale só para a carta em que foi ligado
  const [visto, setVisto] = useState(pokemon.id)
  if (visto !== pokemon.id) {
    setVisto(pokemon.id)
    setShiny(false)
  }
  const chave = `${pokemon.id}-${tentativa}`
  const d = detalhe?.id === pokemon.id ? detalhe.d : null

  const medir = (el: HTMLElement) => {
    const r = el.getBoundingClientRect()
    return { x: r.left + r.width / 2, y: r.top + r.height / 2, largura: Math.min(r.width, (r.height * 63) / 88) }
  }

  useEffect(() => {
    let cancelado = false
    let novo: Palco | null = null
    const lugar = vaga.current!
    const olho = new ResizeObserver(() => !cancelado && novo?.mirar(medir(lugar)))
    olho.observe(lugar)
    import('../carta/palco.ts')
      .then(({ Palco }) => {
        if (cancelado) return
        novo = new Palco(tela.current!, {
          calmo: matchMedia('(prefers-reduced-motion: reduce)').matches,
          aoClicarFora: () => acoes.current.onFechar(),
          aoVirar: setVerso,
        })
        palco.current = novo
        novo.mirar(medir(lugar))
        novo.abrir(atual.current, origem)
        if (detalheAtual.current) novo.detalhar(atual.current.id, detalheAtual.current)
        else if (falhouEm.current === atual.current.id) novo.falhar(atual.current.id) // falhou antes de o 3D carregar
        setPronto(true)
      })
      .catch(() => !cancelado && setSemPalco(true)) // aparelho sem WebGL
    fechar.current?.focus({ preventScroll: true })
    return () => {
      cancelado = true
      olho.disconnect()
      novo?.destruir()
      palco.current = null
    }
    // o palco nasce uma vez por abertura
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    if (atual.current.id === pokemon.id) return
    atual.current = pokemon
    detalheAtual.current = null
    palco.current?.trocar(pokemon, lado)
  }, [pokemon, lado])

  useEffect(() => {
    let vale = true
    detalhar(pokemon.id, pokemon.cadeia)
      .then((novo) => {
        if (!vale) return
        detalheAtual.current = novo
        setDetalhe({ id: pokemon.id, d: novo })
        palco.current?.detalhar(pokemon.id, novo)
      })
      .catch(() => {
        if (!vale) return
        setErroEm(`${pokemon.id}-${tentativa}`)
        falhouEm.current = pokemon.id
        palco.current?.falhar(pokemon.id)
      })
    return () => {
      vale = false
    }
  }, [pokemon, tentativa])

  useEffect(() => {
    if (!fechando) return
    let vale = true
    void (palco.current?.fechar(destino()) ?? Promise.resolve()).then(() => vale && onFechado())
    return () => {
      vale = false
    }
  }, [fechando, destino, onFechado])

  useEffect(() => {
    const tecla = (e: KeyboardEvent) => {
      const a = acoes.current
      if (e.key === 'Escape') a.onFechar()
      if (e.key === 'ArrowLeft' && a.anterior) a.onIr(a.anterior, -1)
      if (e.key === 'ArrowRight' && a.proximo) a.onIr(a.proximo, 1)
    }
    addEventListener('keydown', tecla)
    return () => removeEventListener('keydown', tecla)
  }, [])

  const tocar = () => {
    if (!d?.grito) return
    const som = new Audio(d.grito)
    som.volume = 0.35
    som.play().catch(() => {})
  }

  const cor = TIPOS[pokemon.tipos[0]]
  return (
    <div
      className={`aberta${fechando ? ' saindo' : ''}`}
      role="dialog"
      aria-modal="true"
      aria-label={`${pokemon.nome}, ${numero(pokemon.id)}`}
      style={{ '--claro': cor.claro, '--escuro': cor.escuro } as CSSProperties}
    >
      <div className="veu" />
      <canvas ref={tela} className="palco" aria-hidden="true" data-pronto={pronto || undefined} />

      <header>
        {sensor && (
          <button
            type="button"
            className="pilula"
            onClick={() => void (DeviceOrientationEvent as unknown as PedeSensor).requestPermission?.().finally(() => setSensor(false))}
          >
            Inclinar com o celular
          </button>
        )}
        <button ref={fechar} type="button" className="redondo" onClick={onFechar} aria-label="Fechar a carta">
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="m6 6 12 12M18 6 6 18" />
          </svg>
        </button>
      </header>

      <div className="meio">
        <button type="button" className="redondo" onClick={() => anterior && onIr(anterior, -1)} disabled={!anterior} aria-label="Carta anterior">
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="m15 5-7 7 7 7" />
          </svg>
        </button>
        <div ref={vaga} className="vaga">
          {semPalco && <img src={arte(pokemon.id, shiny)} alt={pokemon.nome} />}
        </div>
        <button type="button" className="redondo" onClick={() => proximo && onIr(proximo, 1)} disabled={!proximo} aria-label="Próxima carta">
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="m9 5 7 7-7 7" />
          </svg>
        </button>
      </div>

      <footer>
        <div className="acoes">
          <button type="button" className="pilula" onClick={() => palco.current?.virar()} disabled={semPalco} aria-pressed={verso}>
            Virar
          </button>
          <button
            type="button"
            className="pilula"
            aria-pressed={shiny}
            onClick={() => {
              setShiny(!shiny)
              palco.current?.alternarShiny(!shiny)
            }}
          >
            Shiny
          </button>
          <button type="button" className="pilula" onClick={tocar} disabled={!d?.grito}>
            Ouvir
          </button>
        </div>
        <div className="linha-evolucao">
          {d ? (
            <Evolucao raiz={d.evolucao} atual={pokemon.id} nome={nome} onIr={(id) => onIr(id, 0)} />
          ) : erroEm === chave ? (
            <p className="sem-evolucao">
              A PokéAPI não respondeu.{' '}
              <button type="button" className="pilula" onClick={() => setTentativa((n) => n + 1)}>
                Tentar de novo
              </button>
            </p>
          ) : (
            <p className="sem-evolucao">Buscando a evolução…</p>
          )}
        </div>
        <p className="so-leitor" aria-live="polite">
          {pokemon.nome}, {pokemon.tipos.map((t) => TIPOS[t].nome).join(' e ')}
          {shiny ? ', versão shiny' : ''}.
          {d && ` PS ${d.status[0]}, ataque ${d.status[1]}, defesa ${d.status[2]}, ataque especial ${d.status[3]}, defesa especial ${d.status[4]}, velocidade ${d.status[5]}. Altura ${d.altura} metros, peso ${d.peso} quilos.`}
        </p>
      </footer>
    </div>
  )
}
