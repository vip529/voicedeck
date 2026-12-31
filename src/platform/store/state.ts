import { FILES } from '../../shared/constants/paths.ts'
import { type Graph, GraphSchema, type Workspace, WorkspaceSchema } from '../../shared/contracts/document.ts'
import { readJson } from './json.ts'
import type { FileStore } from './types.ts'

export const EMPTY_GRAPH: Graph = { sources: [], forms: [], facts: [], fields: [] }
export const EMPTY_WORKSPACE: Workspace = { revision: 0, values: {}, facts: {}, status: {}, undo: [], redo: [] }

export const loadGraph = async (store: FileStore): Promise<Graph> =>
  (await readJson(store, FILES.graph, GraphSchema)) ?? structuredClone(EMPTY_GRAPH)

export const loadWorkspace = async (store: FileStore): Promise<Workspace> =>
  (await readJson(store, FILES.workspace, WorkspaceSchema)) ?? structuredClone(EMPTY_WORKSPACE)
