import type { PreparedAnswer } from '@/components/chat/ChatInterface'
import StatTilesCard from '@/components/halvora/StatTilesCard'
import SignalReplayMap from '@/components/halvora/SignalReplayMap'
import JobCoverageGrid from '@/components/halvora/JobCoverageGrid'
import ActionPlan from '@/components/halvora/ActionPlan'
import IndustryReports from '@/components/halvora/IndustryReports'
import GasLevelCompare from '@/components/halvora/GasLevelCompare'
import TankDroneReplay, { type TankPlace } from '@/components/halvora/TankDroneReplay'
import SiteHeadCount3D from '@/components/halvora/SiteHeadCount3D'
import BeforeAfterCard from '@/components/halvora/BeforeAfterCard'
import SiteVehicles3D from '@/components/halvora/SiteVehicles3D'

/**
 * Halvora Energy answers shown straight away for known questions (no Ask API call).
 * Keyed by the question as asked (case and spacing ignored).
 */

const riskyJobsSignal: PreparedAnswer = {
  message: {
    text: [
      '**What happened.** A radio mast over one area weakened at 06:58. It slowed safety alarms for 64 people and 2 risky jobs there.',
      '',
      "**How we knew.** Each alarm went from the badge to a nearby receiver, then by radio to the site's alarm computer. The network saw that radio weaken. Your work permit system showed the jobs.",
      '',
      '**What was done.** TrackLynk.AI drafted a mark on both jobs for your work permit system. The permit issuer decides whether to pause them.',
    ].join('\n'),
    capability: {
      label: 'Anomaly Detection',
      description: 'The AI spotted that one radio mast was carrying alarms more slowly than usual, and joined that with who was in its area and which risky jobs were open there.',
    },
    sources: ['Network: coverage and performance', 'TrackLynk RTLS: badges and beacons', 'Halvora permit-to-work system'],
    sourceCategories: {
      'Network: coverage and performance': 'network',
      'TrackLynk RTLS: badges and beacons': 'rtls',
      'Halvora permit-to-work system': 'permit',
    },
  },
  chips: [
    'Who tests a tank before people enter?',
    'Two closed spaces at once: which first?',
    'Is one fault behind the morning alarms?',
    'What stops if a cable is cut?',
  ],
  inline: [
    <StatTilesCard
      key="stats"
      title="2 risky jobs have no fast safety signal"
      tiles={[
        { value: '2', label: 'risky jobs without the signal', tone: 'critical' },
        { value: '64', label: 'people in the area', tone: 'warning' },
        { value: '07:18', label: 'time the network expects to restore it', tone: 'success' },
      ]}
      joinedFrom={[
        { label: 'The network', kind: 'network' },
        { label: 'Tags on site', kind: 'tags' },
        { label: 'Your own systems', kind: 'systems' },
      ]}
    />,
    <SignalReplayMap
      key="replay"
      title="Who is in the area with the weak signal, replayed"
      width={100}
      height={78}
      startTime="06:58"
      minutes={20}
      masts={[
        { id: 'west', label: 'Radio mast', x: 15.8, y: 21.9, reach: 13.3 },
        { id: 'centre', label: 'Radio mast', x: 49, y: 41, reach: 34.7, weak: true },
        { id: 'east', label: 'Radio mast', x: 85.5, y: 26.7, reach: 13 },
      ]}
      area={{ x: 29.9, y: 12.8, width: 40, height: 20, label: 'No fast safety signal here' }}
      jobs={[
        { id: 'weld', label: 'A welding job at a heat exchanger, 4 people', x: 41, y: 19.6, crew: 4 },
        { id: 'scaffold', label: 'Work up high on a scaffold, 3 people', x: 59, y: 25.9, crew: 3, labelBelow: true },
      ]}
      people={50}
      steps={[
        { minute: 0, text: 'A radio mast becomes weak. Badges in its area report slowly.' },
        { minute: 14, text: 'Both risky jobs are marked for the permit issuer to decide.' },
        { minute: 16, text: 'The control room gets the list of all 64 people. Work in pairs waits for the issuer to agree.', expected: true },
        { minute: 17, text: 'A hold on a crane lift in the area waits for the issuer to agree.', expected: true },
        { minute: 19, text: 'A hold on a crane lift in the area waits for the issuer to agree.', expected: true },
        { minute: 20, text: 'Most of the area should get a good signal again.', expected: true },
      ]}
      legend={[
        'Each dot is one person. The colour shows how long since their badge last sent a fast signal: grey, then amber, then rose after 6 minutes.',
        'Blue circles show where each radio mast reaches. Lavender squares are the two risky jobs, with their crews round them.',
      ]}
      summary="Press play. The mast weakens at 06:58, the badges stop sending fast signals, the steps land, and the signal returns."
    />,
    <JobCoverageGrid
      key="jobs"
      title="Live jobs with the fast safety signal"
      total={38}
      flagged={['A welding job at a heat exchanger, 4 people', 'Work up high on a scaffold, 3 people']}
      caption="live jobs have no fast safety signal"
      footnote="Every other job has the signal. These two are the risky ones without it."
    />,
    <ActionPlan
      key="plan"
      title="What you can send now"
      decision="Mark the 2 risky jobs for the permit issuer to pause or confirm."
      ifNothing="A fall alarm could arrive late until the signal returns at 07:18."
      whyTrust="The network reported the weak mast itself, the badges in that area stopped sending fast signals at the same minute, and the permit system lists both jobs as open in that area. Three separate sources agree."
      steps={[
        {
          id: 'mark-jobs',
          system: 'Your work permit system',
          kind: 'Mark on a work permit',
          title: 'Mark the 2 risky jobs for the permit issuer to decide',
          change: '2 risky jobs no longer rely on a slow alarm',
          detail: 'A radio mast became weak at 06:58. 64 people work in that area without the fast safety signal.',
          approver: 'The permit issuer for that area',
          when: 'Now',
          verify: 'The issuer pauses or confirms both jobs before the signal returns',
        },
        {
          id: 'crew-check',
          system: 'Your work permit system',
          kind: 'Mark on a work permit',
          title: 'Ask for a crew check on two more jobs',
          change: 'The people at 2 jobs match their permits',
          detail: '3 people stand in a work area without a place on the permit. 2 people have not reached their job.',
          approver: 'The permit issuer for those areas',
          when: 'Within the hour',
          verify: 'The people at each job match the people on its permit',
        },
        {
          id: 'extra-masts',
          system: 'The service desk of the network operator',
          kind: 'Order for a network change',
          title: 'Order 2 extra radio masts for the busy month',
          change: 'The network keeps room to spare at the busiest hour',
          detail: 'The site will hold 4,000 outside workers in February. The network is already full at the busiest hour.',
          approver: 'The service manager at the network operator',
          when: 'This week',
          verify: 'The network carries the busiest hour with room to spare',
        },
      ]}
      footer="TrackLynk.AI changes nothing by itself. Each step waits for the named person to approve it."
    />,
    <IndustryReports
      key="industry"
      tag="Safety call"
      points={[
        'Placeholder: add what the industry reports on wireless gaps in safety alarms during shutdown work.',
      ]}
    />,
  ],
}

