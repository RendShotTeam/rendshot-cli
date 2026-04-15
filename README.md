# @rendshot/cli

CLI for [RendShot](https://rendshot.ai) — HTML-to-image rendering, URL screenshots, and AI-powered image generation from the terminal.

[![npm](https://img.shields.io/npm/v/@rendshot/cli)](https://www.npmjs.com/package/@rendshot/cli)
[![License](https://img.shields.io/github/license/RendShotTeam/rendshot-cli)](LICENSE)

## Installation

```bash
npm install -g @rendshot/cli
```

## Authentication

```bash
rendshot auth login
# Enter your API Key (from rendshot.ai/dashboard/keys): rs_live_...

rendshot auth status
# Authenticated: rs_live_abcd...

rendshot auth logout
```

Config is saved to `~/.rendshot/config.json`. You can also set `RENDSHOT_API_KEY` as an environment variable.

## Commands

### generate — Render HTML to image

```bash
# From inline HTML
rendshot generate --html '<h1 style="color: green;">Hello</h1>'

# From file
rendshot generate -f template.html -w 800 -h 400

# Save to local file
rendshot generate --html '<h1>Hello</h1>' --save output.png

# With options
rendshot generate --html '<h1>Hello</h1>' --width 1200 --height 630 --format jpg --quality 85
```

### generate — Render with template

```bash
# Use a template with variables
rendshot generate -t tpl_abc123 --var title="Hello" --var subtitle="World"

# Save template render locally
rendshot generate -t tpl_abc123 --var title="Hello" --save card.png
```

### generate — AI mode

Generate images from natural language prompts:

```bash
# AI prompt
rendshot generate -p "A tech blog cover about Rust programming"

# With platform preset
rendshot generate -p "Product launch announcement" --platform xiaohongshu

# Reference a template style
rendshot generate -p "Team introduction card" -t tpl_abc123

# Save the AI-generated layout as a template
rendshot generate -p "Newsletter header" --save-as-template "Newsletter Header"
```

### screenshot — Screenshot a URL

```bash
# Basic screenshot
rendshot screenshot https://example.com

# Full page with options
rendshot screenshot https://github.com --full-page -w 1440 -h 900

# Save locally
rendshot screenshot https://example.com --save page.png

# JPEG with quality
rendshot screenshot https://example.com --format jpg --quality 80 --save page.jpg
```

### template — Manage templates

```bash
# List templates
rendshot template list
rendshot template list --platform xiaohongshu --limit 5

# Search templates
rendshot template list -q "blog cover"

# Get template details
rendshot template get tpl_abc123
```

### usage — Check API usage

```bash
rendshot usage
# Month: 2026-04
# Used: 42 / 100
# Plan: free
```

## Options

### Global Options

| Option | Description |
|--------|-------------|
| `--json` | Output full JSON response |
| `--save <path>` | Save image to local file |

### Generate Options

| Option | Description |
|--------|-------------|
| `--html <html>` | HTML content to render |
| `-f, --file <path>` | Read HTML from file |
| `-t, --template <id>` | Template ID |
| `--var <key=value>` | Template variable (repeatable) |
| `-p, --prompt <text>` | AI prompt |
| `--platform <name>` | Platform preset |
| `--save-as-template <name>` | Save AI result as template |
| `--locale <lang>` | AI response language (`zh` or `en`) |
| `-w, --width <n>` | Width in pixels |
| `-h, --height <n>` | Height in pixels |
| `--format <fmt>` | Output format (`png`, `jpg`) |
| `--quality <n>` | JPEG quality (1–100) |
| `--device-scale <n>` | Device scale (1, 2, 3) |
| `--timeout <ms>` | Timeout in ms |
| `--css <css>` | CSS styles |

### Screenshot Options

| Option | Description |
|--------|-------------|
| `--full-page` | Capture full page |
| `-w, --width <n>` | Viewport width |
| `-h, --height <n>` | Viewport height |
| `--format <fmt>` | Output format |
| `--quality <n>` | JPEG quality |
| `--device-scale <n>` | Device scale |
| `--timeout <ms>` | Timeout in ms |

## Environment Variables

| Variable | Description |
|----------|-------------|
| `RENDSHOT_API_KEY` | API key (overrides saved config) |
| `RENDSHOT_API_URL` | API base URL (default: `https://api.rendshot.ai`) |

## License

MIT
