<p align="center">
  <img src="assets/icon.svg" width="80" height="80" alt="">
</p>

<h1 align="center">Skill Trainer</h1>

<p align="center">
  <strong>Train an agent's <code>SKILL.md</code> against a real project, a real task and a real test.</strong><br>
  The model stays fixed. The skill learns. A change is kept only if it wins a fresh, paired gate.
</p>

<p align="center">
  <a href="https://github.com/frankhildebrandt/skill-trainer/actions/workflows/ci.yml"><img src="https://github.com/frankhildebrandt/skill-trainer/actions/workflows/ci.yml/badge.svg?branch=main" alt="CI"></a>
  <a href="https://github.com/frankhildebrandt/skill-trainer/actions/workflows/docs.yml"><img src="https://github.com/frankhildebrandt/skill-trainer/actions/workflows/docs.yml/badge.svg?branch=main" alt="Docs"></a>
  <a href="https://github.com/frankhildebrandt/skill-trainer/releases"><img src="https://img.shields.io/github/v/release/frankhildebrandt/skill-trainer?include_prereleases&sort=semver" alt="Release"></a>
  <a href="LICENSE"><img src="https://img.shields.io/github/license/frankhildebrandt/skill-trainer" alt="MIT License"></a>
  <img src="https://img.shields.io/badge/platform-macOS%20%7C%20Linux%20%7C%20Windows-informational" alt="Platforms: macOS, Linux, Windows">
  <img src="https://img.shields.io/badge/node-%E2%89%A522.23.4-339933?logo=node.js&logoColor=white" alt="Node.js 22.23.4 or newer">
</p>

<p align="center">
  <a href="https://frankhildebrandt.github.io/skill-trainer/"><strong>Website</strong></a> ·
  <a href="https://frankhildebrandt.github.io/skill-trainer/docs/">Documentation</a> ·
  <a href="https://github.com/frankhildebrandt/skill-trainer/releases">Download</a> ·
  <a href="CHANGELOG.md">Changelog</a>
</p>

<p align="center">
  <img src="docs/public/screenshots/training.png" width="860" alt="Skill Trainer with the training form on the left, the run history in the middle and an agent's output on the right">
</p>

> [!NOTE]
> The documentation and the product website are in German. The app itself speaks German, English, French, Italian, Spanish and Dutch.

## What it does

