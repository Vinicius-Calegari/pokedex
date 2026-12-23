// A linha de evolução em estágios; no Eevee o estágio do meio se abre em vários.
import { Fragment } from 'react'
import { estagios, type No } from '../api.ts'
import { arte } from '../dados.ts'

interface Props {
  raiz: No
  atual: number
  nome: (id: number) => string
  onIr: (id: number) => void
}

export function Evolucao({ raiz, atual, nome, onIr }: Props) {
  const linhas = estagios(raiz)
  if (linhas.length === 1) return <p className="sem-evolucao">{nome(atual)} não evolui.</p>
  return (
    <nav className="evolucao" aria-label="Linha de evolução">
      {linhas.map((nos, i) => (
        <Fragment key={i}>
          {i > 0 && (
            <span className="seta" aria-hidden="true">
              <svg viewBox="0 0 24 24">
                <path d="M5 12h13m-5-6 6 6-6 6" />
              </svg>
            </span>
          )}
          <ul className={nos.length > 3 ? 'muitos' : undefined}>
            {nos.map((n) => (
              <li key={n.id}>
                <button type="button" onClick={() => onIr(n.id)} aria-current={n.id === atual || undefined} title={n.como || nome(n.id)}>
                  <img src={arte(n.id)} alt="" width="64" height="64" loading="lazy" />
                  <span translate="no">{nome(n.id)}</span>
                  {n.como && <small>{n.como}</small>}
                </button>
              </li>
            ))}
          </ul>
        </Fragment>
      ))}
    </nav>
  )
}
