import { Command } from 'commander'
import { createWriteStream } from 'fs'
import { pipeline } from 'stream/promises'
import { Readable } from 'stream'
import { getApiKey, getApiUrl } from '../config.js'
import { RendshotClient } from '@rendshot/sdk'

export const screenshotCommand = new Command('screenshot')
  .description('Take a screenshot of a URL')
  .argument('<url>', 'URL to screenshot')
  .option('-w, --width <n>', 'Width in pixels', parseInt)
  .option('-h, --height <n>', 'Height in pixels', parseInt)
  .option('--format <fmt>', 'Output format (png, jpg)')
  .option('--quality <n>', 'Quality 1-100', parseInt)
  .option('--full-page', 'Capture full page')
  .option('--device-scale <n>', 'Device scale (1, 2, 3)', parseInt)
  .option('--timeout <ms>', 'Timeout in ms', parseInt)
  .option('--json', 'Output full JSON response')
  .option('--save <path>', 'Save image to local file')
  .action(async (url: string, opts) => {
    try {
      const client = new RendshotClient({ apiKey: getApiKey(), baseUrl: getApiUrl() })
      const params: Record<string, unknown> = { url }
      if (opts.width) params.width = opts.width
      if (opts.height) params.height = opts.height
      if (opts.format) params.format = opts.format
      if (opts.quality) params.quality = opts.quality
      if (opts.fullPage) params.fullPage = true
      if (opts.deviceScale) params.deviceScale = opts.deviceScale
      if (opts.timeout) params.timeout = opts.timeout

      const result = await client.screenshotUrl(params as any)

      if (opts.save) {
        const res = await fetch(result.url)
        if (!res.ok || !res.body) throw new Error('Failed to download image')
        await pipeline(Readable.fromWeb(res.body as any), createWriteStream(opts.save))
        console.log(`Saved to ${opts.save}`)
      } else if (opts.json) {
        console.log(JSON.stringify(result))
      } else {
        console.log(result.url)
      }
    } catch (err: any) {
      console.error(`Error: ${err.message}`)
      process.exit(err.status >= 500 ? 2 : 1)
    }
  })
