import { createChart, handlers } from 'family-chart'
import { useEffect, useRef } from 'react'
import { escapeHtml, lifespan } from '../format'
import { toChartData, type ChartDatum } from '../model/toChartData'
import type { Person, Tree } from '../model/types'

const CARD = { w: 220, h: 104 }
/** The smallest the tree is drawn around one person, so names stay readable. */
const READABLE = 0.85
const SPOTLIGHT = ['!border-4', '!border-blue-500', '!bg-blue-50']

function cardHtml(person: Person, spotlit: boolean): string {
  const line = (text: string, classes: string) =>
    text ? `<div class="${classes}">${escapeHtml(text)}</div>` : ''
  return `<div data-person="${person.id}" role="button" tabindex="0" class="flex cursor-pointer flex-col justify-center overflow-hidden rounded-lg border border-slate-300 bg-white px-[8px] text-center leading-tight text-slate-800 ${spotlit ? SPOTLIGHT.join(' ') : ''}" style="width: ${CARD.w}px; height: ${CARD.h}px">
    ${line(person.name, 'line-clamp-2 text-[19px] font-bold')}
    ${line(lifespan(person), 'text-[17px]')}
    ${line(person.place ?? '', 'truncate text-[17px] text-slate-600')}
  </div>`
}

interface Props {
  /** Must not be empty. */
  tree: Tree
  /** The person to highlight and draw the tree around. */
  personId: string
  onSelect: (id: string) => void
}

export function TreeChart({ tree, personId, onSelect }: Props) {
  const container = useRef<HTMLDivElement>(null)
  const chartRef = useRef<ReturnType<typeof createChart>>(null)
  // Read through a ref so the tree is not redrawn just because the handler changed.
  const select = useRef(onSelect)
  select.current = onSelect

  useEffect(() => {
    const element = container.current!
    element.replaceChildren()
    const chart = createChart(element, toChartData(tree) as never)
    chart.setSingleParentEmptyCard(false)
    chart.setShowSiblingsOfMain(true)
    chart.setCardXSpacing(250)
    chart.setCardYSpacing(160)
    // Short, because the library also staggers each generation by 40% of this on a redraw.
    chart.setTransitionTime(120)
    const cards = chart.setCardHtml()
    cards.setCardDim(CARD)
    cards.setCardInnerHtmlCreator((d) => {
      const { person } = (d.data as unknown as ChartDatum).data
      return cardHtml(person, person.id === personId)
    })
    cards.setOnCardClick((_event: Event, d: { data: { id: string } }) => select.current(d.data.id))
    chart.updateMainId(personId)
    chart.updateTree({ initial: true })
    // A large family does not fit at a readable size, so start close up on the person instead.
    const { dim, data } = chart.store.getTree()!
    const view = element.getBoundingClientRect()
    if (Math.min(view.width / dim.width, view.height / dim.height) < READABLE) {
      handlers.cardToMiddle({
        datum: data.find((d) => d.data.id === personId)!,
        svg: chart.svg as SVGElement,
        svg_dim: view,
        scale: READABLE,
        transition_time: 0,
      })
    }
    chartRef.current = chart
    return () => element.replaceChildren()
  }, [tree, personId])

  const zoom = (amount: number) =>
    handlers.manualZoom({ amount, svg: chartRef.current!.svg as SVGElement, transition_time: 120 })

  return (
    <>
      <div
        ref={container}
        className="f3 tree-chart"
        onKeyDown={(event) => {
          const id = (event.target as HTMLElement).dataset.person
          if (!id || (event.key !== 'Enter' && event.key !== ' ')) return
          event.preventDefault()
          onSelect(id)
        }}
      />
      <div className="absolute right-0 bottom-0 z-10 flex flex-col gap-1">
        <button className="btn !min-h-10 w-10 !p-0 text-xl" aria-label="Zoom in" onClick={() => zoom(1.6)}>
          +
        </button>
        <button className="btn !min-h-10 w-10 !p-0 text-xl" aria-label="Zoom out" onClick={() => zoom(1 / 1.6)}>
          −
        </button>
      </div>
    </>
  )
}
