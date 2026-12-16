/**
 * Halvora Energy opening briefing: the static fallback shown when the Ask API returns nothing
 * usable, and the routes suggested questions open.
 *
 * The fallback has the same shape as the Insights Server's filled components, so the live answer and
 * the fallback go through the same rendering. Only the greeting name changes per signed-in persona.
 */

import type { HalvoraAskResponse } from './halvoraAsk'

function timeOfDay() {
  const h = new Date().getHours()
  if (h < 12) return 'morning'
  if (h < 17) return 'afternoon'
  return 'evening'
}

export function staticBriefing(name: string): HalvoraAskResponse {
  const hello = name ? `Good ${timeOfDay()}, ${name}.` : `Good ${timeOfDay()}.`
  return {
    ai_summary: {
      id: 'ai_summary',
      variant: null,
      title: null,
      sections: [{
        id: 'briefing',
        heading: null,
        text: `${hello} Today 3,180 people are on site for the planned shutdown. Right now 2 risky jobs have no fast safety signal. Also, 1 machine is in a gas area without a work permit. The picture below shows what nobody on site can see. Press a line to ask about it.`,
        items: null,
      }],
      feedbackEnabled: true,
      capabilities: [{
        id: 'proactive_intelligence',
        label: 'Proactive Intelligence',
        description: 'This briefing was put together without being asked: the AI watches badges, the network, permits and gas readings across the site and brings forward what needs you first.',
        icon: 'sparkles',
      }],
    },
    site_situation_map: {
      id: 'site_situation_map',
      variant: null,
      title: null,
      heading: 'What nobody on site can see right now',
      summary: '3,180 people are on site today. These four things need you first. Press one to ask about it.',
      site: { id: 'site', label: 'Site plan', width: 100, height: 60, unit: 'percent' },
      zones: [
        { id: 'pu_a', label: 'Process unit', positionX: 3.4, positionY: 5, width: 20.6, height: 13.7 },
        { id: 'pu_b', label: 'Process unit', positionX: 13.7, positionY: 25.4, width: 17.3, height: 11.7 },
        { id: 'pu_c', label: 'Process unit', positionX: 36, positionY: 22, width: 20.8, height: 13.7 },
        { id: 'pu_d', label: 'Process unit', positionX: 63.7, positionY: 3.2, width: 26, height: 19 },
        { id: 'control', label: 'Control room', positionX: 5, positionY: 46.3, width: 15.7, height: 8.5 },
        { id: 'power', label: 'Power and water', positionX: 39.5, positionY: 44.4, width: 19.2, height: 11.9 },
        { id: 'tanks', label: 'Storage tanks', positionX: 67.1, positionY: 30.9, width: 29.4, height: 18.7 },
      ],
      issues: [
        { id: 'i1', label: '64 people and 2 risky jobs have a weak safety signal', severity: 'critical', chipText: 'Which risky jobs lost their safety signal?', serialNumber: 1, zoneId: 'pu_d' },
        { id: 'i2', label: 'A welding machine stands in a gas area with no work permit', severity: 'critical', chipText: 'Why is a welding machine in a gas area with no work permit?', serialNumber: 2, zoneId: 'pu_d' },
        { id: 'i3', label: '3 people are in a vessel area without a place on its permit', severity: 'critical', chipText: 'Who is in the vessel area without a place on its permit?', serialNumber: 3, zoneId: 'pu_c' },
        { id: 'i4', label: 'A gas reading is rising in a closed tank with 4 people inside', severity: 'warning', chipText: 'Is the crew in the tank safe?', serialNumber: 4, zoneId: 'tanks' },
      ],
      shapes: [
        { id: 's1', issueId: 'i1', shape: 'rect', positionX: 65.7, positionY: 3.6, width: 20.8, height: 10.7, radius: null, category: 'affected_area' },
        { id: 's2a', issueId: 'i2', shape: 'circle', positionX: 75.8, positionY: 15.1, width: null, height: null, radius: 4.6, category: 'hazard_area' },
        { id: 's2b', issueId: 'i2', shape: 'rect', positionX: 74.4, positionY: 16.9, width: 1.8, height: 1.8, radius: null, category: 'equipment' },
        { id: 's3a', issueId: 'i3', shape: 'circle', positionX: 38.6, positionY: 25.4, width: null, height: null, radius: 0.8, category: 'flagged_person' },
        { id: 's3b', issueId: 'i3', shape: 'circle', positionX: 41, positionY: 25.4, width: null, height: null, radius: 0.8, category: 'flagged_person' },
        { id: 's3c', issueId: 'i3', shape: 'pill', positionX: 37.5, positionY: 27, width: 7.7, height: 3.2, radius: null, category: 'asset' },
        { id: 's4a', issueId: 'i4', shape: 'circle', positionX: 76.4, positionY: 40.5, width: null, height: null, radius: 3, category: 'asset' },
        { id: 's4b', issueId: 'i4', shape: 'circle', positionX: 75.3, positionY: 39.4, width: null, height: null, radius: 0.55, category: 'flagged_person' },
        { id: 's4c', issueId: 'i4', shape: 'circle', positionX: 77.5, positionY: 39.4, width: null, height: null, radius: 0.55, category: 'flagged_person' },
        { id: 's4d', issueId: 'i4', shape: 'circle', positionX: 75.3, positionY: 41.6, width: null, height: null, radius: 0.55, category: 'flagged_person' },
        { id: 's4e', issueId: 'i4', shape: 'circle', positionX: 77.5, positionY: 41.6, width: null, height: null, radius: 0.55, category: 'flagged_person' },
      ],
    },
    source_chips: {
      id: 'source_chips',
      variant: null,
      title: null,
      sources: [
        { id: 'rtls_badges', label: 'TrackLynk RTLS: badges and beacons', description: null, category: 'rtls' },
        { id: 'network', label: 'Network: coverage and performance', description: null, category: 'network' },
        { id: 'permits', label: 'Halvora permit-to-work system', description: null, category: 'permit' },
        { id: 'rtls_tags', label: 'TrackLynk RTLS: vehicle and asset tags', description: null, category: 'rtls' },
      ],
    },
    suggested_questions: {
      id: 'suggested_questions',
      variant: null,
      title: null,
      questions: [
        { id: 'q1', label: 'Which risky jobs lost their safety signal?', chipText: null },
        { id: 'q2', label: 'Two closed spaces at once: which first?', chipText: null },
        { id: 'q3', label: 'Is everyone safe and counted?', chipText: null },
        { id: 'q4', label: 'Is the crew in the tank safe?', chipText: null },
        { id: 'q5', label: 'Did a vehicle go where it should not?', chipText: null },
      ],
    },
  }
}

/**
 * Suggested question → the page it opens (a path inside the app). A question with no route here is
 * asked in the chat instead. Fill in once the destination pages exist.
 */
export const QUESTION_ROUTES: Record<string, string> = {}
