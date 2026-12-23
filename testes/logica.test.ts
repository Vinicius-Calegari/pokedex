import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { arvore, comoEvolui, estagios, idDaUrl, type Elo } from '../src/api.ts'
import { filtrar, montar, normalizar } from '../src/dados.ts'
import { ORDEM } from '../src/tipos.ts'

const todos = montar(JSON.parse(readFileSync(new URL('../src/dados/pokemons.json', import.meta.url), 'utf8')))
const limpo = { busca: '', tipo: null, geracao: 0, raros: false }
const nomes = (f: object) => filtrar(todos, { ...limpo, ...f }).map((p) => p.nome)

test('o índice tem todos os Pokémon, com tipos conhecidos', () => {
  assert.ok(todos.length >= 1025)
  assert.deepEqual(todos.map((p) => p.id), todos.map((_, i) => i + 1))
  assert.ok(todos.every((p) => p.tipos.length >= 1 && p.tipos.every((t) => ORDEM.includes(t))))
})

test('busca por nome ignora acento, maiúscula e pontuação', () => {
  assert.equal(normalizar('Flabébé'), 'flabebe')
  assert.deepEqual(nomes({ busca: 'flabebe' }), ['Flabébé'])
  assert.deepEqual(nomes({ busca: 'MR MIME' }), ['Mr. Mime'])
})

test('busca por número acha só aquele', () => {
  assert.deepEqual(nomes({ busca: '25' }), ['Pikachu'])
  assert.deepEqual(nomes({ busca: '0025' }), ['Pikachu'])
})

test('filtros se somam', () => {
  const r = filtrar(todos, { busca: '', tipo: 'fire', geracao: 1, raros: true })
  assert.deepEqual(r.map((p) => p.nome), ['Moltres'])
})

const especie = (name: string, id: number) => ({ name, url: `https://pokeapi.co/api/v2/pokemon-species/${id}/` })
const detalhe = (extra: object) => [{ trigger: { name: 'level-up', url: '' }, min_level: null, item: null, held_item: null, min_happiness: null, min_affection: null, time_of_day: '', ...extra }]

test('texto de como evolui', () => {
  assert.equal(comoEvolui([]), '')
  assert.equal(comoEvolui(detalhe({ min_level: 16 })), 'nível 16')
  assert.equal(comoEvolui(detalhe({ item: { name: 'water-stone', url: '' } })), 'Pedra da Água')
  assert.equal(comoEvolui(detalhe({ trigger: { name: 'trade', url: '' } })), 'troca')
  assert.equal(comoEvolui(detalhe({ min_happiness: 160, time_of_day: 'night' })), 'amizade, de noite')
})

test('a árvore de evolução vira estágios, com ramificações', () => {
  const elo: Elo = {
    species: especie('eevee', 133),
    evolution_details: [],
    evolves_to: [
      { species: especie('vaporeon', 134), evolution_details: detalhe({ item: { name: 'water-stone', url: '' } }), evolves_to: [] },
      { species: especie('jolteon', 135), evolution_details: detalhe({ item: { name: 'thunder-stone', url: '' } }), evolves_to: [] },
    ],
  }
  assert.equal(idDaUrl(elo.species.url), 133)
  assert.deepEqual(estagios(arvore(elo)).map((e) => e.map((n) => n.id)), [[133], [134, 135]])
})
