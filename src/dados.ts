import type { Tipo } from './tipos.ts'

export interface Pokemon {
  id: number
  nome: string
  tipos: Tipo[]
  geracao: number
  /** 0 comum, 1 lendário, 2 mítico */
  raridade: number
  cadeia: number
}

export type Linha = [number, string, string[], number, number, number]

export const montar = (linhas: Linha[]): Pokemon[] =>
  linhas.map(([id, nome, tipos, geracao, raridade, cadeia]) => ({ id, nome, tipos: tipos as Tipo[], geracao, raridade, cadeia }))

export interface Filtro {
  busca: string
  tipo: Tipo | null
  geracao: number
  raros: boolean
}

export const normalizar = (s: string) =>
  s.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase().replace(/[^a-z0-9]/g, '')

export function filtrar(lista: Pokemon[], f: Filtro) {
  const texto = normalizar(f.busca)
  const numero = /^\d+$/.test(texto) ? Number(texto) : 0
  return lista.filter(
    (p) =>
      (!texto || (numero ? p.id === numero : normalizar(p.nome).includes(texto))) &&
      (!f.tipo || p.tipos.includes(f.tipo)) &&
      (!f.geracao || p.geracao === f.geracao) &&
      (!f.raros || p.raridade > 0),
  )
}

const SPRITES = 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon'
export const arte = (id: number, shiny = false) => `${SPRITES}/other/official-artwork/${shiny ? 'shiny/' : ''}${id}.png`
export const miniatura = (id: number) => `${SPRITES}/${id}.png`
export const numero = (id: number) => `nº ${String(id).padStart(4, '0')}`
