/**
 * `GROUPS` from design/reference-ui.html merged with the `--c-{key}` CSS colors.
 * Order is the reference order (home grid, calendar rows, footer, filters).
 */
import type { ReferenceSegment } from './types'

export const SEGMENTS: ReferenceSegment[] = [
  {
    key: 'general',
    label: 'General contracting',
    desc: 'Association conventions and builder shows where general contractors and their leadership teams meet.',
    color: '#13233A',
  },
  {
    key: 'electrical',
    label: 'Electrical & energy',
    desc: 'Conventions and trade shows for electrical, low-voltage and solar contractors, union and merit shop.',
    color: '#F2B544',
    light: true,
  },
  {
    key: 'mechanical',
    label: 'Mechanical & plumbing',
    desc: 'HVAC, plumbing, sheet metal and mechanical contractor events, from the AHR Expo to association conventions.',
    color: '#1C6C75',
  },
  {
    key: 'concrete',
    label: 'Concrete & masonry',
    desc: 'The shows where self-perform concrete and masonry contractors see equipment and meet their peers.',
    color: '#5F6E80',
  },
  {
    key: 'roofing',
    label: 'Roofing & exteriors',
    desc: 'National and regional roofing shows across the US and Canada.',
    color: '#A9442A',
  },
  {
    key: 'civil',
    label: 'Civil & site work',
    desc: 'Utility, demolition, paving, fencing and heavy-equipment events for site and civil contractors.',
    color: '#7E6240',
  },
  {
    key: 'interiors',
    label: 'Interiors & finishes',
    desc: 'Painting, drywall, flooring, tile and glazing events for finish contractors.',
    color: '#62498A',
  },
  {
    key: 'fire',
    label: 'Fire protection',
    desc: 'Fire sprinkler and life safety conferences for fire protection contractors.',
    color: '#C2382B',
  },
  {
    key: 'finance',
    label: 'Finance, payroll & ERP',
    desc: 'Where construction CFOs, controllers and payroll teams go to learn, plus the major ERP user conferences.',
    color: '#2D6A4F',
  },
]
