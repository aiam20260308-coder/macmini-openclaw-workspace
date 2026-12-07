# Manim Math Video Generator

_Local math animation rendering on the Mac mini host, driven by the Governor agent. 3Blue1Brown-style educational videos for math tutoring._

<!-- created: 2026-12-04 | status: active -->

## Objective

Generate short math demonstration videos (animated equations, geometric constructions, graph transformations) locally on the Mac mini using **Manim**, so the agent can produce tutoring/class material without outsourcing to cloud AI video services.

## Architecture (decided 2026-12-04)

```
Lam (or later: students via Discord channel)
  → request → host gateway (Governor agent)
  → agent writes Manim script (Qwen4, fleet standard model)
  → renders on HOST via exec (manim + ffmpeg, optional LaTeX)
  → delivers video file back through the requesting channel
```

**Key decisions:**

| Decision | Choice | Rationale |
|----------|--------|-----------|
| Rendering location | Host Mac mini only | VMs are 15GB RAM + sandboxed; Manim needs host CPU/GPU + disk |
| Why not diffusion video | Manim for math content | Vector rendering = exact equations, no typos; ~50x faster than local diffusion; diffusion (Wan 1.3B) reserved for non-math if ever needed |
| Coding LLM | Qwen4 (existing fleet standard) | No separate coder model needed — avoids one-model policy violation |
| VM relay | Rejected | Would need render API + weaken one-way SSH isolation |
| Discord relay | Accepted (Phase 2+) | Students/Lam post requests in a Discord channel the host bot watches; host bot replies with video |
| Access control | **Owner-only initially** (Lam's decision 2026-12-04) | Zero abuse risk; open to class later with rate limits |

## Phases

- [x] **Phase 0 (spike):** DONE 2026-12-04 — manim 0.22.1 + texlive + dvisvgm installed (no sudo); test render succeeded: Pythagorean theorem animation, 720p30, 5.5s clip, ~1.5s render time
- [ ] **Phase 1:** owner-driven workflow stable (Lam asks via Telegram/CLI → video delivered)
- [ ] **Phase 2 (deferred):** Discord channel routing — host bot watches a request channel, replies with video
- [ ] **Phase 3 (deferred, optional):** open to class with per-user rate limits + "simple videos only" rule

## Dependencies

- manim (Python) — install via pipx/pip
- ffmpeg — via Homebrew (`brew install ffmpeg`)
- LaTeX (optional, ~1-2GB) — for crisp equation typography; text-only animations work without it
- Qwen4 model (already fleet standard) — writes the animation scripts

## Notes

- Render outputs go to a project directory on host (TBD: `~/.openclaw/workspace/manim-videos/` or similar)
- Test render should report: wall time, resolution/fps, file size
- Do NOT install rendering stack on VMs
- Related: `catalog/models.md` (one-model policy), `ongoing-projects/math-tutoral/` (tutoring context)

## Install notes (what works)

- `brew install manim` — fast, pulls ffmpeg/pango/pycairo
- `brew install dvisvgm` — pulls **texlive** as dependency → gives `latex` (pdfTeX, TeX Live 2026) + dvisvgm, all user-space, **no sudo**
- ❌ `mactex-no-gui` / `basictex` casks: need sudo/root installer — fail in agent context, do not retry
- Fallback shim: `~/.local/bin/latex` → tectonic (kept, but real texlive is primary)
- ⚠️ Killing a brew install mid-flight leaves broken symlinks — reinstall cleanly if that happens

## Known limitations (2026-12-04, Lam feedback)

- Lesson render's geometry was not faithful to real geometry (triangle proportions/labels/square placement not to scale — e.g. a 3-4-5 example drawn with arbitrary coordinates).
- Improvement direction: write scripts with **exact coordinates** (scale-correct polygons, e.g. `Polygon(ORIGIN, RIGHT*3, UP*4)` for 3-4-5), verify side ratios before rendering, and consider frame-review (export frame PNG, sanity-check ratios) before delivering video.
- Lam: try later with better instructions — deferred, not abandoned.

## History

- 2026-12-04: Project created. Explored options (diffusion video vs Manim vs cloud APIs). Decided Manim on host, owner-only, Phase 0 spike next.
- 2026-12-04: Phase 0 complete. Test video rendered and delivered to Lam. Pipeline verified end-to-end.
