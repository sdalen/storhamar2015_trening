import { useCallback, useEffect, useState } from 'react'
import { applyRoster, ROSTER_VERSION } from './roster'
import { createSeed, GENERAL_SKILL_ID } from './seed'
import type { AppData } from './types'

const STORAGE_KEY = 'sil2015-hockey-v1'

export function isAppData(value: unknown): value is AppData {
  if (!value || typeof value !== 'object') return false
  const v = value as Partial<AppData>
  return v.version === 1 && Array.isArray(v.skills) && Array.isArray(v.players) && Array.isArray(v.trainings)
}

function load(): AppData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw) {
      const parsed: unknown = JSON.parse(raw)
      if (isAppData(parsed)) {
        // Migrering: gammelt navn på første ferdighet
        parsed.skills = parsed.skills.map((s) =>
          s.id === GENERAL_SKILL_ID && s.name === 'Generelt nivå' ? { ...s, name: 'Spillferdigheter' } : s,
        )
        if ((parsed.rosterVersion ?? 0) < ROSTER_VERSION) return applyRoster(parsed)
        return parsed
      }
    }
  } catch {
    // korrupt lagring – start på nytt
  }
  return createSeed()
}

export function useAppData() {
  const [data, setData] = useState<AppData>(load)

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data))
  }, [data])

  const update = useCallback((fn: (d: AppData) => AppData) => setData((d) => fn(d)), [])

  return [data, update, setData] as const
}
