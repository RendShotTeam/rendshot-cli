import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'

const mockListTemplates = vi.fn()
const mockGetTemplate = vi.fn()

vi.mock('@rendshot/sdk', () => ({
  RendshotClient: vi.fn().mockImplementation(() => ({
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
  const mod = await import('../commands/template.js')
  templateCommand = mod.templateCommand
})

afterEach(() => {
  vi.clearAllMocks()
})

describe('template list', () => {
  it('prints template summaries', async () => {
    mockListTemplates.mockResolvedValue({
      templates: [
        {
          id: 'tpl_abc',
          name: 'Social Card',
          width: 1200,
          height: 630,
          variables: [
            { key: 'title', type: 'text', label: 'Title', default: 'Hello' },
          ],
        },
      ],
      nextCursor: null,
    })

    const logSpy = vi.spyOn(console, 'log').mockImplementation(() => {})

    const listCmd = templateCommand.commands.find((c) => c.name() === 'list')!
    await listCmd.parseAsync([], { from: 'user' })

    expect(mockListTemplates).toHaveBeenCalledWith({
      platform: undefined,
      category: undefined,
      q: undefined,
      limit: undefined,
      cursor: undefined,
    })
    expect(logSpy).toHaveBeenCalledWith(expect.stringContaining('tpl_abc'))
    expect(logSpy).toHaveBeenCalledWith(expect.stringContaining('Social Card'))

    logSpy.mockRestore()
  })

  it('prints "No templates found" for empty result', async () => {
    mockListTemplates.mockResolvedValue({ templates: [], nextCursor: null })

    const logSpy = vi.spyOn(console, 'log').mockImplementation(() => {})

    const listCmd = templateCommand.commands.find((c) => c.name() === 'list')!
    await listCmd.parseAsync([], { from: 'user' })

    expect(logSpy).toHaveBeenCalledWith('No templates found.')

    logSpy.mockRestore()
  })
})

describe('template info', () => {
  it('prints template details with variables and usage hint', async () => {
    mockGetTemplate.mockResolvedValue({
      id: 'tpl_abc',
      name: 'Social Card',
      description: 'A social card',
      platform: 'twitter',
      category: 'social',
      tags: ['social'],
      width: 1200,
      height: 630,
      variables: [
        { key: 'title', type: 'text', label: 'Title', default: 'Hello' },
        { key: 'bgColor', type: 'color', label: 'Background', default: '#fff' },
      ],
      author: { name: 'Jane' },
      createdAt: '2026-03-01',
      publishedAt: '2026-03-15',
    })

    const logSpy = vi.spyOn(console, 'log').mockImplementation(() => {})

    const infoCmd = templateCommand.commands.find((c) => c.name() === 'info')!
    await infoCmd.parseAsync(['tpl_abc'], { from: 'user' })

    expect(mockGetTemplate).toHaveBeenCalledWith('tpl_abc')

    const output = logSpy.mock.calls.map((c) => c[0]).join('\n')
    expect(output).toContain('tpl_abc')
    expect(output).toContain('Social Card')
    expect(output).toContain('title (text)')
    expect(output).toContain('bgColor (color)')
    expect(output).toContain('rendshot generate --template tpl_abc')

    logSpy.mockRestore()
  })
})
