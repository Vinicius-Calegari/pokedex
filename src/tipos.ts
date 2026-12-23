// Os 18 tipos, na ordem usada pelo shader da carta.
export const TIPOS = {
  normal: { nome: 'Normal', claro: '#d9d4c7', escuro: '#8d8672' },
  fire: { nome: 'Fogo', claro: '#ff9a3c', escuro: '#c4261a' },
  water: { nome: 'Água', claro: '#5cc8f2', escuro: '#1256a8' },
  electric: { nome: 'Elétrico', claro: '#ffd93b', escuro: '#c67c05' },
  grass: { nome: 'Planta', claro: '#86d46a', escuro: '#1d7a46' },
  ice: { nome: 'Gelo', claro: '#bdeef2', escuro: '#2f8fae' },
  fighting: { nome: 'Lutador', claro: '#f0795a', escuro: '#8e2418' },
  poison: { nome: 'Venenoso', claro: '#c47bd6', escuro: '#5d2079' },
  ground: { nome: 'Terrestre', claro: '#e8c078', escuro: '#8a5a24' },
  flying: { nome: 'Voador', claro: '#b4d4ff', escuro: '#4a6fc0' },
  psychic: { nome: 'Psíquico', claro: '#ff85b0', escuro: '#a81e6a' },
  bug: { nome: 'Inseto', claro: '#c3d843', escuro: '#5c7a0c' },
  rock: { nome: 'Pedra', claro: '#cdb987', escuro: '#6b5730' },
  ghost: { nome: 'Fantasma', claro: '#8d7ccd', escuro: '#2b1f5c' },
  dragon: { nome: 'Dragão', claro: '#8a7bff', escuro: '#2417a0' },
  dark: { nome: 'Sombrio', claro: '#77707f', escuro: '#16121c' },
  steel: { nome: 'Aço', claro: '#c9d6e0', escuro: '#566a7d' },
  fairy: { nome: 'Fada', claro: '#ffbfe6', escuro: '#b9468f' },
} as const

export type Tipo = keyof typeof TIPOS
export const ORDEM = Object.keys(TIPOS) as Tipo[]
export const GERACOES = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX']
