import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import * as os from 'node:os'
import * as path from 'node:path'
import * as fsp from 'node:fs/promises'

const mockCreateTemplate = vi.fn()
const mockListTemplates = vi.fn()
const mockGetTemplate = vi.fn()

vi.mock('@rendshot/sdk', () => ({
  RendshotClient: vi.fn().mockImplementation(() => ({
    createTemplate: mockCreateTemplate,
    listTemplates: mockListTemplates,
    getTemplate: mockGetTemplate,
  })),
}))

vi.mock('../config.js', () => ({
  getApiKey: () => 'rs_live_testkey',
  getApiUrl: () => 'https://api.test.com',
}))

let templateCommand: typeof import('../commands/template.js').templateCommand

beforeEach(async () => {
  vi.resetModules()
  vi.mock('@rendshot/sdk', () => ({
    RendshotClient: vi.fn().mockImplementation(() => ({
      createTemplate: mockCreateTemplate,
      listTemplates: mockListTemplates,
      getTemplate: mockGetTemplate,
    })),
  }))
  vi.mock('../config.js', () => ({
    getApiKey: () => 'rs_live_testkey',
    getApiUrl: () => 'https://api.test.com',
  }))
  const mod = await import('../commands/template.js')
  templateCommand = mod.templateCommand
})

afterEach(() => {
  vi.clearAllMocks()
})

describe('template create', () => {
  it('creates a template from inline --html', async () => {
    mockCreateTemplate.mockResolvedValue({
      id: 'tpl_inline',
      name: 'Inline',
      status: 'draft',
      visibility: 'private',
      platform: 'custom',
      width: 1200,
      height: 630,
      createdAt: '2026-04-09T00:00:00Z',
    })

    const logSpy = vi.spyOn(console, 'log').mockImplementation(() => {})

    const createCmd = templateCommand.commands.find((c) => c.name() === 'create')!
    await createCmd.parseAsync(['--html', '<div>{{t}}</div>', '--name', 'Inline'], { from: 'user' })

    expect(mockCreateTemplate).toHaveBeenCalledWith(
      expect.objectContaining({
        name: 'Inline',
        html: '<div>{{t}}</div>',
      }),
    )

    logSpy.mockRestore()
  })

  it('creates a template from --from-result JSON file', async () => {
    const tmpDir = await fsp.mkdtemp(path.join(os.tmpdir(), 'rendshot-test-'))
    const resultFile = path.join(tmpDir, 'result.json')
    const aiResult = {
      html: '<div>{{title}}</div>',
      variables: [{ key: 'title', type: 'text', label: 'Title', default: 'Hello' }],
    }
    await fsp.writeFile(resultFile, JSON.stringify(aiResult), 'utf8')

    try {
      mockCreateTemplate.mockResolvedValue({
        id: 'tpl_from_result',
        name: 'FromResult',
        status: 'draft',
        visibility: 'private',
        platform: 'custom',
        width: 1200,
        height: 630,
        createdAt: '2026-04-09T00:00:00Z',
      })

      const logSpy = vi.spyOn(console, 'log').mockImplementation(() => {})

      const createCmd = templateCommand.commands.find((c) => c.name() === 'create')!
      await createCmd.parseAsync(['--from-result', resultFile, '--name', 'FromResult'], { from: 'user' })

      expect(mockCreateTemplate).toHaveBeenCalledWith(
        expect.objectContaining({
          name: 'FromResult',
          html: '<div>{{title}}</div>',
          variables: [{ key: 'title', type: 'text', label: 'Title', default: 'Hello' }],
        }),
      )

      logSpy.mockRestore()
    } finally {
      await fsp.rm(tmpDir, { recursive: true, force: true })
    }
  })

  it('errors on multiple source flags (--html + --from-result)', async () => {
    const exitSpy = vi.spyOn(process, 'exit').mockImplementation((() => {
      throw new Error('exit')
    }) as any)
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {})

    const createCmd = templateCommand.commands.find((c) => c.name() === 'create')!
    await expect(
      createCmd.parseAsync(['--html', '<div/>', '--from-result', 'result.json', '--name', 'Bad'], { from: 'user' }),
    ).rejects.toThrow('exit')

    expect(errorSpy).toHaveBeenCalledWith(
      expect.stringMatching(/exactly one of/),
    )

    exitSpy.mockRestore()
    errorSpy.mockRestore()
  })
})