// ── Who tests a tank before people enter? ────────────────────────────────────

const TANK = { radius: 10, height: 7 }
const MACHINE = { x: -7, y: 2, w: 3, d: 2.5, h: 1.2 }
const GAS_PATCH = { x: 2.5, y: -3, r: 3.2 }

/**
 * 96 test places: 4 heights × 24 places (rings of 4, 8 and 12), visited from the top down.
 * On the floor, the 4 places nearest the gas read too much gas and the 10 behind the machine could
 * not be reached: 82 safe, 4 gas, 10 not tested.
 */
function tankPlaces(): TankPlace[] {
  const rings: [number, number][] = [[2.5, 4], [5.5, 8], [8.5, 12]]
  const heights = [6.2, 4.4, 2.6, 0.6]
  const all: TankPlace[] = []
  for (const z of heights) {
    for (const [r, n] of rings) {
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2 + r * 0.3
        all.push({ x: +(r * Math.cos(a)).toFixed(2), y: +(r * Math.sin(a)).toFixed(2), z, result: 'safe' })
      }
    }
  }
  const floor = all.filter(p => p.z === 0.6)
  const dist = (p: TankPlace, x: number, y: number) => Math.hypot(p.x - x, p.y - y)
  ;[...floor].sort((a, b) => dist(a, GAS_PATCH.x, GAS_PATCH.y) - dist(b, GAS_PATCH.x, GAS_PATCH.y))
    .slice(0, 4).forEach(p => { p.result = 'gas' })
  const mx = MACHINE.x + MACHINE.w / 2, my = MACHINE.y + MACHINE.d / 2
  floor.filter(p => p.result === 'safe')
    .sort((a, b) => dist(a, mx, my) - dist(b, mx, my))
    .slice(0, 10).forEach(p => { p.result = 'untested' })
  return all
}

