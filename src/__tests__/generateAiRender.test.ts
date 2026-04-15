import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'

const mockAiRender = vi.fn()
const mockCreateTemplate = vi.fn()
const mockRenderImage = vi.fn()

vi.mock('@rendshot/sdk', () => ({
  RendshotClient: vi.fn().mockImplementation(() => ({
    aiRender: mockAiRender,
    createTemplate: mockCreateTemplate,
    renderImage: mockRenderImage,
  })),
}))

vi.mock('../config.js', () => ({
  getApiKey: () => 'rs_live_testkey',
  getApiUrl: () => 'https://api.test.com',
}))

const mockAiRenderResult = {
  imageId: 'img_abc',
  url: 'https://assets.rendshot.ai/img_abc.png',
  width: 1080,
  height: 1080,
  format: 'png',
  size: 204800,
  createdAt: '2026-04-09T00:00:00Z',
  html: '<div style="background:#6B8F5E;width:1080px;height:1080px"><h1>{{title}}</h1></div>',
  variables: [{ key: 'title', type: 'text', label: 'Title', default: 'Hello' }],
}

let generateCommand: typeof import('../commands/generate.js').generateCommand

beforeEach(async () => {
  vi.resetModules()
  // Re-apply mocks after resetModules
  vi.mock('@rendshot/sdk', () => ({
    RendshotClient: vi.fn().mockImplementation(() => ({
      aiRender: mockAiRender,
      createTemplate: mockCreateTemplate,
      renderImage: mockRenderImage,
    })),
  }))
  vi.mock('../config.js', () => ({
    getApiKey: () => 'rs_live_testkey',
    getApiUrl: () => 'https://api.test.com',
  }))
  const mod = await import('../commands/generate.js')
  generateCommand = mod.generateCommand
})

afterEach(() => {
  vi.clearAllMocks()
})

describe('generate --prompt (AI render mode)', () => {
  it('calls aiRender when --prompt is provided', async () => {
    mockAiRender.mockResolvedValue(mockAiRenderResult)
    const logSpy = vi.spyOn(console, 'log').mockImplementation(() => {})

    await generateCommand.parseAsync([
      '--prompt', 'Make a cover',
      '--platform', 'xiaohongshu',
    ], { from: 'user' })

    expect(mockAiRender).toHaveBeenCalledWith(
      expect.objectContaining({
        prompt: 'Make a cover',
        platform: 'xiaohongshu',
      }),
    )
    expect(mockRenderImage).not.toHaveBeenCalled()

    logSpy.mockRestore()
  })

  it('calls createTemplate when --save-as-template is provided', async () => {
    mockAiRender.mockResolvedValue(mockAiRenderResult)
    mockCreateTemplate.mockResolvedValue({
      id: 'tpl_xyz',
      name: 'My Template',
      status: 'draft',
      visibility: 'private',
      platform: 'xiaohongshu',
      width: 1080,
      height: 1080,
      createdAt: '2026-04-09T00:00:00Z',
    })
    const logSpy = vi.spyOn(console, 'log').mockImplementation(() => {})

    await generateCommand.parseAsync([
      '--prompt', 'test',
      '--save-as-template', 'My Template',
    ], { from: 'user' })

    expect(mockAiRender).toHaveBeenCalled()
    expect(mockCreateTemplate).toHaveBeenCalledWith(
      expect.objectContaining({
        name: 'My Template',
        html: mockAiRenderResult.html,
        variables: mockAiRenderResult.variables,
      }),
    )

    logSpy.mockRestore()
  })

  it('exits with error when --prompt combined with --html', async () => {
    const exitSpy = vi.spyOn(process, 'exit').mockImplementation((() => {
      throw new Error('exit')
    }) as any)
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {})

    await expect(
      generateCommand.parseAsync([
        '--prompt', 'test',
        '--html', '<div>test</div>',
      ], { from: 'user' }),
    ).rejects.toThrow('exit')

    expect(errorSpy).toHaveBeenCalledWith(
      expect.stringMatching(/cannot be used with/),
    )

    exitSpy.mockRestore()
    errorSpy.mockRestore()
  })
})
