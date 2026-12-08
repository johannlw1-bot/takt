export const en = {
  'app.name': 'takt',
  'app.tagline': 'Your journeys on the globe',
  'trips.empty': 'No trips yet',
  'language.switch': 'Deutsch',
  'sheet.title': 'Your trips',
  'sheet.trips': 'trips',
  'sheet.expand': 'Show all trips',
  'sheet.collapse': 'Collapse trip list',
  'ticket.distance': 'Distance',
  'ticket.duration': 'Duration',
  'mode.long-distance': 'Long-distance train',
  'mode.regional': 'Regional train',
  'mode.metro': 'S-Bahn / Metro',
  'mode.tram': 'Tram',
  'mode.bus': 'Bus',
  'mode.ferry': 'Ferry',
  'mode.cable-car': 'Cable car',
} as const

export type TranslationKey = keyof typeof en
