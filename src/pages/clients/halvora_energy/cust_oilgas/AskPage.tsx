import { useState, useEffect } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import ChatInterface from '@/components/chat/ChatInterface'
import SectionLabel from '@/components/SectionLabel'
import InsightMiniCard, { type InsightSignal } from '@/components/InsightMiniCard'
import CapmKpiCarousel, { type CapmKpiCarouselData } from '@/components/CapmKpiCarousel'
import { fetchAsk, fetchSignals, fetchKpis } from '@/api/halvoraApi'
import { toKpiCarouselData } from '@/api/halvoraKpis'
import { toInsightSignals } from '@/api/halvoraSignals'
import { useSession } from '@/auth/SessionContext'
import { useHalvoraBriefing, HALVORA_ASK_EVENT } from '../shared/useHalvoraBriefing'

/** Role: cust_oilgas — Operations and Safety Lead (specialist seat). Name and initials come from the signed-in persona. */
const ROLE_ID = 'cust_oilgas'

let inflightBriefing: Promise<void> | null = null

export default function AskPage() {
  const { sessionPersona } = useSession()
  const [signals, setSignals] = useState<InsightSignal[]>([])
  const [kpiData, setKpiData] = useState<CapmKpiCarouselData | null>(null)
  // The signed-in person's name in the briefing greeting (Paul, Sara…)
  const firstName = sessionPersona?.greeting?.trim() || sessionPersona?.name?.trim().split(/\s+/)[0] || ''
  const briefing = useHalvoraBriefing(firstName)

  useEffect(() => {
    if (inflightBriefing) return
    inflightBriefing = Promise.allSettled([fetchSignals(), fetchKpis()])
      .then(([sigResult, kpiResult]) => {
        if (sigResult.status === 'fulfilled') {
          // Insights Server cards ({ priority_signals: { cards } }) mapped onto the shared signal card
          const sigs = toInsightSignals(sigResult.value)
          if (sigs.length > 0) setSignals(sigs)
        }
        if (kpiResult.status === 'fulfilled') {
          // Insights Server cards ({ kpis: { cards } }) mapped onto the shared KPI tile
          const kpis = toKpiCarouselData(kpiResult.value)
          if (kpis) setKpiData(kpis)
        }
      })
      .finally(() => { inflightBriefing = null })
  }, [])

  const briefingSlot = (
    <>
      {signals.length > 0 && (
        <>
          <SectionLabel label="Priority Signals" />
          <AnimatePresence>
            <motion.div
              key="signals"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, height: 0, overflow: 'hidden' }}
              transition={{ duration: 0.35 }}
              className="flex gap-3 mb-3"
            >
              {signals.map((signal, idx) => (
                <InsightMiniCard
                  key={signal.id}
                  signal={signal}
                  index={idx}
                  onClick={() => {
                    if (signal.chipText) window.dispatchEvent(new CustomEvent(HALVORA_ASK_EVENT, { detail: signal.chipText }))
                  }}
                />
              ))}
            </motion.div>
          </AnimatePresence>
        </>
      )}

      {kpiData && (
        <AnimatePresence>
          <motion.div
            key="kpi"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, height: 0, overflow: 'hidden' }}
            transition={{ duration: 0.35, delay: 0.05 }}
          >
            <CapmKpiCarousel data={kpiData} />
          </motion.div>
        </AnimatePresence>
      )}
    </>
  )

  return (
    <ChatInterface
      persona={ROLE_ID}
      fetchAsk={fetchAsk}
      greeting={sessionPersona?.greeting ?? ''}
      initials={sessionPersona?.initials ?? ''}
      placeholder="Ask about muster counts, permit coverage, lone workers or equipment checks…"
      briefingSlot={briefingSlot}
      {...briefing}
    />
  )
}
