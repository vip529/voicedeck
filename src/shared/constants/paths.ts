/** Where everything lives inside the Box folder. */
export const FOLDERS = {
  forms: 'forms',
  documents: 'documents',
  tasks: 'tasks',
  results: 'results',
  state: 'state',
  history: 'history',
  completed: 'outputs/completed',
  shared: 'outputs/shared',
  verification: 'verification',
  memory: 'memory',
  readings: 'readings',
} as const

export const FILES = {
  graph: `${FOLDERS.state}/graph.json`,
  workspace: `${FOLDERS.state}/workspace.json`,
  readySet: `${FOLDERS.state}/ready-set.json`,
  aside: `${FOLDERS.state}/aside.json`,
  /** Belongs to all packages together. */
  outage: `${FOLDERS.state}/outage.json`,
  preferences: `${FOLDERS.memory}/preferences.json`,
} as const

/** What the browser saves. */
export const DOWNLOAD_NAME = 'voicedeck-filled-forms.zip'

export const EXTENSIONS = { json: '.json', pdf: '.pdf' } as const
