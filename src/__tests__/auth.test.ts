import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { mkdtempSync, rmSync, readFileSync, mkdirSync } from 'fs'
import { join } from 'path'
import { tmpdir } from 'os'

let tmpDir: string

vi.mock('os', async (importOriginal) => {
  const actual = await importOriginal<typeof import('os')>()
  return {
    ...actual,
    homedir: () => tmpDir,
  }
})

// We mock readline to simulate user input for the interactive prompt
vi.mock('readline', () => ({
  createInterface: vi.fn(),
}))

let authCommand: typeof import('../commands/auth.js').authCommand
let promptApiKey: typeof import('../commands/auth.js').promptApiKey
let createInterfaceMock: ReturnType<typeof vi.fn>

beforeEach(async () => {
  tmpDir = mkdtempSync(join(tmpdir(), 'rendshot-auth-test-'))
  vi.resetModules()

  const readlineMod = await import('readline')
  createInterfaceMock = readlineMod.createInterface as ReturnType<typeof vi.fn>

  const mod = await import('../commands/auth.js')
  authCommand = mod.authCommand
  promptApiKey = mod.promptApiKey
})

afterEach(() => {
  rmSync(tmpDir, { recursive: true, force: true })
  vi.restoreAllMocks()
})

describe('promptApiKey', () => {
  it('resolves with trimmed user input', async () => {
    let questionCallback: (answer: string) => void
    createInterfaceMock.mockReturnValue({
      question: (_prompt: string, cb: (answer: string) => void) => {
        questionCallback = cb
      },
      close: vi.fn(),
      on: vi.fn(),
    })

    const promise = promptApiKey()
    // Simulate user typing the key
    questionCallback!('  rs_live_abc123  ')

    const result = await promise
    expect(result).toBe('rs_live_abc123')
  })

  it('rejects when readline emits close event (Ctrl+C)', async () => {
    let closeHandler: () => void
    createInterfaceMock.mockReturnValue({
      question: vi.fn(),
      close: vi.fn(),
      on: (event: string, handler: () => void) => {
        if (event === 'close') {
          closeHandler = handler
        }
      },
    })

    const promise = promptApiKey()
    // Simulate Ctrl+C
    closeHandler!()

    await expect(promise).rejects.toThrow('Prompt cancelled')
  })
})

describe('auth login command', () => {
  it('saves a valid rs_live_ key to config', async () => {
    createInterfaceMock.mockReturnValue({
      question: (_prompt: string, cb: (answer: string) => void) => {
        cb('rs_live_test123')
      },
      close: vi.fn(),
      on: vi.fn(),
    })

    const logSpy = vi.spyOn(console, 'log').mockImplementation(() => {})

    // Find and invoke the login sub-command action
    const loginCmd = authCommand.commands.find((c) => c.name() === 'login')!
    await loginCmd.parseAsync([], { from: 'user' })

    expect(logSpy).toHaveBeenCalledWith(expect.stringContaining('API Key saved'))

    // Verify config file was written
    const configFile = join(tmpDir, '.rendshot', 'config.json')
    const config = JSON.parse(readFileSync(configFile, 'utf-8'))
    expect(config.apiKey).toBe('rs_live_test123')

    logSpy.mockRestore()
  })

  it('rejects keys that do not start with rs_live_', async () => {
    createInterfaceMock.mockReturnValue({
      question: (_prompt: string, cb: (answer: string) => void) => {
        cb('sk_invalid_key')
      },
      close: vi.fn(),
      on: vi.fn(),
    })

    const exitSpy = vi.spyOn(process, 'exit').mockImplementation((() => {}) as any)
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {})

    const loginCmd = authCommand.commands.find((c) => c.name() === 'login')!
    await loginCmd.parseAsync([], { from: 'user' })

    expect(exitSpy).toHaveBeenCalledWith(1)
    expect(errorSpy).toHaveBeenCalledWith(expect.stringContaining('Invalid API key format'))

    exitSpy.mockRestore()
    errorSpy.mockRestore()
  })

  it('rejects empty input', async () => {
    createInterfaceMock.mockReturnValue({
      question: (_prompt: string, cb: (answer: string) => void) => {
        cb('')
      },
      close: vi.fn(),
      on: vi.fn(),
    })

    const exitSpy = vi.spyOn(process, 'exit').mockImplementation((() => {}) as any)
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {})

    const loginCmd = authCommand.commands.find((c) => c.name() === 'login')!
    await loginCmd.parseAsync([], { from: 'user' })

    expect(exitSpy).toHaveBeenCalledWith(1)
    expect(errorSpy).toHaveBeenCalledWith(expect.stringContaining('No API key entered'))

    exitSpy.mockRestore()
    errorSpy.mockRestore()
  })

  it('exits with code 130 on Ctrl+C cancellation', async () => {
    let closeHandler: () => void
    createInterfaceMock.mockReturnValue({
      question: vi.fn(),
      close: vi.fn(),
      on: (event: string, handler: () => void) => {
        if (event === 'close') {
          // Immediately trigger close to simulate Ctrl+C
          closeHandler = handler
          setTimeout(() => closeHandler(), 0)
        }
      },
    })

    const exitSpy = vi.spyOn(process, 'exit').mockImplementation((() => {}) as any)
    const logSpy = vi.spyOn(console, 'log').mockImplementation(() => {})

    const loginCmd = authCommand.commands.find((c) => c.name() === 'login')!
    await loginCmd.parseAsync([], { from: 'user' })

    expect(exitSpy).toHaveBeenCalledWith(130)
    expect(logSpy).toHaveBeenCalledWith(expect.stringContaining('cancelled'))

    exitSpy.mockRestore()
    logSpy.mockRestore()
  })
})

describe('auth status command', () => {
  it('shows not authenticated message with updated command hint', async () => {
    const logSpy = vi.spyOn(console, 'log').mockImplementation(() => {})

    const statusCmd = authCommand.commands.find((c) => c.name() === 'status')!
    await statusCmd.parseAsync([], { from: 'user' })

    expect(logSpy).toHaveBeenCalledWith(expect.stringContaining('rendshot auth login'))
    // Should NOT include the old <api-key> argument syntax
    const msg = logSpy.mock.calls[0][0] as string
    expect(msg).not.toContain('<api-key>')

    logSpy.mockRestore()
  })
})
