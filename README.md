# pi-lumen

A quiet look for [pi](https://pi.dev). It has no colour of its own except one blue and the green and red that mean something.

It is a fork of [`@adeildo/pi-look`](https://github.com/felipeadeildo/pi-harness/tree/main/packages/look) 7.1.0 plus a theme. It doesn't touch your terminal, tmux or any multiplexer, so it works anywhere pi does.

```sh
pi install https://github.com/MTBasso/pi-lumen
```

Then pick the theme with `/settings`, or set `"theme": "lumen"` in `~/.pi/agent/settings.json`.

## What it changes

- **Tool blocks are hairlines.** A rule on top with the tool name in the accent colour, the body indented, and a rule below with `✓ done 0.4s` in green or `✗ failed` in red on the right. Long bash commands fold to their first line and a `… +N lines` count, and `ctrl+o` expands them. Failing lines are red.
- **Your messages, summaries and `!` shell output** use the same hairlines. No boxes, no background fills.
- **Message times:** `13:10` on your messages' top edge and right-aligned above each assistant reply that speaks (`Nov 28 13:10` for another day). `look.timestamps` turns it off.
- **Task on the working line:** the agent names its task with a `set_task` tool (six words at most), and the working line shows it in place of `thinking`. It falls back to the activity word until a task is set, and a resumed session finds the last one again.
- **The input frame is a single hairline.** Grey at rest, blue while the agent works, green for four seconds when it finishes. The branch and folder sit on its top edge in the same grey.
- **The footer shows gauges, not totals.** Context, effort and quota use one `━`/`─` gauge. Cost and token totals are gone. Cache hit rate appears only when it falls below 50%. Quota understands [pi-multi-account](https://www.npmjs.com/package/pi-multi-account)'s status text and redraws it compactly, as percent used: `A2  5h 17% ↻3h37m  wk 46%` (the gauge is opt-in).
- **Other extensions' badges lose their background.** A `⚠ YOLO` badge is red text, not a red block.
- **One spinner, the dot wave** `⠁⠂⠄ → ⠂⠄⡀ → …`, for the working indicator and every tool phase.
- **A hairline welcome header** with the folder, the branch, and only what changed since your last visit. `card` and `compact` are still there.
- **The `lumen` theme.** Accent `#0091ff`, neutral greys for backgrounds and selection, and a cold blue-to-teal effort ramp.

## Settings

These come from pi-look and are unchanged: `look.frame.style` (`rounded`, `square`, `heavy`, `line`), `look.userFrame`, `look.timestamps`, and the segment slots in `src/settings.ts`. `Alt+S` opens the settings panel.

## Credits

The code is [adeildo's pi-look](https://github.com/felipeadeildo/pi-harness), MIT licensed. The first commit in this repository is the untouched 7.1.0 import, so `git diff <first-commit>` shows every local change. This fork does not follow upstream updates.

## License

MIT. See [LICENSE](LICENSE).
