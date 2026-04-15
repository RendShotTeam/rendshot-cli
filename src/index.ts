#!/usr/bin/env node
import { Command } from 'commander'
import { authCommand } from './commands/auth.js'
import { generateCommand } from './commands/generate.js'
import { screenshotCommand } from './commands/screenshot.js'
import { usageCommand } from './commands/usage.js'
import { templateCommand } from './commands/template.js'

const program = new Command()
  .name('rendshot')
  .description('Rendshot CLI - AI-Native image generation')
  .version('0.3.0')

program.addCommand(authCommand)
program.addCommand(generateCommand)
program.addCommand(screenshotCommand)
program.addCommand(usageCommand)
program.addCommand(templateCommand)

program.parse()