const tankTest: PreparedAnswer = {
  message: {
    text: [
      '**What happened.** A door test of a closed tank found no gas. A drone then tested the inside. It found poison gas at 4 places on the floor.',
      '',
      "**How we knew.** Position markers in the tank showed where the drone took each reading. The site's own mobile network carried them out.",
      '',
      '**What was done.** The crew moved a fan and the gas cleared. Nobody was inside. TrackLynk.AI drafted the drone record for your gas test paper below.',
    ].join('\n'),
    capability: {
      label: 'Anomaly Detection',
      description: 'The AI noticed that the door test and the drone readings disagreed, and showed where in the tank the gas was.',
    },
    sources: [
      'TrackLynk RTLS: drone badge survey points, placed by beacons',
      'TrackLynk RTLS: badges and beacons',
      'Network: private 5G slices',
      'Halvora gas test certificate register',
      'Halvora permit-to-work system',
    ],
    sourceCategories: {
      'TrackLynk RTLS: drone badge survey points, placed by beacons': 'rtls',
      'TrackLynk RTLS: badges and beacons': 'rtls',
      'Network: private 5G slices': 'private_network',
      'Halvora gas test certificate register': 'certificate',
      'Halvora permit-to-work system': 'permit',
    },
  },
  chips: [
    'Who decided the tank was safe?',
    'Is the crew in the tank safe?',
    'Which risky jobs lost their safety signal?',
  ],
  inline: [
    <StatTilesCard
      key="stats"
      title="A drone found poison gas in a tank before anyone entered"
      tiles={[
        { value: '96', label: 'places the drone planned to test', tone: 'slate' },
        { value: '4', label: 'places with too much gas, all at the floor', tone: 'critical' },
        { value: '4 times', label: 'the safe limit, at the worst place', tone: 'critical' },
      ]}
      joinedFrom={[
        { label: 'The network', kind: 'network' },
        { label: 'Tags on site', kind: 'tags' },
        { label: 'Your own systems', kind: 'systems' },
      ]}
    />,
    <TankDroneReplay
      key="tank"
      title="Inside the tank, as the drone tested it"
      radius={TANK.radius}
      height={TANK.height}
      places={tankPlaces()}
      posts={[{ x: -4, y: 1 }, { x: -1, y: -4 }, { x: 2, y: 3 }, { x: 4.5, y: -1.5 }, { x: 0, y: 6 }]}
      markers={[
        { label: 'Position marker', x: -7, y: -5, z: 7.9 },
        { label: 'Position marker', x: 0.5, y: -1, z: 7.9 },
        { label: 'Position marker', x: 7, y: -4, z: 7.9 },
        { label: 'Position marker', x: -0.5, y: -7, z: 2.2 },
      ]}
      machine={MACHINE}
      door={{ label: 'The only door: radio reader, drone line in', x: 0, y: -10, z: 0.8 }}
      crew={{ label: 'Drone pilot and gas tester, outside', x: 0, y: -13.5, z: 0 }}
      gasPatch={GAS_PATCH}
      startTime="04:40"
      minutes={40}
      note="This is a replay, not live data."
      summary="Press play to watch the drone. Each dot is one place it tested. Red dots had too much gas."
    />,
    <GasLevelCompare
      key="gas"
      title="The gas lay on the floor, where the door test could not reach"
      reading={20}
      readingLabel="gas at the floor, by the drone"
      limit={5}
      beforeLabel="At the floor, before"
      afterLabel="After the fan was moved"
      after={2}
      footnote="The door test read 0. At head height the drone read 3.9. Figures are parts in a million."
    />,
    <ActionPlan
      key="plan"
      title="What you can send now"
      decision="Add the drone record to the gas test paper for the tank."
      ifNothing="The next paper may rest on a door test that missed the gas."
      whyTrust="The drone's readings were placed by the position markers in the tank, so each one is tied to a known spot. The door test and the drone disagree only at the floor, where heavy gas collects."
      steps={[
        {
          id: 'drone-record',
          system: 'Your gas test register',
          kind: 'Record added to the gas test paper',
          machine: 'Tethered inspection drone',
          title: 'Attach the drone record to the gas test paper',
          change: 'The paper shows all 96 places, not one test at the door',
          detail: 'A test at the door found no gas. The drone found gas at 4 places on the floor, at 4 times the safe limit.',
          approver: 'The trained gas tester',
          when: 'Before the next shift',
          verify: 'The paper shows all 96 places and how each was tested',
        },
        {
          id: 'test-point',
          system: 'Your maintenance system',
          kind: 'Request for work',
          title: 'Fit a test point behind the machine in the tank',
          change: '10 fewer places a person must enter to test',
          detail: 'The drone could not reach 10 places. A person had to enter and test them by hand.',
          approver: 'The maintenance planner',
          when: 'This week',
          verify: 'The next drone test reaches all 96 places with nobody inside',
        },
      ]}
      footer="TrackLynk.AI changes nothing by itself. Each step waits for the named person to approve it."
    />,
    <IndustryReports
      key="industry"
      tag="Safety call"
      points={[
        'Placeholder: add what the industry reports on gas testing closed tanks before entry.',
      ]}
    />,
  ],
}

