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
} as const

export const FILES = {
  graph: `${FOLDERS.state}/graph.json`,
  workspace: `${FOLDERS.state}/workspace.json`,
  aside: `${FOLDERS.state}/aside.json`,
  preferences: `${FOLDERS.memory}/preferences.json`,
} as const

export const EXTENSIONS = { json: '.json', pdf: '.pdf' } as const
