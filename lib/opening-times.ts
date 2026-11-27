/**
 * Mandir Darshan Timings shown on the homepage.
 * Stored on the home document (cms_home/home) as `opening_times`.
 */

export interface OpeningTime {
  label: string
  value: string
}

export interface OpeningTimesSection {
  title: string
  timings: OpeningTime[]
}

export interface OpeningTimes {
  sections: OpeningTimesSection[]
  note: string
}

/** Shown until timings are saved from the admin. */
export const DEFAULT_OPENING_TIMES: OpeningTimes = {
  sections: [
    {
      title: 'Weekdays (Mon-Fri)',
      timings: [
        { label: 'Morning Darshan', value: '7:00 AM - 10:30 AM' },
        { label: 'Evening Darshan', value: '4:00 PM - 8:00 PM' },
        { label: 'Morning Aarti', value: '9:30 AM' },
        { label: 'Evening Aarti', value: '7:00 PM' },
        { label: 'Morning Sabha', value: '9:00 AM - 10:30 AM' },
        { label: 'Evening Sabha', value: '7:00 PM - 8:30 PM' },
      ],
    },
    {
      title: 'Weekend (Sat-Sun)',
      timings: [
        { label: 'Morning Darshan', value: '7:00 AM - 11:00 AM' },
        { label: 'Evening Darshan', value: '4:00 PM - 8:00 PM' },
        { label: 'Morning Aarti', value: '9:00 AM' },
        { label: 'Evening Aarti', value: '6:00 PM' },
        { label: 'Morning Sabha', value: '9:00 AM - 10:30 AM' },
        { label: 'Evening Sabha', value: '6:00 PM - 7:30 PM' },
      ],
    },
  ],
  note: 'On festival/bank holidays times may vary.',
}

/** Deep copy, so editing a form never mutates the defaults. */
export function cloneOpeningTimes(times: OpeningTimes): OpeningTimes {
  return {
    sections: times.sections.map((s) => ({
      title: s.title,
      timings: s.timings.map((t) => ({ label: t.label, value: t.value })),
    })),
    note: times.note,
  }
}

const str = (v: unknown) => (typeof v === 'string' ? v.trim() : '')

/**
 * Read `opening_times` from Firestore, dropping blank rows.
 * Returns null when nothing usable is stored, so callers can fall back to the defaults.
 */
export function normalizeOpeningTimes(raw: unknown): OpeningTimes | null {
  if (!raw || typeof raw !== 'object') return null
  const r = raw as { sections?: unknown; note?: unknown }
  if (!Array.isArray(r.sections)) return null

  const sections = r.sections
    .map((s): OpeningTimesSection => {
      const sec = (s ?? {}) as { title?: unknown; timings?: unknown }
      const timings = Array.isArray(sec.timings)
        ? sec.timings
            .map((t) => {
              const row = (t ?? {}) as { label?: unknown; value?: unknown }
              return { label: str(row.label), value: str(row.value) }
            })
            .filter((t) => t.label || t.value)
        : []
      return { title: str(sec.title), timings }
    })
    .filter((s) => s.title || s.timings.length)

  if (!sections.length) return null
  return { sections, note: str(r.note) }
}
