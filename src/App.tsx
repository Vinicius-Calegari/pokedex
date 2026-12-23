import { useCallback, useDeferredValue, useEffect, useMemo, useState } from 'react'
import { Aberta } from './componentes/Aberta.tsx'
import { Ficha } from './componentes/Ficha.tsx'
import { Grade } from './componentes/Grade.tsx'
import type { Alvo } from './carta/palco.ts'
import linhas from './dados/pokemons.json'
import { filtrar, montar, type Filtro, type Linha } from './dados.ts'
import { GERACOES, ORDEM, TIPOS } from './tipos.ts'

const TODOS = montar(linhas as unknown as Linha[])
const POR_ID = new Map(TODOS.map((p) => [p.id, p]))
const nomeDe = (id: number) => POR_ID.get(id)?.nome ?? `#${id}`
const LIMPO: Filtro = { busca: '', tipo: null, geracao: 0, raros: false }
const DESTAQUES = [6, 25, 150]

const daUrl = () => {
  const id = Number(new URLSearchParams(location.search).get('p'))
  return POR_ID.has(id) ? id : null
}

function retangulo(el: Element | null): Alvo | null {
  if (!el) return null
  const r = el.getBoundingClientRect()
  if (r.bottom < 0 || r.top > innerHeight) return null
  return { x: r.left + r.width / 2, y: r.top + r.height / 2, largura: r.width }
}

interface Carta {
  id: number
  lado: -1 | 0 | 1
  origem: Alvo | null
}

// carrega a parte 3D antes do clique, quando o ponteiro chega numa carta
const aquecer = () => void import('./carta/palco.ts')

