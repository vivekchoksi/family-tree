import { createChart, handlers } from 'family-chart'
import { useEffect, useRef } from 'react'
import { escapeHtml, lifespan } from '../format'
import { toChartData, type ChartDatum } from '../model/toChartData'
import type { Person, Tree } from '../model/types'

const SELECTED = ['ring-4', 'ring-emerald-600']

function cardHtml(person: Person, selected: boolean): string {
  const line = (text: string, classes: string) =>
    text ? `<div class="${classes}">${escapeHtml(text)}</div>` : ''
  return `<div data-person="${person.id}" class="h-[120px] w-[200px] cursor-pointer overflow-hidden rounded-lg border-2 border-stone-400 bg-white p-2 text-left leading-tight text-stone-900 shadow-sm ${selected ? SELECTED.join(' ') : ''}">
    ${line(person.name, 'truncate text-sm font-semibold')}
    ${line(lifespan(person), 'text-xs')}
    ${line(person.place ?? '', 'truncate text-xs text-stone-600')}
    ${line(person.bio ?? '', 'mt-1 line-clamp-2 text-xs text-stone-600')}
  </div>`
}

interface Props {
  /** Must not be empty. */
  tree: Tree
  focusId: string
  selectedId: string | null
  onSelect: (id: string) => void
}

export function TreeChart({ tree, focusId, selectedId, onSelect }: Props) {
  const container = useRef<HTMLDivElement>(null)
  const chartRef = useRef<ReturnType<typeof createChart>>(null)
  // Read through a ref so the chart is not rebuilt just because these changed.
  const latest = useRef({ focusId, selectedId, onSelect })
  latest.current = { focusId, selectedId, onSelect }

  // Rebuild only when the data changes.
  useEffect(() => {
    const element = container.current!
    element.replaceChildren()
    const chart = createChart(element, toChartData(tree) as never)
    chart.setSingleParentEmptyCard(false)
    chart.setShowSiblingsOfMain(true)
    chart.setCardXSpacing(230)
    chart.setCardYSpacing(180)
    chart.setTransitionTime(300)
    const cards = chart.setCardHtml()
    cards.setCardDim({ w: 200, h: 120 })
    cards.setCardInnerHtmlCreator((d) => {
      const { person } = (d.data as unknown as ChartDatum).data
      return cardHtml(person, person.id === latest.current.selectedId)
    })
    cards.setOnCardClick((_event: Event, d: { data: { id: string } }) => latest.current.onSelect(d.data.id))
    chart.updateMainId(latest.current.focusId)
    chart.updateTree({ initial: true })
    chartRef.current = chart
    return () => element.replaceChildren()
  }, [tree])

  // Re-centre with an animation when only the focus changes.
  useEffect(() => {
    const chart = chartRef.current!
    if (chart.getMainDatum().id === focusId) return
    chart.updateMainId(focusId)
    chart.updateTree({})
  }, [focusId])

  // Move the highlight without redrawing.
  useEffect(() => {
    for (const card of container.current!.querySelectorAll<HTMLElement>('[data-person]')) {
      for (const name of SELECTED) card.classList.toggle(name, card.dataset.person === selectedId)
    }
  }, [selectedId])

  const zoom = (amount: number) =>
    handlers.manualZoom({ amount, svg: chartRef.current!.svg as SVGElement, transition_time: 200 })

  return (
    <>
      <div ref={container} className="f3 tree-chart" />
      <div className="absolute right-3 bottom-3 z-10 flex flex-col gap-1">
        <button className="btn h-9 w-9 !px-0 text-lg shadow" aria-label="Zoom in" onClick={() => zoom(1.6)}>
          +
        </button>
        <button className="btn h-9 w-9 !px-0 text-lg shadow" aria-label="Zoom out" onClick={() => zoom(1 / 1.6)}>
          −
        </button>
      </div>
    </>
  )
}
