import { join } from 'node:path'
import type { Config } from '../config.ts'
import { findConnector } from '../gateway.ts'
import { createBoxStore } from './box.ts'
import { createDiskStore } from './disk.ts'
import type { FileStore } from './types.ts'

const BUILDERS: Record<Config['STORE'], (config: Config) => Promise<FileStore>> = {
  box: async (config) => createBoxStore(await findConnector(config, 'box'), config.STORE_ROOT),
  disk: async (config) => createDiskStore(join(config.DISK_ROOT, config.STORE_ROOT)),
}

export const createStore = (config: Config): Promise<FileStore> => BUILDERS[config.STORE](config)
