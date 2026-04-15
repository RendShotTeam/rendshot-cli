import { Command } from 'commander'
import { createInterface } from 'readline'
import { saveCliConfig, loadCliConfig, deleteCliConfig } from '../config.js'

export function promptApiKey(): Promise<string> {
  return new Promise((resolve, reject) => {
    const rl = createInterface({
      input: process.stdin,
      output: process.stderr,
      terminal: process.stdin.isTTY ?? false,
    })

    rl.on('close', () => {
      // Ctrl+C or stream closed before answer
      reject(new Error('Prompt cancelled'))
    })

    rl.question('Enter your API Key (from rendshot.ai/dashboard/keys): ', (answer) => {
      rl.close()
      resolve(answer.trim())
    })
  })
}

export const authCommand = new Command('auth')
  .description('Manage authentication')

authCommand
  .command('login')
  .description('Save API key (interactive prompt)')
  .action(async () => {
    let apiKey: string
    try {
      apiKey = await promptApiKey()
    } catch {
      console.log('\nLogin cancelled.')
      process.exit(130)
      return
    }

    if (!apiKey) {
      console.error('Error: No API key entered.')
      process.exit(1)
      return
    }

    if (!apiKey.startsWith('rs_live_')) {
      console.error('Error: Invalid API key format. Keys must start with "rs_live_"')
      process.exit(1)
      return
    }

    const config = loadCliConfig()
    config.apiKey = apiKey
    saveCliConfig(config)
    console.log('\u2713 API Key saved to ~/.rendshot/config.json')
  })

authCommand
  .command('status')
  .description('Show current auth status')
  .action(() => {
    const config = loadCliConfig()
    if (config.apiKey) {
      console.log(`Authenticated: ${config.apiKey.slice(0, 12)}...`)
      console.log(`API URL: ${config.apiUrl || 'https://api.rendshot.ai'}`)
    } else {
      console.log('Not authenticated. Run "rendshot auth login"')
    }
  })

authCommand
  .command('logout')
  .description('Remove saved credentials')
  .action(() => {
    deleteCliConfig()
    console.log('Logged out. Config file removed.')
  })
