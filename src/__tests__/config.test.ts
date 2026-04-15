import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { mkdtempSync, rmSync, existsSync, readFileSync, statSync, writeFileSync, mkdirSync } from 'fs'
import { join } from 'path'
import { tmpdir } from 'os'

// We need to control CONFIG_DIR and CONFIG_FILE paths used inside config.ts.
// The module hard-codes paths using homedir(), so we mock the 'fs' and 'os' modules.

let tmpDir: string
let configDir: string
let configFile: string

vi.mock('os', async (importOriginal) => {
  const actual = await importOriginal<typeof import('os')>()
  return {
    ...actual,
    homedir: () => tmpDir,
  }
})

// Re-import after mock is set up
let loadCliConfig: () => import('../config.js').CliConfig
let saveCliConfig: (c: import('../config.js').CliConfig) => void
let deleteCliConfig: () => void
let getApiKey: () => string
let getApiUrl: () => string

beforeEach(async () => {
  tmpDir = mkdtempSync(join(tmpdir(), 'rendshot-test-'))
  configDir = join(tmpDir, '.rendshot')
  configFile = join(configDir, 'config.json')

  // Re-import to pick up the fresh mock (vitest module isolation)
  vi.resetModules()
  const mod = await import('../config.js')
  loadCliConfig = mod.loadCliConfig
  saveCliConfig = mod.saveCliConfig
  deleteCliConfig = mod.deleteCliConfig
  getApiKey = mod.getApiKey
  getApiUrl = mod.getApiUrl
})

afterEach(() => {
  rmSync(tmpDir, { recursive: true, force: true })
  vi.restoreAllMocks()
})

describe('loadCliConfig', () => {
  it('returns empty object when config file does not exist', () => {
    const config = loadCliConfig()
    expect(config).toEqual({})
  })

  it('returns parsed config when file exists', () => {
    mkdirSync(configDir, { recursive: true })
    writeFileSync(configFile, JSON.stringify({ apiKey: 'rs_test_key', apiUrl: 'https://example.com' }))
    const config = loadCliConfig()
    expect(config.apiKey).toBe('rs_test_key')
    expect(config.apiUrl).toBe('https://example.com')
  })

  it('returns empty object when config file contains invalid JSON', () => {
    mkdirSync(configDir, { recursive: true })
    writeFileSync(configFile, 'not-valid-json')
    const config = loadCliConfig()
    expect(config).toEqual({})
  })
})

describe('saveCliConfig', () => {
  it('creates directory and file with correct permissions', () => {
    const config = { apiKey: 'rs_live_abc123', apiUrl: 'https://api.rendshot.com' }
    saveCliConfig(config)

    expect(existsSync(configDir)).toBe(true)
    expect(existsSync(configFile)).toBe(true)

    const written = JSON.parse(readFileSync(configFile, 'utf-8'))
    expect(written).toEqual(config)

    // Check file permissions: mode should be 0o600 (owner read/write only)
    const fileStat = statSync(configFile)
    expect(fileStat.mode & 0o777).toBe(0o600)
  })

  it('overwrites an existing config file', () => {
    saveCliConfig({ apiKey: 'rs_old_key' })
    saveCliConfig({ apiKey: 'rs_new_key', apiUrl: 'https://custom.api.com' })

    const written = JSON.parse(readFileSync(configFile, 'utf-8'))
    expect(written.apiKey).toBe('rs_new_key')
    expect(written.apiUrl).toBe('https://custom.api.com')
  })
})

describe('deleteCliConfig', () => {
  it('removes the config file when it exists', () => {
    saveCliConfig({ apiKey: 'rs_test' })
    expect(existsSync(configFile)).toBe(true)

    deleteCliConfig()
    expect(existsSync(configFile)).toBe(false)
  })

  it('does not throw when config file does not exist', () => {
    expect(() => deleteCliConfig()).not.toThrow()
  })
})

describe('getApiKey', () => {
  it('exits with code 1 when no API key is set', () => {
    const exitSpy = vi.spyOn(process, 'exit').mockImplementation((() => {}) as any)
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {})

    getApiKey()

    expect(exitSpy).toHaveBeenCalledWith(1)
    expect(errorSpy).toHaveBeenCalledWith(expect.stringContaining('Not authenticated'))

    exitSpy.mockRestore()
    errorSpy.mockRestore()
  })

  it('returns the API key when it is set in config', () => {
    saveCliConfig({ apiKey: 'rs_live_mykey123' })
    const key = getApiKey()
    expect(key).toBe('rs_live_mykey123')
  })
})

describe('getApiUrl', () => {
  it('returns the default URL when apiUrl is not configured', () => {
    const url = getApiUrl()
    expect(url).toBe('https://api.rendshot.ai')
  })

  it('returns the configured apiUrl when set', () => {
    saveCliConfig({ apiKey: 'rs_test', apiUrl: 'https://self-hosted.example.com' })
    const url = getApiUrl()
    expect(url).toBe('https://self-hosted.example.com')
  })
})
