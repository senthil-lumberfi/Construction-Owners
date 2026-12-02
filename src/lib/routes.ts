/** Public route builders (spec §4a). Client-safe. */
export const routes = {
  home: () => '/',
  events: (q?: string) => (q ? `/events?q=${encodeURIComponent(q)}` : '/events'),
  event: (slug: string) => `/events/${slug}`,
  segment: (slug: string) => `/segments/${slug}`,
  region: (slug: string) => `/states/${slug}`,
  city: (slug: string) => `/cities/${slug}`,
  month: (slug: string) => `/months/${slug}`,
  guide: (slug: string) => `/guides/${slug}`,
  calendar: () => '/calendar',
  myEvents: () => '/my-events',
}