// ── Is everyone safe and counted? ────────────────────────────────────────────

const headCount: PreparedAnswer = {
  message: {
    text: [
      '**What happened.** The site ran an emergency head count practice this morning. It found all 3,180 people in 11 minutes. The old roll call took 31 minutes.',
      '',
      '**How we knew.** Badges counted the people at the assembly points. The network found the people outside badge range. Your gate system listed who came in.',
      '',
      '**What was done.** TrackLynk.AI drafted the full head count record for your emergency system. It names every person who needed a second check. Send it below.',
    ].join('\n'),
    capability: {
      label: 'Converged Conversation',
      description: 'The answer joins three sources in one count: badges at the assembly points, phones the network found outside badge range, and the gate list of who came in.',
    },
    sources: [
      'TrackLynk RTLS: badges and beacons',
      'Network APIs: device location',
      'Halvora gate and access control',
      'Halvora contractor management and timesheets',
      'Halvora incident and emergency management',
    ],
    sourceCategories: {
      'TrackLynk RTLS: badges and beacons': 'rtls',
      'Network APIs: device location': 'private_network',
      'Halvora gate and access control': 'permit',
      'Halvora contractor management and timesheets': 'permit',
      'Halvora incident and emergency management': 'permit',
    },
  },
  chips: [
    'Which risky jobs lost their safety signal?',
    'Is the crew in the tank safe?',
    'Did a vehicle go where it should not?',
  ],
  inline: [
    <StatTilesCard
      key="stats"
      title="The site counted everyone in 11 minutes"
      tiles={[
        { value: '3,180', label: 'people on site', tone: 'slate' },
        { value: '11', label: 'minutes with badges and the network', tone: 'success' },
        { value: '31', label: 'minutes by the old roll call', tone: 'warning' },
      ]}
      joinedFrom={[
        { label: 'The network', kind: 'network' },
        { label: 'Tags on site', kind: 'tags' },
        { label: 'Your own systems', kind: 'systems' },
      ]}
    />,
    <SiteHeadCount3D
      key="site"
      title="Where the head count found everyone"
      ground={{ w: 68, d: 40 }}
      pad={{ x: -20, y: -10, w: 40, d: 20 }}
      roads={[
        { x: -20, y: -3.6, w: 40, d: 1.2 },
        { x: 2.4, y: -10, w: 1.2, d: 20 },
      ]}
      buildings={[
        { x: -12, y: 4, w: 5, d: 4, h: 3, chimney: true },
        { x: -11, y: -1, w: 4, d: 3, h: 2 },
        { x: -3, y: 1, w: 4.5, d: 4, h: 2.6 },
        { x: 7, y: 3.5, w: 6, d: 5, h: 3.5, chimney: true },
        { x: -5, y: -8, w: 4, d: 3, h: 1.4 },
      ]}
      tanks={[
        { x: 8, y: -1, r: 1.3, h: 1.5 },
        { x: 11, y: 0, r: 1.5, h: 2 },
        { x: 9.5, y: -4.5, r: 1.3, h: 1.5 },
        { x: 13, y: -3.5, r: 1.2, h: 1.2 },
      ]}
      assembly={[
        { label: 'Assembly point', count: 612, x: -17, y: -1.5 },
        { label: 'Assembly point', count: 548, x: -7.5, y: -4.5 },
        { label: 'Assembly point', count: 455, x: 0, y: 7 },
        { label: 'Assembly point', count: 438, x: 3, y: -7.5 },
        { label: 'Assembly point', count: 487, x: 17, y: 1.5 },
        { label: 'Assembly point', count: 422, x: 14.5, y: -8 },
      ]}
      outside={[
        { x: -26, y: 12, w: 8, d: 4, dots: 6 },
        { x: -30, y: 4, w: 6, d: 4, dots: 5 },
        { x: -22, y: -16, w: 9, d: 3.5, dots: 6 },
        { x: 18, y: -17, w: 10, d: 4, dots: 6 },
      ]}
      onSite={3180}
      foundByNetwork={194}
      secondCheck={24}
    />,
    <BeforeAfterCard
      key="time"
      title="Time to count everyone"
      beforeLabel="By the old roll call"
      before="31 min"
      afterLabel="With badges and the network"
      after="11 min"
      gain="20 minutes faster"
      footnote="The new count joins badges and the network, so nobody waits for a roll call."
    />,
    <ActionPlan
      key="plan"
      title="What you can send now"
      decision="File the head count record. Tell the outside firms to keep phones on and badges worn."
      ifNothing="The same 24 people may be missed in a real emergency."
      whyTrust="Every person on the gate list was found either by a badge at an assembly point or by the network. The 24 who needed a second check are named, with the reason for each."
      steps={[
        {
          id: 'file-record',
          system: 'Your emergency system',
          kind: 'Head count record',
          title: 'File the head count record from this morning',
          change: 'Everyone counted 20 minutes sooner than by roll call',
          detail: 'The site counted everyone in 11 minutes. 24 people needed a second check.',
          approver: 'The emergency response leader',
          when: 'By end of day',
          verify: 'The next practice counts everyone within 11 minutes',
        },
        {
          id: 'tell-firms',
          system: 'Your contractor system',
          kind: 'Notice to the firms',
          title: 'Tell the outside firms: phones on, badges worn',
          change: 'Up to 24 fewer people to look for at the next practice',
          detail: '5 people had their phones off. 19 people left a badge in a locker.',
          approver: 'The manager of outside firms',
          when: 'This week',
          verify: 'Fewer than 24 people need a second check at the next practice',
        },
      ]}
      footer="TrackLynk.AI changes nothing by itself. Each step waits for the named person to approve it."
    />,
    <IndustryReports
      key="industry"
      tag="Safety call"
      points={[
        'Placeholder: add what the industry reports on emergency head counts.',
      ]}
    />,
  ],
}

