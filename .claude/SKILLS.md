# Skill installate

Skill di terze parti copiate in `.claude/skills/` (agenti claude-seo in `.claude/agents/`). Fonti (commit al momento dell'installazione, 2026-12-07):

| Repository | Commit | Skill |
|---|---|---|
| [robmitt/grill-me-skill](https://github.com/robmitt/grill-me-skill) | `31d61d6` | grill-me |
| [juliusbrussee/caveman](https://github.com/juliusbrussee/caveman) | `c1b12c1` | caveman, cavecrew, megacave, ultracave, caveman-compress, caveman-stats (set del plugin Claude Code) |
| [vercel-labs/agent-browser](https://github.com/vercel-labs/agent-browser) | `72471a6` | agent-browser |
| [ckorhonen/claude-skills](https://github.com/ckorhonen/claude-skills) | `68d57b8` | skill-finder |
| [nutlope/hallmark](https://github.com/nutlope/hallmark) | `04977e1` | hallmark |
| [vercel-labs/agent-skills](https://github.com/vercel-labs/agent-skills) | `5a37a63` | web-design-guidelines |
| [anthropics/skills](https://github.com/anthropics/skills) | `c82f95b` | canvas-design, skill-creator |
| [AgricIDaniel/claude-seo](https://github.com/AgricIDaniel/claude-seo) | `b209a09` | seo + 29 sotto-skill seo-*, 20 agenti (estensioni escluse) |
| [attainmentlabs/ai-seo-skill](https://github.com/attainmentlabs/ai-seo-skill) | `1852108` | ai-seo-skill |
| [kar2phi/video-lens](https://github.com/kar2phi/video-lens) | `d89286f` | video-lens, video-lens-gallery, video-lens-recs |
| [browser-use/video-use](https://github.com/browser-use/video-use) | `43cfc56` | video-use, manim-video |
| [coreyhaines31/marketingskills](https://github.com/coreyhaines31/marketingskills) | `b985a4d` | tutte le 53 skill (`seo-audit` rinominata `marketing-seo-audit` per non sovrascrivere quella di claude-seo) |
| [mohitagw15856/pm-claude-skills](https://github.com/mohitagw15856/pm-claude-skills) | `c736aa8` | pricing-strategy |
| [blader/humanizer](https://github.com/blader/humanizer) | `a32f244` | humanizer |
| [mvanhorn/last30days-skill](https://github.com/mvanhorn/last30days-skill) | `7b4eb89` | last30days |
| [NVIDIA/SkillSpector](https://github.com/NVIDIA/SkillSpector) | `9af0123` | skill-inspector (+ CLI `skillspector`, installata con `uv tool install`) |

Nota: in claude-seo i riferimenti `${CLAUDE_PLUGIN_ROOT}` sono stati riscritti in percorsi relativi alla root del progetto (`.claude/skills/...`).

## Dipendenze (installate nell'ambiente cloud, non nel repo)

- `agent-browser`: `npm i -g agent-browser`; usa il Chromium preinstallato con `AGENT_BROWSER_EXECUTABLE_PATH=/opt/pw-browsers/chromium-1243/chrome-linux64/chrome`.
- `seo`: runtime isolato con `.claude/skills/seo/scripts/claude-seo setup` (ignorato da git). Playwright fissato a 1.63.0 e `ms-playwright/` collegato al Chromium in `/opt/pw-browsers`.
- `manim-video`: `manim` (installato con `uv pip install --system`), LaTeX (texlive), Cairo/Pango, ffmpeg.
- `video-use`: `requests librosa matplotlib pillow numpy yt-dlp` + chiave ElevenLabs.
- `video-lens`: `python3 .claude/skills/video-lens/scripts/setup.py transcript-api yt-dlp` (venv in `~/.local/share/video-lens/venv`). Le SKILL.md cercano gli script anche in `<repo>/.claude/skills`.

## Scansione di sicurezza (SkillSpector 2.13.9, `--no-llm`, 2026-12-07)

104 skill scansionate (esclusa la cartella `seo`, che contiene il runtime locale): 75 SAFE, 9 CAUTION, 20 DO_NOT_INSTALL. Le segnalazioni gravi sono state verificate a mano e **nessuna indica comportamento malevolo**:

- Parole d'esempio o di testo comune lette come attacchi: "Arsenic" in un annuncio d'esempio, "never judge", "display rules", "without warning", "swap rules".
- Gli IP di metadata cloud (`169.254.169.254`, `100.100.100.200`) in hallmark e last30days sono **liste di blocco** anti-SSRF.
- La lettura dei cookie del browser in last30days (YARA `info_stealer`) è una funzione per le fonti X/Reddit, attiva solo con consenso esplicito (`AGENTCOOKIE=on` / `BROWSER_CONSENT`).
- I flussi "variabile d'ambiente → rete" mandano ogni chiave API solo al proprio fornitore (ElevenLabs, Gemini, YouTube Data API, video-lens.org per la condivisione su richiesta).
- I `.pyc`/`__pycache__` segnalati in video-lens erano generati localmente durante i test (rimossi, ignorati da git).

Per riscansionare: `skillspector scan .claude/skills/<nome> --no-llm`.
