import { Command } from 'commander'
import { readFileSync, createWriteStream } from 'fs'
import { pipeline } from 'stream/promises'
import { Readable } from 'stream'
import { getApiKey, getApiUrl } from '../config.js'
import { RendshotClient } from '@rendshot/sdk'

function parseVar(value: string, previous: Record<string, string>) {
  const eqIndex = value.indexOf('=')
  if (eqIndex === -1) {
    console.error(`Error: --var must be key=value format, got "${value}"`)
    process.exit(1)
  }
  previous[value.slice(0, eqIndex)] = value.slice(eqIndex + 1)
  return previous
}

export const generateCommand = new Command('generate')
  .description('Render HTML/CSS or a template to an image')
  .option('--html <html>', 'HTML content to render')
  .option('-f, --file <path>', 'Read HTML from file')
  .option('-t, --template <id>', 'Template ID (starts with tpl_)')
  .option('--var <key=value>', 'Template variable (repeatable)', parseVar, {})
  .option('--css <css>', 'CSS styles')
  .option('-w, --width <n>', 'Width in pixels', parseInt)
  .option('-h, --height <n>', 'Height in pixels', parseInt)
  .option('--format <fmt>', 'Output format (png, jpg)')
  .option('--quality <n>', 'Quality 1-100', parseInt)
  .option('--device-scale <n>', 'Device scale (1, 2, 3)', parseInt)
  .option('--timeout <ms>', 'Timeout in ms', parseInt)
  .option('--json', 'Output full JSON response')
  .option('--save <path>', 'Save image to local file')
  .option('-p, --prompt <text>', 'AI prompt to generate template from scratch')
  .option('--platform <name>', 'Platform preset (xiaohongshu, instagram_post, twitter_card, etc.)')
  .option('--save-as-template <name>', 'Save the AI-generated template with this name')
  .option('--locale <lang>', 'Response language (zh or en)', 'zh')
  .action(async (opts) => {
    try {
      const client = new RendshotClient({ apiKey: getApiKey(), baseUrl: getApiUrl() })

      // AI prompt mode
      if (opts.prompt) {
        if (opts.html || opts.file) {
          console.error('Error: --prompt cannot be used with --html or --file')
          process.exit(1)
        }

        const aiResult = await client.aiRender({
          prompt: opts.prompt,
          platform: opts.platform,
          templateId: opts.template,
          width: opts.width,
          height: opts.height,
          format: opts.format,
          quality: opts.quality,
          deviceScale: opts.deviceScale,
          locale: opts.locale,
          timeout: opts.timeout,
        })

        if (opts.save) {
          const res = await fetch(aiResult.url)
          if (!res.ok || !res.body) throw new Error('Failed to download image')
          await pipeline(Readable.fromWeb(res.body as any), createWriteStream(opts.save))
          console.log(`Saved to ${opts.save}`)
        } else if (opts.json) {
          console.log(JSON.stringify(aiResult))
        } else {
          console.log(`✓ Generated image: ${aiResult.url}`)
          console.log(`  Size: ${aiResult.width}x${aiResult.height} (${Math.round(aiResult.size / 1024)} KB)`)
        }

        if (opts.saveAsTemplate) {
          const tpl = await client.createTemplate({
            name: opts.saveAsTemplate,
            html: aiResult.html,
            variables: aiResult.variables,
            platform: opts.platform,
            width: aiResult.width,
            height: aiResult.height,
          })
          console.log(`✓ Saved template: ${tpl.id} ("${tpl.name}")`)
        }

        return
      }

      // Existing non-AI flow
      let html = opts.html
      if (opts.file) {
        html = readFileSync(opts.file, 'utf-8')
      }

      const hasHtml = !!html
      const hasTemplate = !!opts.template

      if (hasHtml && hasTemplate) {
        console.error('Error: Provide either --html/-f or --template, not both')
        process.exit(1)
      }
      if (!hasHtml && !hasTemplate) {
        console.error('Error: Provide HTML content (--html or -f) or a template ID (--template)')
        process.exit(1)
      }

      const params: Record<string, unknown> = {}

      if (hasTemplate) {
        params.template_id = opts.template
        const vars = opts.var as Record<string, string>
        if (Object.keys(vars).length > 0) params.variables = vars
      } else {
        params.html = html
      }

      if (opts.css) params.css = opts.css
      if (opts.width) params.width = opts.width
      if (opts.height) params.height = opts.height
      if (opts.format) params.format = opts.format
      if (opts.quality) params.quality = opts.quality
      if (opts.deviceScale) params.deviceScale = opts.deviceScale
      if (opts.timeout) params.timeout = opts.timeout

      const result = await client.renderImage(params as any)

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
