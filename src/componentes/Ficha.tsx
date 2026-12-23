// A carta pequena da grade: brilho em CSS que acompanha o ponteiro (leve, mesmo com mil cartas).
import { memo, type CSSProperties, type PointerEvent } from 'react'
import { arte, numero, type Pokemon } from '../dados.ts'
import { TIPOS } from '../tipos.ts'

function inclinar(e: PointerEvent<HTMLButtonElement>) {
  if (e.pointerType !== 'mouse') return
  const r = e.currentTarget.getBoundingClientRect()
  e.currentTarget.style.setProperty('--x', String((e.clientX - r.left) / r.width))
  e.currentTarget.style.setProperty('--y', String((e.clientY - r.top) / r.height))
}

function soltar(e: PointerEvent<HTMLButtonElement>) {
  e.currentTarget.style.removeProperty('--x')
  e.currentTarget.style.removeProperty('--y')
}

interface Props {
  p: Pokemon
  oculta?: boolean
  onAbrir: (id: number, elemento: HTMLElement) => void
  onMirar?: () => void
}

export const Ficha = memo(function Ficha({ p, oculta, onAbrir, onMirar }: Props) {
  const cor = TIPOS[p.tipos[0]]
  return (
    <button
      type="button"
      className={`ficha${p.raridade ? ' rara' : ''}${oculta ? ' oculta' : ''}`}
      style={{ '--claro': cor.claro, '--escuro': cor.escuro, '--segundo': TIPOS[p.tipos[1] ?? p.tipos[0]].claro } as CSSProperties}
      data-ficha={p.id}
      aria-label={`${p.nome}, ${numero(p.id)}, ${p.tipos.map((t) => TIPOS[t].nome).join(' e ')}`}
      onClick={(e) => onAbrir(p.id, e.currentTarget)}
      onPointerEnter={onMirar}
      onPointerMove={inclinar}
      onPointerLeave={soltar}
    >
      <span className="ficha-papel">
        <img src={arte(p.id)} alt="" width="475" height="475" loading="lazy" decoding="async" draggable={false} />
        <span className="ficha-topo" translate="no">
          <b>{p.nome}</b>
          <i>{String(p.id).padStart(4, '0')}</i>
        </span>
        <span className="ficha-tipos">
          {p.tipos.map((t) => (
            <span key={t} style={{ background: TIPOS[t].escuro }}>
              {TIPOS[t].nome}
            </span>
          ))}
        </span>
        <span className="ficha-folha" aria-hidden="true" />
      </span>
    </button>
  )
})
