import { readFileSync, writeFileSync, mkdirSync, existsSync, unlinkSync, chmodSync } from 'fs'
import { join } from 'path'
import { homedir } from 'os'

const CONFIG_DIR = join(homedir(), '.rendshot')
const CONFIG_FILE = join(CONFIG_DIR, 'config.json')

export interface CliConfig {
  apiKey?: string
  apiUrl?: string
  defaultFormat?: string
  defaultWidth?: number
  defaultHeight?: number
}

export function loadCliConfig(): CliConfig {
  try {
    return JSON.parse(readFileSync(CONFIG_FILE, 'utf-8'))
  } catch {
    return {}
  }
}

export function saveCliConfig(config: CliConfig): void {
  mkdirSync(CONFIG_DIR, { recursive: true, mode: 0o700 })
  writeFileSync(CONFIG_FILE, JSON.stringify(config, null, 2))
  chmodSync(CONFIG_FILE, 0o600)
}

export function deleteCliConfig(): void {
  if (existsSync(CONFIG_FILE)) {
    unlinkSync(CONFIG_FILE)
  }
}

export function getApiKey(): string {
  const config = loadCliConfig()
  if (!config.apiKey) {
    console.error('Error: Not authenticated. Run "rendshot auth login" first.')
    process.exit(1)
  }
  return config.apiKey
}

export function getApiUrl(): string {
  const config = loadCliConfig()
  return config.apiUrl || 'https://api.rendshot.ai'
}
