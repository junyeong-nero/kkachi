<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/banner-dark.png">
    <img src="docs/banner-light.png" alt="Kkachi" width="480">
  </picture>
</p>

<h3 align="center">A second brain that lives at home.</h3>

<br>

Kkachi (까치, "magpie") is a second brain that lives on your own computer. Tell it things from your phone, at home or away: it writes them into your own Markdown notes, tidies them and answers from them, and Kkachi Home, the app on your phone, shows those notes and your day at a glance. The old phones in your drawer become its eyes, ears and voice in each room.

It is light to keep: one command on a computer that stays on, and one web page on each phone. It started from not wanting to set up Home Assistant OS just to try a home assistant: a dedicated machine or a VM, an OS image, and add-ons before anything answers.

<p align="center">
  <img src="docs/demo.gif" alt="Kkachi Home on a tablet, in Korean: Home with its widgets; telling Kkachi of a dentist appointment from the box at the top, and it answers from the notes and remembers it in the health note; that note with the appointment added; the notes as a graph; then choosing a theme by swiping through them, as an iPhone's wallpapers are chosen" width="420">
</p>

The agent behind it is [Pi](https://github.com/earendil-works/pi), a coding agent, run with a setup of Kkachi's own: you sign it in to a model subscription you have (Claude or ChatGPT) or an API key, and add the MCP tools it may use, all in Kkachi Home. So besides the home it can search the web, use those tools and work on code.

> [!NOTE]
> Early prototype. Runs on macOS, Windows, and Linux (the Linux auto-start is untested). The apps are in English and Korean (Settings › Appearance › Language); Kkachi answers in the language you speak to it.

> [!WARNING]
> Kkachi runs Pi with full access to your computer (shell, files, network) and acts without asking. Anyone who can reach it can make it run commands by voice. Expose it only through Tailscale Serve on a tailnet you control, never Tailscale Funnel or a public URL.

## Why Kkachi

A second brain is usually a notes app you keep yourself: you write, file and link, and it holds what you put in. Kkachi keeps it for you. You just talk: a plan, a decision, something to remember. It writes it into the right note without announcing it, files new notes in the background, and answers from them later, showing which notes it used. You mostly read: on Home's widgets, and in the Notes tab by shelf, by topic and tag, or as a graph of how the notes link.

It also stays home. Home Assistant is a hub: it joins devices to each other and runs automations, and it is the right tool for a house full of them. Kkachi needs no smart device at all: a spare phone in a room lets it see, hear and speak there. It leaves wiring devices together to the hub: when you have lights or cameras, Home Assistant plugs into Kkachi as one more MCP server ([docs/ha.md](docs/ha.md)), and Kkachi uses it when you ask.

Two rules decide what goes in ([docs/philosophy.md](docs/philosophy.md), Korean):

1. **Light.** One install, no VM, no hub: the computer you have and the phones you no longer use. A spare phone joins by opening a web page, with nothing to install on it. Heavier things, like Home Assistant or local models, are added when you want them.
2. **Yours.** Your memory is plain Markdown in your own git repo: every turn is a commit, and "forget that" reverts it. What devices see and hear is passed on and not stored. Apart from the LLM, Kkachi calls no outside service unless you choose one, and speech can run on your computer too. The one exception: the weather widget on Kkachi Home asks Open-Meteo, until you remove it.

Not there yet: dictation uses Groq by default (running it locally is a setting, and wants a small GPU), and the install command pulls in Git, Bun, Pi and Tailscale, so "one command" is still a few minutes and four tools.

![How Kkachi fits together](docs/architecture-simple.svg)

One process, kkachi-core, runs the agent and starts two services that are plain MCP servers. Anything else that speaks MCP is added in Kkachi Home's Settings › Tools, and other agents (Claude Desktop, Codex) can use Kkachi's devices and memory the same way. The detailed diagram is [docs/architecture.svg](docs/architecture.svg).

## Installation

You need a computer that stays on (macOS, Windows, or Linux), a phone, a model account to sign in to (Claude Pro/Max, ChatGPT Plus/Pro, or an API key), and a [Tailscale](https://tailscale.com/download) account on both the computer and the phone.

On the computer, macOS or Linux:

```sh
curl -fsSL https://raw.githubusercontent.com/junyeong-nero/kkachi/main/install.sh | sh
```

Windows:

```powershell
powershell -c "irm https://raw.githubusercontent.com/junyeong-nero/kkachi/main/install.ps1 | iex"
```

It installs what is missing ([Git](https://git-scm.com/downloads), [Bun](https://bun.sh), [Pi](https://pi.dev), [uv](https://docs.astral.sh/uv/), Tailscale), puts Kkachi in `~/kkachi`, and asks a few questions: where to keep your notes, and whether Kkachi's voice and dictation run on this computer (then nothing you say leaves the house) or online. It starts Kkachi now and at every login, and prints an address like `https://<computer>.<tailnet>.ts.net`. Open it on your phone and sign in to Claude or ChatGPT in its settings. That one install is all three parts below.

### Kkachi Home

The app on your phone, tablet or computer. It opens on Home: a box to ask Kkachi something, the conversation going on, and widgets you arrange as on an iPhone (the weather, your calendar, your notes and projects, a note you pinned, your rooms). Chats, Devices and Notes are a tab away, and Settings › Appearance gives it a theme.

1. Install Tailscale on the phone and sign in to the same account as the computer.
2. Open the address the setup printed.
3. Add the page to your home screen.
4. On its Home screen, open Settings (the gear) › Accounts and sign in to Claude or ChatGPT (or enter an API key).

### Kkachi Device

A spare phone or tablet becomes a Kkachi Device: Kkachi's eyes, ears and voice in that room. It has a speaker, a microphone, a camera, a sound meter, motion sensors, and on a tablet a lamp.

1. Open `/device` at the same address on the spare phone, name it ("living room") and tap once.
2. Allow it in Kkachi Home's Devices tab. Add a device, on the same tab, shows these steps with the address to copy.
3. Keep its screen on.

Then "tell the living room dinner is ready" plays there, "how is the living room?" gets a photo and an answer, and holding the talk pad on its screen asks Kkachi something from that room. In Kkachi Home's Devices tab, open a device to see what is happening there now (how loud it is, when it last moved, a photo when you ask) and to choose what Kkachi may use there.

Real lights, plugs and speakers come in through MCP servers, added in Kkachi Home under Settings › Tools: Home Assistant for a whole house (and the Hue, Tapo, IKEA, Matter or SmartThings devices joined to it) and LG ThinQ are suggested there, asking only for an address or a token; any other server is added by its address or command ([docs/extensions.md](docs/extensions.md) lists some, Korean). Kkachi switches them when you ask.

### Kkachi Memory

Your notes: a git repo of Markdown files that the setup creates on your computer (or an existing one you point it to). Kkachi writes to it as you talk and answers from it, and you read it in Kkachi Home's Notes tab, with no other notes app needed. It stays on your computer; to back it up, add a remote and turn on Settings › Notes › Push to GitHub ([docs/setup.md](docs/setup.md#memory-repo)).

## Documents

Most are in Korean.

| Doc | What is in it |
|---|---|
| [docs/setup.md](docs/setup.md) | Updating, installing by hand, voices, running as a service, everyday use, other agents, the memory repo (English) |
| [docs/philosophy.md](docs/philosophy.md) | What Kkachi is (a second brain that lives at home), the two rules, and where it does not meet them yet |
| [docs/design.md](docs/design.md) | How Kkachi Home and the device page behave, the voice pipeline, local speech |
| [docs/widgets.md](docs/widgets.md) | Home's widgets and how to add one, the themes, Liquid Glass |
| [docs/bus.md](docs/bus.md) | How devices talk to Kkachi, what is open to Kkachi, and the device conversation settings |
| [docs/sensors.md](docs/sensors.md) | What a spare phone can do, feature by feature |
| [docs/ha.md](docs/ha.md) | Setting up Home Assistant with ha-mcp |
| [docs/extensions.md](docs/extensions.md) | MCP servers worth adding |
| [docs/modules.md](docs/modules.md) | What each module does and how a turn flows through them |
| [DESIGN.md](DESIGN.md) | The visual system (English): tokens and rules; every decision in full in [.impeccable/design-full.md](.impeccable/design-full.md) |

## License

[MIT](LICENSE). The two services carry the same license in their folders.
