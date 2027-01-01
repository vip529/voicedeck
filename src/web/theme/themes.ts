/** Every colour in the interface. To add a theme, add one entry here and name it in VITE_THEME. */
type Theme = {
  desk: string
  sheet: string
  ink: string
  quiet: string
  faint: string
  line: string
  active: string
  activeWash: string
  onActive: string
  /** The one panel that calls for attention, from its near corner to its far one. */
  stage: string
  stageFar: string
  onStage: string
  unsure: string
  unsureWash: string
  sure: string
  shadow: string
}

const morning: Theme = {
  desk: '#f5f2ec',
  sheet: '#ffffff',
  ink: '#25272c',
  quiet: '#666871',
  faint: '#a9a8a6',
  line: '#dedad1',
  active: '#3557d6',
  activeWash: '#e4e9fb',
  onActive: '#ffffff',
  stage: '#1c2a6b',
  stageFar: '#3f5fdd',
  onStage: '#ffffff',
  unsure: '#a8640a',
  unsureWash: '#fbeccd',
  sure: '#3a7552',
  shadow: '40 36 28',
}

const night: Theme = {
  desk: '#1d1e21',
  sheet: '#ffffff',
  ink: '#eceae5',
  quiet: '#a3a4aa',
  faint: '#6b6c72',
  line: '#35363b',
  active: '#8aa1ff',
  activeWash: '#dfe5fd',
  onActive: '#16171a',
  stage: '#26306a',
  stageFar: '#4358bd',
  onStage: '#ffffff',
  unsure: '#e3a243',
  unsureWash: '#fbeccd',
  sure: '#7dbb95',
  shadow: '0 0 0',
}

export const THEMES = { morning, night } as const satisfies Record<string, Theme>
export type ThemeName = keyof typeof THEMES

const DEFAULT_THEME: ThemeName = 'morning'

const isTheme = (name: unknown): name is ThemeName => typeof name === 'string' && Object.hasOwn(THEMES, name)

export const applyTheme = (wanted: unknown): void => {
  const theme = THEMES[isTheme(wanted) ? wanted : DEFAULT_THEME]
  for (const [name, value] of Object.entries(theme)) document.documentElement.style.setProperty(`--${name}`, value)
}
