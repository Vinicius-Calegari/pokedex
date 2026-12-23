// A coleção: monta as cartas aos poucos, conforme a pessoa rola a página.
import { useGSAP } from '@gsap/react'
import gsap from 'gsap'
import { useEffect, useRef, useState } from 'react'
import type { Pokemon } from '../dados.ts'
import { Ficha } from './Ficha.tsx'

gsap.registerPlugin(useGSAP)

const LOTE = 48

interface Props {
  lista: Pokemon[]
  aberta: number | null
  onAbrir: (id: number, elemento: HTMLElement) => void
  onMirar: () => void
}

export function Grade({ lista, aberta, onAbrir, onMirar }: Props) {
  const [quantas, setQuantas] = useState(LOTE)
  const raiz = useRef<HTMLDivElement>(null)
  const fim = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const olho = new IntersectionObserver(
      ([e]) => e.isIntersecting && setQuantas((q) => Math.min(q + LOTE, lista.length)),
      { rootMargin: '900px' },
    )
    olho.observe(fim.current!)
    return () => olho.disconnect()
  }, [lista, quantas])

  // uma única entrada, quando a página abre
  useGSAP(
    () => {
      const calmo = matchMedia('(prefers-reduced-motion: reduce)').matches
      if (!calmo) gsap.from('.ficha:nth-child(-n+18)', { opacity: 0, y: 40, rotateX: -18, duration: 0.7, ease: 'power3.out', stagger: 0.035, clearProps: 'transform,opacity' })
    },
    { scope: raiz },
  )

  return (
    <div ref={raiz}>
      <div className="grade">
        {lista.slice(0, quantas).map((p) => (
          <Ficha key={p.id} p={p} oculta={aberta === p.id} onAbrir={onAbrir} onMirar={onMirar} />
        ))}
      </div>
      <div ref={fim} className="fim" />
    </div>
  )
}