export default function App() {
  const [filtro, setFiltro] = useState(LIMPO)
  const [carta, setCarta] = useState<Carta | null>(() => {
    const id = daUrl()
    return id ? { id, lado: 0, origem: null } : null
  })
  const [fechando, setFechando] = useState(false)
  const [escuro, setEscuro] = useState(() => document.documentElement.dataset.tema === 'escuro')
  const adiado = useDeferredValue(filtro)
  const lista = useMemo(() => filtrar(TODOS, adiado), [adiado])
  const mudar = (parte: Partial<Filtro>) => setFiltro((f) => ({ ...f, ...parte }))

  useEffect(() => {
    if (escuro) document.documentElement.dataset.tema = 'escuro'
    else delete document.documentElement.dataset.tema
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', escuro ? '#101114' : '#f3f4f7')
    try {
      localStorage.setItem('prismadex-tema', escuro ? 'escuro' : 'claro')
    } catch {
      // sem armazenamento: o tema só vale nesta visita
    }
  }, [escuro])

  useEffect(() => {
    document.title = carta ? `${nomeDe(carta.id)} · Prismadex` : 'Prismadex · Pokédex de cartas holográficas'
    document.documentElement.classList.toggle('travado', Boolean(carta))
  }, [carta])

  const abrir = useCallback((id: number, elemento: HTMLElement) => {
    history.pushState({ carta: true }, '', `?p=${id}`)
    setFechando(false)
    setCarta({ id, lado: 0, origem: retangulo(elemento) })
  }, [])

  const ir = useCallback((id: number, lado: -1 | 0 | 1) => {
    if (!POR_ID.has(id)) return
    history.replaceState(history.state, '', `?p=${id}`)
    setCarta((c) => c && { ...c, id, lado })
  }, [])

  const fechar = useCallback(() => {
    // se a carta foi aberta por aqui, o "voltar" do navegador faz o mesmo caminho
    if (history.state?.carta) history.back()
    else {
      history.replaceState(null, '', location.pathname)
      setFechando(true)
    }
  }, [])

  useEffect(() => {
    const aoNavegar = () => {
      const id = daUrl()
      if (!id) return setFechando(true)
      setFechando(false)
      setCarta((c) => ({ id, lado: 0, origem: c?.origem ?? null }))
    }
    addEventListener('popstate', aoNavegar)
    return () => removeEventListener('popstate', aoNavegar)
  }, [])

  const destino = useCallback(() => retangulo(carta ? document.querySelector(`.grade [data-ficha="${carta.id}"]`) : null), [carta])

  const fechado = useCallback(() => {
    const id = carta?.id
    setCarta(null)
    setFechando(false)
    requestAnimationFrame(() => document.querySelector<HTMLElement>(`.grade [data-ficha="${id}"]`)?.focus({ preventScroll: true }))
  }, [carta])

  const vizinhos = useMemo(() => {
    if (!carta) return [null, null] as const
    const base = lista.some((p) => p.id === carta.id) ? lista : TODOS
    const i = base.findIndex((p) => p.id === carta.id)
    return [base[i - 1]?.id ?? null, base[i + 1]?.id ?? null] as const
  }, [carta, lista])

  const sortear = (e: { currentTarget: HTMLElement }) => {
    const base = lista.length ? lista : TODOS
    abrir(base[Math.floor(Math.random() * base.length)].id, e.currentTarget)
  }

  return (
    <>
      <div inert={Boolean(carta)}>
        <a className="pular" href="#colecao">
          Pular para as cartas
        </a>
        <button type="button" className="redondo tema" onClick={() => setEscuro(!escuro)} aria-pressed={escuro} aria-label="Modo escuro">
          <svg viewBox="0 0 24 24" aria-hidden="true">
            {escuro ? <path d="M12 4V2m0 20v-2m8-8h2M2 12h2m13.7-5.7 1.4-1.4M4.9 19.1l1.4-1.4m0-11.4L4.9 4.9m14.2 14.2-1.4-1.4M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8Z" /> : <path d="M20 14.5A8.5 8.5 0 0 1 9.5 4 8.5 8.5 0 1 0 20 14.5Z" />}
          </svg>
        </button>

        <header className="abertura">
          <h1 translate="no">Prismadex</h1>
          <p>Todos os {TODOS.length.toLocaleString('pt-BR')} Pokémon em cartas holográficas. Toque em uma.</p>
          <div className="leque">
            {DESTAQUES.map((id) => (
              <Ficha key={id} p={POR_ID.get(id)!} onAbrir={abrir} onMirar={aquecer} />
            ))}
          </div>
          <button type="button" className="pilula" onClick={sortear} onPointerEnter={aquecer}>
            Tirar uma carta ao acaso
          </button>
        </header>

        <main id="colecao">
          <div className="filtros" role="search">
            <div className="busca">
              <input
                type="search"
                name="busca"
                value={filtro.busca}
                onChange={(e) => mudar({ busca: e.target.value })}
                placeholder="Nome ou número…"
                aria-label="Buscar Pokémon por nome ou número"
                autoComplete="off"
                spellCheck={false}
              />
              <select value={filtro.geracao} onChange={(e) => mudar({ geracao: Number(e.target.value) })} aria-label="Geração">
                <option value={0}>Todas as gerações</option>
                {GERACOES.map((g, i) => (
                  <option key={g} value={i + 1}>
                    Geração {g}
                  </option>
                ))}
              </select>
              <button type="button" className="pilula" aria-pressed={filtro.raros} onClick={() => mudar({ raros: !filtro.raros })}>
                Lendários
              </button>
            </div>
            <div className="tipos" aria-label="Filtrar por tipo">
              {ORDEM.map((t) => (
                <button
                  key={t}
                  type="button"
                  className="pilula"
                  style={{ '--cor': TIPOS[t].escuro } as React.CSSProperties}
                  aria-pressed={filtro.tipo === t}
                  onClick={() => mudar({ tipo: filtro.tipo === t ? null : t })}
                >
                  {TIPOS[t].nome}
                </button>
              ))}
            </div>
          </div>

          <p className="contagem" aria-live="polite">
            {lista.length === 1 ? '1 carta' : `${lista.length.toLocaleString('pt-BR')} cartas`}
          </p>
          {lista.length ? (
            <Grade key={JSON.stringify(adiado)} lista={lista} aberta={carta?.id ?? null} onAbrir={abrir} onMirar={aquecer} />
          ) : (
            <div className="vazio">
              <p>Nenhuma carta com esses filtros.</p>
              <button type="button" className="pilula" onClick={() => setFiltro(LIMPO)}>
                Limpar filtros
              </button>
            </div>
          )}
        </main>

        <footer className="rodape">
          <p>
            Projeto de fã, sem fins comerciais. Pokémon é marca da Nintendo, Game Freak e Creatures. Dados e imagens da{' '}
            <a href="https://pokeapi.co" target="_blank" rel="noreferrer">
              PokéAPI
            </a>
            .
          </p>
          <p>
            Feito por{' '}
            <a href="https://viniciuscalegari.netlify.app" target="_blank" rel="noreferrer">
              Vinícius Calegari
            </a>
            {' · '}
            <a href="https://github.com/Vinicius-Calegari/prismadex" target="_blank" rel="noreferrer">
              código
            </a>
          </p>
        </footer>
      </div>

      {carta && (
        <Aberta
          pokemon={POR_ID.get(carta.id)!}
          lado={carta.lado}
          origem={carta.origem}
          fechando={fechando}
          anterior={vizinhos[0]}
          proximo={vizinhos[1]}
          nome={nomeDe}
          destino={destino}
          onFechar={fechar}
          onFechado={fechado}
          onIr={ir}
        />
      )}
    </>
  )
}