Skill Trainer is an Electron desktop app. The trainable state is the whole skill folder: `SKILL.md` plus its references and scripts. The method follows [SkillOpt](https://microsoft.github.io/SkillOpt/) by Microsoft Research.

| Workflow | Use it to | Measured? |
| --- | --- | --- |
| **Fine-tuning** | Improve an existing skill on a task with a test command | Yes, every change goes through the gate |
| **Pretraining** | Rework an existing skill from a description | No, it produces an unmeasured draft, optionally followed by fine-tuning |
| **Create Skill** | Write a new skill from a name and a description | No, it produces an unmeasured draft, optionally followed by fine-tuning |

## How a training session works

1. **Pre-check.** The test command must still fail on a fresh copy of the project. If it already passes, the gate could not tell a better skill from doing nothing.
2. **Baseline.** The current skill runs the main task several times.
3. **Training.** Parallel runs, each in its own copy of the project. Your folder is only read.
4. **Reflection.** An optimizer agent studies the hits and misses and proposes edits to the skill folder within the configured budgets.
5. **Paired gate.** The current version and the candidate both run fresh on the main task. The candidate is kept only if it is strictly better: first by the number of passing runs, and only on a tie by at least 10 % fewer tool calls.
6. **Final measurement.** If a candidate was adopted, the original and the best version run once more, paired, for an honest report.

Nothing is written to your skill folder until you click **Apply changes**. An existing skill is backed up first. The project itself only ever receives the app's own files under `.skill-trainer/`, and only when you use a [project manifest](#project-manifest). Details: [Training](https://frankhildebrandt.github.io/skill-trainer/docs/training/) and [Checks](https://frankhildebrandt.github.io/skill-trainer/docs/pruefung/).

## Project manifest

A manifest in the repository declares where a project's skills live, which `skill://` URI an MCP server serves them at ([Skills extension](https://modelcontextprotocol.io/extensions/skills/overview), SEP-2640) and how each skill is trained. The **Project** tab lists every skill with its scenarios and training status. **Train** and **Retrain** open a training with the form filled in; nothing starts until you click **Start**.

```yaml
# .skill-trainer/project.yaml
version: 1
sources:
  - path: skills
    mcp: { uriPrefix: skill://acme }   # skills/billing/refunds → skill://acme/billing/refunds/SKILL.md
defaults:
  target: { provider: anthropic, model: claude-opus-5-5 }
skills:
  skills/billing/refunds:
    scenarios:
      - id: partial-refund
        task: Implement partial refunds in the billing module.
        verify: { command: npm test -- refunds }
```

| Part | Meaning |
| --- | --- |
| `sources` | Folders whose subfolders with a `SKILL.md` are skills. Without sources the whole project is searched. |
| `defaults`, per-skill settings | Target, optimizer, loop sizes, timeouts and budgets. A skill overrides single values; open values come from the active training tab. |
| `scenarios` | A task with its check. **Save to project** in the form writes the current one and keeps comments; **Create manifest** builds the file from the skills it finds. |
| `.skill-trainer/state.json` | Written by the app: the last result per scenario, with digests of skill and scenario. The Project tab derives `untrained`, `current` or `stale` from it and names what changed. |

The app trains the files in the repository and does not connect to the MCP server. It warns when a skill's frontmatter `name` differs from the last segment of its skill path, which the standard requires. The format is published as a [JSON Schema](https://frankhildebrandt.github.io/skill-trainer/schema/project.schema.json). Reference: [Project manifest](https://frankhildebrandt.github.io/skill-trainer/docs/projekt-metadatei/).

## Providers

Providers are set up once on the **Settings** page (gear icon or `⌘,`) as named connections; each training tab then picks a connection and a model for each role. The **target model** runs training, baseline, gates, the final measurement and test-script generation. The **optimizer** reflects, drafts and slow-updates the skill. By default the optimizer uses the target model's connection.

| Provider | Access |
| --- | --- |
| **Cursor** (default) | Cursor SDK, browser sign-in or `CURSOR_API_KEY` |
| **OpenAI** | ChatGPT subscription via the local [Codex](https://learn.chatgpt.com/docs/cli) app server (≥ 0.166.0), or `OPENAI_API_KEY` |
| **Anthropic Claude** | [Claude Agent SDK](https://code.claude.com/docs/en/agent-sdk/overview) with `ANTHROPIC_API_KEY` only, billed per token. Claude subscriptions (Pro, Max) are not supported. |
| **OpenRouter** | `OPENROUTER_API_KEY` |
| **Ollama, MLX, LM Studio** | Local OpenAI-compatible server; the model must support tool calling |
| **OpenAI-compatible** | Any base URL, with a configurable key variable |

### Strong optimizer, smaller target model

A skill is usually trained for a weaker model than the one that improves it. For example, let Claude Opus via `ANTHROPIC_API_KEY` or a ChatGPT subscription via Codex optimize, and measure with a ~30B model on OpenRouter or locally on Ollama or LM Studio. The gate runs on the target model, so a change is kept only if it helps the model the skill is meant for. The target model must support tool calling. See [Which model am I training for?](https://frankhildebrandt.github.io/skill-trainer/docs/fuer-welches-modell/) (German).

## Settings

The **Settings** page holds what all tabs share:

- **Providers & sign-in:** add, rename, edit, test and delete connections, sign in to Cursor and Codex, and see per provider whether it bills by subscription or per token.
- **Training defaults:** steps, batch, gate repeats, concurrency, learning rate, budgets, run budget and time limits.
- **General:** the UI language.

The training form keeps only the task, a connection and a model per role, and a collapsible **Advanced** section. Values changed there are the tab's deviations from the defaults; without them the defaults apply. The app stores only variable names, never key values, in a versioned `settings.json`. See [Installation](https://frankhildebrandt.github.io/skill-trainer/docs/installation/) and [Settings](https://frankhildebrandt.github.io/skill-trainer/docs/einstellungen/).

## Install

Download the installer for your system from [Releases](https://github.com/frankhildebrandt/skill-trainer/releases):

| System | Files | Status |
| --- | --- | --- |
| macOS (Apple Silicon and Intel) | `.dmg`, `.zip` | built and tested |
| Linux x64 | `.AppImage` | built, untested |
| Windows x64 | `-setup.exe` | built, untested |

The builds are unsigned, so your OS will warn on first launch. On macOS, open **System Settings → Privacy & Security → Open Anyway**. There are no automatic updates. The [installation guide](https://frankhildebrandt.github.io/skill-trainer/docs/installation/) covers every platform and its limitations.

## Security

Check commands and agent shell commands run as your user. They run without an OS sandbox, except Claude's Bash where the SDK provides one. **Only train with projects, skills and test scripts you trust.** Child processes get an environment without credentials. File tools are confined to the run's copy. Git runs without hooks, fsmonitor and external diff drivers. Details: [Files and security](https://frankhildebrandt.github.io/skill-trainer/docs/dateien-und-sicherheit/).

## Development

Requires Node.js 22.23.4 or newer (`.nvmrc` pins the CI version), npm and Git.

```bash
npm ci
npm test
npm run dev
```

| Command | Purpose |
| --- | --- |
| `npm run lint && npm run typecheck && npm test && npm run build` | Everything CI checks before a pull request |
| `npm run schema` | Regenerate the manifest's JSON Schema after a format change |
| `npm run pack` | Unsigned, unpacked app under `release/` |
| `npm run dist` | Installer for the current system (`dist:mac`, `dist:linux`, `dist:win`) |
| `npm ci --prefix docs && npm run docs:dev` | Website and docs at `http://127.0.0.1:4321/skill-trainer/` |
| `npm run docs:build` | Static website build plus internal link check |

The website is built with Astro from [`docs/`](docs/README.md). It is deployed to GitHub Pages on every push to `main`. Workflow, pull requests and releases are described in [`CONTRIBUTING.md`](CONTRIBUTING.md).

## License

[MIT](LICENSE) © Frank Hildebrandt
