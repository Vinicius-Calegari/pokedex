// Detalhes buscados na PokéAPI só quando a carta é aberta (com cache em memória).
const BASE = 'https://pokeapi.co/api/v2'
const PRAZO = 12_000
const cache = new Map<string, Promise<unknown>>()

function pedir<T>(url: string): Promise<T> {
  let p = cache.get(url)
  if (!p) {
    // sem prazo, uma resposta que nunca chega deixaria a carta "buscando" para sempre
    p = fetch(url, { signal: AbortSignal.timeout(PRAZO) }).then((r) => {
      if (!r.ok) throw new Error(`PokéAPI respondeu ${r.status}`)
      return r.json()
    })
    p.catch(() => cache.delete(url)) // falhou: a próxima vez tenta de novo
    cache.set(url, p)
  }
  return p as Promise<T>
}

interface Recurso {
  name: string
  url: string
}

export interface Detalhe {
  /** PS, ataque, defesa, ataque especial, defesa especial, velocidade */
  status: number[]
  altura: number
  peso: number
  habilidades: string[]
  grito: string | null
  evolucao: No
}

export interface No {
  id: number
  como: string
  filhos: No[]
}

export interface Elo {
  species: Recurso
  evolution_details: {
    trigger: Recurso
    min_level: number | null
    item: Recurso | null
    held_item: Recurso | null
    min_happiness: number | null
    min_affection: number | null
    time_of_day: string
  }[]
  evolves_to: Elo[]
}

const PEDRAS: Record<string, string> = {
  'fire-stone': 'Pedra do Fogo',
  'water-stone': 'Pedra da Água',
  'thunder-stone': 'Pedra do Trovão',
  'leaf-stone': 'Pedra da Folha',
  'moon-stone': 'Pedra da Lua',
  'sun-stone': 'Pedra do Sol',
  'ice-stone': 'Pedra do Gelo',
  'dusk-stone': 'Pedra da Noite',
  'dawn-stone': 'Pedra da Alvorada',
  'shiny-stone': 'Pedra Brilhante',
}

export function comoEvolui(detalhes: Elo['evolution_details']) {
  const d = detalhes[0]
  if (!d) return ''
  if (d.item) return PEDRAS[d.item.name] ?? 'item especial'
  if (d.trigger.name === 'trade') return 'troca'
  if (d.min_level) return `nível ${d.min_level}`
  if (d.min_happiness || d.min_affection) return d.time_of_day === 'day' ? 'amizade, de dia' : d.time_of_day === 'night' ? 'amizade, de noite' : 'amizade'
  return 'condição especial'
}

export const idDaUrl = (url: string) => Number(url.match(/\/(\d+)\/?$/)?.[1] ?? 0)

export function arvore(elo: Elo): No {
  return { id: idDaUrl(elo.species.url), como: comoEvolui(elo.evolution_details), filhos: elo.evolves_to.map(arvore) }
}

/** Agrupa a árvore de evolução por estágio: [[base], [meio...], [final...]] */
export function estagios(raiz: No) {
  const lista: No[][] = []
  let atual = [raiz]
  while (atual.length) {
    lista.push(atual)
    atual = atual.flatMap((n) => n.filhos)
  }
  return lista
}

export async function detalhar(id: number, cadeia: number): Promise<Detalhe> {
  const [p, c] = await Promise.all([
    pedir<{
      stats: { base_stat: number }[]
      height: number
      weight: number
      abilities: { ability: Recurso }[]
      cries: { latest: string | null }
    }>(`${BASE}/pokemon/${id}`),
    pedir<{ chain: Elo }>(`${BASE}/evolution-chain/${cadeia}`),
  ])
  return {
    status: p.stats.map((s) => s.base_stat),
    altura: p.height / 10,
    peso: p.weight / 10,
    habilidades: p.abilities.map((a) => a.ability.name.replace(/-/g, ' ')),
    grito: p.cries.latest,
    evolucao: arvore(c.chain),
  }
}
