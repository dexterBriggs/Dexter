export type FactPlacement = 'before' | 'around' | 'after';

export type HazardCategory = 'large' | 'medium' | 'small' | 'sprinter';

export interface CampusFact {
  id: string;
  placement: FactPlacement;
  locationLabel: string;
  redactedHint: string;
  headline: string;
  detail: string;
  statHighlight: string;
  source: string;
  hazardMatch: HazardCategory;
}

export const CAMPUS_FACTS: CampusFact[] = [
  {
    id: 'dorm-battery-ban',
    placement: 'before',
    locationLabel: 'Dorm Entryway · Note 01',
    redactedHint: 'Residence hall lithium-ion storage rule',
    headline: 'No E-Scooters Inside ISU Residence Halls',
    detail:
      'The ISU Department of Residence strictly prohibits using, storing, and charging lithium-ion micromobility devices—including e-scooters and e-bikes—inside all campus residence halls and university apartments, except for approved disability accommodations.',
    statHighlight: 'Zero indoor dorm charging',
    source: 'ISU Department of Residence Policy',
    hazardMatch: 'large',
  },
  {
    id: 'indoor-building-ban',
    placement: 'before',
    locationLabel: 'Parks Library · Note 02',
    redactedHint: 'Academic building & union access policy',
    headline: 'Prohibited Inside Parks Library & Memorial Union',
    detail:
      'Under Iowa Board of Regents-aligned campus building policies, personal electric scooters cannot be brought inside academic buildings, libraries, or administrative spaces due to fire safety and egress regulations.',
    statHighlight: 'Outdoor bike racks only',
    source: 'Iowa State University & Board of Regents Guidelines',
    hazardMatch: 'medium',
  },
  {
    id: 'pedestrian-priority',
    placement: 'before',
    locationLabel: 'Campanile Plaza · Note 03',
    redactedHint: 'Central Campus class-change right-of-way',
    headline: 'Pedestrians Always Hold Right-of-Way',
    detail:
      'Across high-density Central Campus walkways during class changes, pedestrians always have priority. Riders are expected to match foot-traffic speed, announce passes ("On your left"), or dismount and walk through crowded plazas.',
    statHighlight: '100% pedestrian priority',
    source: 'ISU Campus Mobility & Safety Standards',
    hazardMatch: 'small',
  },
  {
    id: 'sidewalk-vs-road',
    placement: 'around',
    locationLabel: 'North Margin · IIHS Finding',
    redactedHint: 'Where most scooter crashes actually happen',
    headline: 'Most E-Scooter Injuries Occur on Sidewalks',
    detail:
      'Research from the Insurance Institute for Highway Safety (IIHS) shows that a majority of e-scooter injuries happen on sidewalks rather than roadways, as riders dodge cars and shift collision risk onto walking pedestrians and narrow curbs.',
    statHighlight: 'Majority occur on sidewalks',
    source: 'Insurance Institute for Highway Safety (IIHS)',
    hazardMatch: 'small',
  },
  {
    id: 'silent-speed-gap',
    placement: 'around',
    locationLabel: 'East Margin · Velocity Data',
    redactedHint: 'Silent approach speed on campus paths',
    headline: '15–20 MPH with Almost Zero Acoustic Warning',
    detail:
      'Electric scooters silently reach 15 to 20 mph along campus walkways. Without a bell or verbal callout, walking students around dining halls and unions have minimal reaction time before a near-miss or collision.',
    statHighlight: '15–20 mph silent approach',
    source: 'Campus Micromobility Safety Research',
    hazardMatch: 'sprinter',
  },
  {
    id: 'orthopedic-trauma',
    placement: 'around',
    locationLabel: 'South Margin · CPSC Trauma',
    redactedHint: 'Primary injury pattern in emergency rooms',
    headline: 'Over 50% of ER E-Scooter Injuries Are Fractures',
    detail:
      'Emergency department reviews show orthopedic extremity trauma—especially broken wrists, arms, and ankles—accounts for more than half of documented e-scooter ER presentations, with roughly 15% of crash victims requiring surgery.',
    statHighlight: '>50% fractures · ~15% surgical',
    source: 'U.S. CPSC & Trauma Center Surveillance',
    hazardMatch: 'medium',
  },
  {
    id: 'helmet-compliance',
    placement: 'around',
    locationLabel: 'West Margin · Helmet Gap',
    redactedHint: 'Head injury share vs. rider helmet usage',
    headline: 'Low Helmet Use Drives 15–20% Head Trauma Share',
    detail:
      'Head, concussion, and facial injuries represent 15% to 20% of emergency visits from e-scooter crashes, compounded by observational studies showing helmet compliance on shared campus fleets sits below 10% to 20%.',
    statHighlight: '15–20% head trauma · <20% helmets',
    source: 'NIH Public Health & Trauma Surveillance',
    hazardMatch: 'sprinter',
  },
  {
    id: 'student-athlete-rate',
    placement: 'around',
    locationLabel: 'Corner Stake · NCAA Study',
    redactedHint: 'College scooter adoption & injury incidence',
    headline: '71% Usage & 18.2% Injury Rate Among Student-Athletes',
    detail:
      'An NIH-indexed study of NCAA Division I student-athletes found that 71% reported current or prior e-scooter use, and 18.2% of riders experienced a scooter-related injury—highlighting how common campus collisions are.',
    statHighlight: '71% use · 18.2% injured',
    source: 'NIH / NCAA Division I Injury Study',
    hazardMatch: 'large',
  },
  {
    id: 'bike-rack-impound',
    placement: 'around',
    locationLabel: 'Curtiss Walk · Parking Code',
    redactedHint: 'Why blocking ramps leads to impoundment',
    headline: 'Never Lock Scooters to Railings or ADA Ramps',
    detail:
      'ISU Transportation Services requires e-scooters to be locked strictly to designated outdoor bike racks. Devices chained to handrails, emergency exits, benches, or ADA accessibility ramps risk removal and impoundment.',
    statHighlight: 'Racks only · ADA clear',
    source: 'ISU Transportation Services',
    hazardMatch: 'large',
  },
  {
    id: 'speed-throttling',
    placement: 'after',
    locationLabel: 'Quad Blueprint · Speed Physics',
    redactedHint: 'Why slower plaza speeds cut severe injuries',
    headline: 'Dropping from 25 to 15 km/h Sharply Cuts Head Impact',
    detail:
      'Traffic safety institutes confirm that lowering e-scooter travel speed from ~15.5 mph (25 km/h) down to ~9 mph (15 km/h) drastically reduces kinetic impact severity for both riders and struck pedestrians, motivating campus geofence slow zones.',
    statHighlight: '9 mph target in dense zones',
    source: 'European & US Traffic Safety Institutes',
    hazardMatch: 'sprinter',
  },
];

export function getFactsForHazard(hazard: HazardCategory): CampusFact[] {
  const matched = CAMPUS_FACTS.filter((f) => f.hazardMatch === hazard);
  if (matched.length >= 2) return matched;
  const fallback = CAMPUS_FACTS.filter((f) => f.hazardMatch !== hazard);
  return [...matched, ...fallback].slice(0, 3);
}
