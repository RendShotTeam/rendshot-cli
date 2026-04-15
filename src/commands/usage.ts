import { Command } from 'commander'
import { getApiKey, getApiUrl } from '../config.js'
import { RendshotClient } from '@rendshot/sdk'

export const usageCommand = new Command('usage')
  .description('Show current month usage')
  .action(async () => {
    try {
      const client = new RendshotClient({ apiKey: getApiKey(), baseUrl: getApiUrl() })
      const result = await client.getUsage()
      console.log(`Plan: ${result.plan}`)
      console.log(`Month: ${result.month}`)
      console.log(`Usage: ${result.count} / ${result.limit}`)
    } catch (err: any) {
      console.error(`Error: ${err.message}`)
      process.exit(err.status >= 500 ? 2 : 1)
    }
  })
