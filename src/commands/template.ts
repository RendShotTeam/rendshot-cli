import { Command } from 'commander'
import * as fs from 'node:fs/promises'
import { getApiKey, getApiUrl } from '../config.js'
import { RendshotClient } from '@rendshot/sdk'

export const templateCommand = new Command('template')
  .description('Browse and inspect templates')

templateCommand
  .command('list')
  .description('List published templates')
  .option('--platform <platform>', 'Filter by platform (e.g. twitter, instagram)')
  .option('--category <category>', 'Filter by category')
  .option('-s, --search <query>', 'Search by name or description')
  .option('-l, --limit <n>', 'Max results (1-50)', parseInt)
  .option('--cursor <cursor>', 'Pagination cursor')
  .option('--json', 'Output raw JSON')
  .action(async (opts) => {
    try {
      const client = new RendshotClient({ apiKey: getApiKey(), baseUrl: getApiUrl() })
      const result = await client.listTemplates({
        platform: opts.platform,
        category: opts.category,
        q: opts.search,
        limit: opts.limit,
        cursor: opts.cursor,
      })

      if (opts.json) {
        console.log(JSON.stringify(result))
        return
      }

      if (result.templates.length === 0) {
        console.log('No templates found.')
        return
      }

      for (const t of result.templates) {
        const vars = t.variables.length
        console.log(`${t.id}  ${t.name}  (${t.width}x${t.height}, ${vars} var${vars !== 1 ? 's' : ''})`)
      }

      if (result.nextCursor) {
        console.log(`\nMore results available. Use --cursor ${result.nextCursor}`)
      }
    } catch (err: any) {
      console.error(`Error: ${err.message}`)
      process.exit(err.status >= 500 ? 2 : 1)
    }
  })

templateCommand
  .command('info')
  .description('Show template details and variables')
  .argument('<id>', 'Template ID (e.g. tpl_abc123)')
  .option('--json', 'Output raw JSON')
  .action(async (id: string, opts) => {
    try {
      const client = new RendshotClient({ apiKey: getApiKey(), baseUrl: getApiUrl() })
      const t = await client.getTemplate(id)

      if (opts.json) {
        console.log(JSON.stringify(t))
        return
      }

      console.log(`ID:          ${t.id}`)
      console.log(`Name:        ${t.name}`)
      if (t.description) console.log(`Description: ${t.description}`)
      console.log(`Platform:    ${t.platform}`)
      console.log(`Size:        ${t.width}x${t.height}`)
      if (t.tags.length > 0) console.log(`Tags:        ${t.tags.join(', ')}`)
      console.log(`Author:      ${t.author.name ?? 'Unknown'}`)

      if (t.variables.length > 0) {
        console.log(`\nVariables (${t.variables.length}):`)
        for (const v of t.variables) {
          const req = v.required ? ' (required)' : ''
          const optsList = v.options ? ` [${v.options.join('|')}]` : ''
          console.log(`  ${v.key} (${v.type})${req}${optsList} — default: ${v.default}`)
        }

        console.log(`\nUsage:`)
        const varFlags = t.variables.map((v) => `--var ${v.key}="${v.default}"`).join(' ')
        console.log(`  rendshot generate --template ${t.id} ${varFlags}`)
      }
    } catch (err: any) {
      console.error(`Error: ${err.message}`)
      process.exit(err.status >= 500 ? 2 : 1)
    }
  })

templateCommand
  .command('create')
  .description('Create a new template (draft, private by default)')
  .option('--html <content>', 'HTML content')
  .option('-f, --html-file <path>', 'Read HTML from file')
  .option('--from-result <path>', 'Read html + variables from ai-render JSON output')
  .requiredOption('--name <name>', 'Template name')
  .option('--description <text>', 'Template description')
  .option('--platform <name>', 'Platform preset', 'custom')
  .option('--category <name>', 'Category', 'other')
  .option('--tags <tags>', 'Comma-separated tags')
  .option('-w, --width <n>', 'Width', parseInt)
  .option('--height <n>', 'Height', parseInt)
  .option('--visibility <mode>', 'public or private', 'private')
  .option('--json', 'Output raw JSON')
  .action(async (opts) => {
    try {
      const sources = [opts.html, opts.htmlFile, opts.fromResult].filter(Boolean)
      if (sources.length !== 1) {
        console.error('Error: provide exactly one of --html, --html-file, --from-result')
        process.exit(1)
      }

      let html: string
      let variables: any[] = []

      if (opts.fromResult) {
        const content = await fs.readFile(opts.fromResult, 'utf8')
        const result = JSON.parse(content)
        html = result.html
        variables = result.variables ?? []
      } else if (opts.htmlFile) {
        html = await fs.readFile(opts.htmlFile, 'utf8')
      } else {
        html = opts.html
      }

      const tags = opts.tags ? opts.tags.split(',').map((s: string) => s.trim()) : undefined

      const client = new RendshotClient({ apiKey: getApiKey(), baseUrl: getApiUrl() })
      const tpl = await client.createTemplate({
        name: opts.name,
        html,
        variables,
        description: opts.description,
        platform: opts.platform,
        category: opts.category,
        tags,
        width: opts.width,
        height: opts.height,
        visibility: opts.visibility,
      })

      if (opts.json) {
        console.log(JSON.stringify(tpl, null, 2))
        return
      }

      console.log(`✓ Created template: ${tpl.id} ("${tpl.name}")`)
      console.log(`  Status: ${tpl.status}`)
      console.log(`  Visibility: ${tpl.visibility}`)
      console.log(`  Size: ${tpl.width}x${tpl.height}`)
    } catch (err: any) {
      console.error(`Error: ${err.message}`)
      process.exit(err.status >= 500 ? 2 : 1)
    }
  })