// ── Did a vehicle go where it should not? ────────────────────────────────────

const vehicleGasArea: PreparedAnswer = {
  message: {
    text: [
      '**What happened.** 7 vehicles drove into a gas area today. 6 had a work permit. 1 did not: a forklift carried a welding machine there. A spark can start a fire.',
      '',
      '**How we knew.** A tag on the machine showed its place. Your work permit system showed no permit for that spot. No single system saw both.',
      '',
      '**What was done.** TrackLynk.AI drafted a safety report for your emergency system. Send it below to the person in charge of that area.',
    ].join('\n'),
    capability: {
      label: 'Anomaly Detection',
      description: "The AI matched where each tagged vehicle went with the gas areas and the open work permits, and found the one machine in a gas area that no permit covers.",
    },
    sources: [
      'TrackLynk RTLS: vehicle and asset tags',
      'TrackLynk RTLS: gas detectors and sensors',
      'Halvora permit-to-work system',
      'Halvora incident and emergency management',
    ],
    sourceCategories: {
      'TrackLynk RTLS: vehicle and asset tags': 'rtls',
      'TrackLynk RTLS: gas detectors and sensors': 'rtls',
      'Halvora permit-to-work system': 'permit',
      'Halvora incident and emergency management': 'permit',
    },
  },
  chips: [
    'Do our work permits match the site?',
    'Is our safety equipment fit to use?',
    'Which risky jobs lost their safety signal?',
    'If gas leaks, whom can we warn?',
  ],
  inline: [
    <StatTilesCard
      key="stats"
      title="1 machine entered a gas area without a work permit"
      tiles={[
        { value: '7', label: 'vehicles entered a gas area today', tone: 'slate' },
        { value: '6', label: 'had a work permit', tone: 'success' },
        { value: '1', label: 'had no work permit', tone: 'critical' },
      ]}
      joinedFrom={[
        { label: 'Tags on site', kind: 'tags' },
        { label: 'Your own systems', kind: 'systems' },
      ]}
    />,
    <SiteVehicles3D
      key="vehicles"
      title="Vehicles on the site roads, and the gas areas"
      ground={{ w: 68, d: 40 }}
      pad={{ x: -18, y: -11, w: 36, d: 22 }}
      roads={[
        { x: -26, y: -3.6, w: 44, d: 1 },
        { x: -18, y: -10, w: 36, d: 1 },
        { x: 0.5, y: -11, w: 1, d: 22 },
        { x: 6.5, y: -11, w: 1, d: 22 },
      ]}
      gasAreas={[
        { x: 1.8, y: -2.4, w: 4.4, d: 5 },
        { x: -26, y: 12, w: 8, d: 4 },
        { x: -30, y: 4, w: 6, d: 4 },
        { x: -22, y: -16, w: 9, d: 3.5 },
        { x: 18, y: -17, w: 10, d: 4 },
      ]}
      buildings={[
        { x: -8, y: 6, w: 4.5, d: 3.5, h: 2.6, chimney: true, label: 'Process unit' },
        { x: -9, y: 1.5, w: 4.5, d: 3, h: 2, label: 'Process unit' },
        { x: -16, y: -1.5, w: 4, d: 2.5, h: 1.2, label: 'Control room' },
        { x: 2, y: -1.5, w: 4, d: 3, h: 2, label: 'Process unit' },
        { x: -4, y: -8, w: 4, d: 3, h: 1.4, label: 'Power and water' },
        { x: 9, y: 4, w: 6, d: 5, h: 3.5, chimney: true, label: 'Process unit' },
      ]}
      tanks={[
        { x: 9.5, y: -4.5, r: 1.3, h: 1.5 },
        { x: 12.5, y: -3.5, r: 1.5, h: 2 },
        { x: 11, y: -7.5, r: 1.3, h: 1.5 },
        { x: 14.5, y: -7, r: 1.2, h: 1.4 },
      ]}
      areaLabels={[{ label: 'Storage tanks', x: 12, y: -3, z: 3 }]}
      vehicleDots={40}
      flagged={{ label: 'Machine in a gas area, no work permit', x: 4.6, y: 2.2 }}
      tiles={[
        { value: '164', label: 'vehicles with a tag on site', tone: 'info' },
        { value: '6', label: 'entered a gas area with a work permit', tone: 'success' },
        { value: '1', label: 'entered with no work permit', tone: 'critical' },
      ]}
      summary="The marked machine entered a gas area at 06:38 without a work permit."
    />,
    <ActionPlan
      key="plan"
      title="What you can send now"
      decision="Report the welding machine. Move it out of the gas area now."
      ifNothing="A spark could start a fire in the gas area."
      whyTrust="The machine's own tag placed it inside the gas area at 06:38, and the work permit system has no permit for that spot. The two records come from separate systems and agree on the time and place."
      steps={[
        {
          id: 'report-machine',
          system: 'Your emergency system',
          kind: 'Safety report',
          title: 'Report the welding machine in the gas area',
          change: 'The machine leaves the gas area before anyone lights it',
          detail: 'A forklift carried it there at 06:38. No work permit covers that spot, and a spark can start a fire.',
          approver: 'The person in charge of that area',
          when: 'Now',
          verify: 'The machine leaves the gas area, or a permit covers it',
        },
        {
          id: 'gate-rule',
          system: 'Your gate system',
          kind: 'Gate rule',
          title: 'Add a gas area rule to vehicle passes',
          change: 'Vehicles in a gas area without a permit fall from 1 to none',
          detail: '1 of 7 vehicles entered a gas area today without a work permit.',
          approver: 'The site security manager',
          when: 'This week',
          verify: 'No vehicle enters a gas area without a work permit',
        },
      ]}
      footer="TrackLynk.AI changes nothing by itself. Each step waits for the named person to approve it."
    />,
    <IndustryReports
      key="industry"
      tag="Safety call"
      points={[
        'Placeholder: add what the industry reports on vehicles and hot-work equipment in gas areas.',
      ]}
    />,
  ],
}

const ANSWERS: Record<string, PreparedAnswer> = {
  'did a vehicle go where it should not?': vehicleGasArea,
  'is everyone safe and counted?': headCount,
  'which risky jobs lost their safety signal?': riskyJobsSignal,
  'who tests a tank before people enter?': tankTest,
}

const norm = (q: string) => q.trim().toLowerCase().replace(/\s+/g, ' ')

export function halvoraPreparedAnswer(query: string): PreparedAnswer | null {
  return ANSWERS[norm(query)] ?? null
}
