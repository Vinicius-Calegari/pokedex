// Monta o índice de todos os Pokémon com uma única consulta à PokéAPI (GraphQL).
// A grade, a busca e os filtros usam este arquivo; os detalhes são buscados ao abrir a carta.
import { writeFileSync } from 'node:fs'

const consulta = `{
  pokemonspecies(order_by: {id: asc}) {
    id name generation_id is_legendary is_mythical evolution_chain_id
    pokemons(where: {is_default: {_eq: true}}) { pokemontypes(order_by: {slot: asc}) { type { name } } }
    pokemonspeciesnames(where: {language: {name: {_eq: "en"}}}) { name }
  }
}`
const r = await fetch('https://graphql.pokeapi.co/v1beta2', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ query: consulta }),
})
const corpo = await r.json()
if (!corpo.data) throw new Error(JSON.stringify(corpo).slice(0, 500))
// Formato compacto: [id, nome, tipos, geração, raridade, cadeia]
const lista = corpo.data.pokemonspecies.map((e) => [
  e.id,
  e.pokemonspeciesnames[0]?.name ?? e.name,
  e.pokemons[0].pokemontypes.map((t) => t.type.name),
  e.generation_id,
  e.is_mythical ? 2 : e.is_legendary ? 1 : 0,
  e.evolution_chain_id,
])
writeFileSync(new URL('../src/dados/pokemons.json', import.meta.url), JSON.stringify(lista))
console.log(lista.length, 'espécies;', lista.filter((p) => p[4]).length, 'raras')
