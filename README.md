# hackatimeReadmeStats
<div align="center">

  <!-- Ringkasan: total time, bahasa & project teratas + heatmap setahun -->
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="https://hackatime.zhyllanfyllah.my.id/api/hackatimeStats?components=2&component1_type=basic&component2_type=heatmap&scale=true&theme=dark_github" />
    <img src="https://hackatime.zhyllanfyllah.my.id/api/hackatimeStats?components=2&component1_type=basic&component2_type=heatmap&scale=true&theme=gray_cloud" width="720" alt="Total time, top languages, top projects and a yearly heatmap courtesy of Hackatime" />
  </picture>

  <br/><br/>

  <!-- Baris 2: aktivitas mingguan + rata-rata hari | bahasa & project minggu ini -->
  <table align="center">
    <tr>
      <td>
        <picture>
          <source media="(prefers-color-scheme: dark)" srcset="https://hackatime.zhyllanfyllah.my.id/api/hackatimeStats?components=2&component1_type=weekly&component2_type=weekly_avg&component2_chart_type=radar&scale=true&theme=dark_github" />
          <img src="https://hackatime.zhyllanfyllah.my.id/api/hackatimeStats?components=2&component1_type=weekly&component2_type=weekly_avg&component2_chart_type=radar&scale=true&theme=gray_cloud" width="363" alt="Daily coding activity this week and the weekday average radar chart" />
        </picture>
      </td>
      <td>
        <picture>
          <source media="(prefers-color-scheme: dark)" srcset="https://hackatime.zhyllanfyllah.my.id/api/hackatimeStats?components=2&component1_type=weekly_langs&component2_type=weekly_projs&scale=true&theme=dark_github" />
          <img src="https://hackatime.zhyllanfyllah.my.id/api/hackatimeStats?components=2&component1_type=weekly_langs&component2_type=weekly_projs&scale=true&theme=gray_cloud" width="433" alt="Languages and projects worked on this week" />
        </picture>
      </td>
    </tr>
  </table>

  <br/>

  <!-- Baris 3: all-time bahasa, all-time project, dan spedometer -->
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="https://hackatime.zhyllanfyllah.my.id/api/hackatimeStats?components=3&component1_type=all_langs&component1_chart_type=bar_vertical&component1_num_langs=6&component2_type=all_projs&component2_chart_type=bar_vertical&component2_num_projs=6&component3_type=spedometer&scale=true&theme=dark_github" />
    <img src="https://hackatime.zhyllanfyllah.my.id/api/hackatimeStats?components=3&component1_type=all_langs&component1_chart_type=bar_vertical&component1_num_langs=6&component2_type=all_projs&component2_chart_type=bar_vertical&component2_num_projs=6&component3_type=spedometer&scale=true&theme=gray_cloud" width="428" alt="All-time languages, all-time projects and the coding speed gauge" />
  </picture>

</div>

<p align="center"><sub>Live demo from <a href="https://hackatime.zhyllanfyllah.my.id/api/hackatimeStats">hackatime-readme-stats-six.vercel.app</a> — switch GitHub between light and dark mode to see both variants.</sub></p>

## What is hackatimeReadmeStats?

`hackatimeReadmeStats` lets you showcase pretty, customizable coding activity cards in your GitHub README.  
It pulls your latest Hackatime data and renders it as rich SVG charts you can embed directly using GitHub Actions.

## Table of Contents

- [Quick Setup](#quick-setup)
- [Vercel environment variables](docs/vercel-env.md)
- [Formatting Examples](#formatting-examples)
- [Troubleshooting](#troubleshooting)
- [Themes](#themes)
- [Component Types](#component-types)
- [Chart Types](#chart-types)
- [All Shared Parameters](#all-shared-parameters)
- [All Component-Specific Parameters](#all-component-specific-parameters)

## Quick Setup

1. **Create a Hackatime account**
   - Sign up: https://hackatime.hackclub.com
   - Connect Hackatime to your editor (or import your coding history)
   - Note your **username** if you have one — otherwise the API key is enough (`my`)

2. **Add your Hackatime API key to Vercel (required)**
   - Copy your API key from https://hackatime.hackclub.com/api-key
   - In Vercel: **Project → Settings → Environment Variables**
     - **Name:** `HACKATIME_API_KEY` → **Value:** *(your API key)*
   - Save and **redeploy** so the new variable is picked up.
   - Only an API key is supported (OAuth tokens are not accepted by Hackatime API endpoints). Full details, including the optional `HACKATIME_API_URL` and local setup: [docs/vercel-env.md](docs/vercel-env.md)

3. **Add the workflow that renders the card**

<details>
<summary>Copy/Paste-Ready Example</summary>
<br/>

**Note:** `username` is optional. Leave it out to use the account that owns the API key. If you pass one, use your Hackatime username, Slack ID, or numeric user ID.

```yml
name: Update Hackatime Stats SVG

on:
  schedule:
    - cron: "0 */6 * * *" # every 6 hours
  workflow_dispatch:

permissions:
  contents: write

jobs:
  generate-stats:
    runs-on: ubuntu-latest

    steps:
      - name: Checkout repo
        uses: actions/checkout@v4

      - name: Generate SVG from Vercel API
        run: |
          set -euo pipefail
          mkdir -p hackatime
          # The API key lives in Vercel env vars, not in this workflow.
          curl -fsSL "https://hackatime.zhyllanfyllah.my.id/api/hackatimeStats" \
            -o hackatime/stats.svg

      - name: Bump README cache-buster for hackatime/stats.svg (daily)
        run: |
          set -euo pipefail

          V="$(date -u +%Y%m%d)"  # changes once per day

          sed -i -E "s#(hackatime/stats\.svg)\?v=[0-9]+#\1?v=$V#g" README.md
          sed -i -E "s#(hackatime/stats\.svg)(\"|')#\1?v=$V\2#g" README.md

      - name: Commit changes to repo
        run: |
          set -euo pipefail
          git config user.name "github-actions[bot]"
          git config user.email "github-actions[bot]@users.noreply.github.com"

          git add hackatime/stats.svg README.md
          git diff --cached --quiet && echo "No changes" && exit 0

          git commit -m "Update Hackatime stats SVG (cache-bust v=$(date -u +%Y%m%d))"
          git push
```
</details>

4. **Add the Stats Card to your README**
   - Add this to your readme: ```md <img src="hackatime/stats.svg?v=1" height="300"/>```
   - To update immediately, navigate to actions -> Update Hackatime Stats SVG (or other name used) -> Run Workflow and click **Run Now**.
   - If you’re using a profile README (<username>/<username> repo), put the workflow in that repo (the same place as the README being edited).

## Formatting Examples

The card can be customized by changing the curl command in your GitHub actions workflow, such as in the examples below.

### Basic URL
```
https://hackatime.zhyllanfyllah.my.id/api/hackatimeStats
```

> The API key comes from the `HACKATIME_API_KEY` environment variable in Vercel (see [docs/vercel-env.md](docs/vercel-env.md)). With no `componentX_type`, the card defaults to `basic`. Add `&username=...` only when you want to read another Hackatime account (public stats lookup must be enabled).

### Hackatime data notes

- `basic` shows Total Time, Daily Average, Top Languages, Top Projects, and Most Active Day. Hackatime's authenticated API does not expose operating systems, so there is no Top OS row.
- `heatmap`, `weekly_avg`, and Most Active Day are derived from Hackatime's daily summaries, because Hackatime has no `insights` endpoint.
- `weekly_langs` makes one stats request per day; the other cards use a single summaries request.
- `spedometer` does not use global leader ranks: `easy`/`medium`/`hard` scale against your daily average, `self` against your best day.

### Full URL (Multiple Components + Styling + Scaling)

```
https://hackatime.zhyllanfyllah.my.id/api/hackatimeStats?username=your_hackatime_username&api_key=your_api_key
&components=2
&title_prefix=_____%27s&border_width=2&border_radius=10&scale=true
&bg_color=e6ddd8&title_color=fcf9f2&text_color=997967&logo_color=fcf9f2&border_color=ab8c7b
&component1_scale_value=1.5&component1_type=weekly_avg&component1_chart_type=radar&component1_chart_color=fcf9f2
&component1_start_day=mo&component1_y_axis=true&component1_y_axis_label=true&component1_hide_legend=true&component1_hide_total=true
&component2_type=heatmap&component2_start_day=mo&component2_heatmap_color=fcf9f2
```
*Remember to remove spaces and newlines*

## Troubleshooting

- **No output?** Make sure your Hackatime account has activity. If you pass `username`, public stats lookup must be enabled for that account.
- **URL broken?** Check your `HACKATIME_API_KEY` (and `username`, if you pass one)
- **Not updating?** Trigger a manual update via GitHub Actions, or append `?v=1` to the image URL on your readme to bypass cache.
- **Still seeing old data?** Add a unique query string to the image URL on your readme, like `?timestamp=<some-value>` to force a fresh load.
- **SVG not committed?** Make sure your `.gitignore` doesn't exclude the `hackatime/` folder or `*.svg` files.

## Optional for Customization

### Themes

Add `&theme=<name>` to the URL. The default palette is `gray_cloud` for light mode and `dark_github` for dark mode in the showcase above.

```text
mocha_pink      latte_red        icy_indigo       storm_blue       sky_blue
sunlight_gold   fresh_green      soft_rose        neutral_cyan     amber_cream
nature_green    cherry_blossom   ocean_mist       lime_leaf        pastel_pink
lavender_dream  gray_cloud       frost_steel      earth_brown      royal_violet
lemon_glow      arctic_wave      spicy_coral      berry_grape      midnight_violet
teal_neon       dark_github      classic_monokai  cyber_aqua       warm_graphite
```

### Component Types

| `componentN_type` | What it shows |
|---|---|
| `basic` | Total time, daily average, top languages, top projects, most active day |
| `heatmap` | Daily activity over the last year |
| `weekly` | Daily activity for the current week |
| `weekly_avg` | Average activity per weekday |
| `weekly_langs` | Languages used this week |
| `weekly_projs` | Projects worked on this week |
| `all_langs` | All-time language breakdown |
| `all_projs` | All-time project breakdown |
| `spedometer` | Coding speed gauge |

Example: `?components=1&component1_type=heatmap`

### Chart Types

| `componentN_chart_type` | Compatible with |
|---|---|
| `bar` | Every chart component |
| `line`, `area` | Everything except `all_langs`, `all_projs` |
| `bar_vertical` | `all_langs`, `all_projs` only |
| `radar`, `spiral` | `weekly`, `weekly_avg` only |
| `donut`, `bubble` | Not available for `weekly_langs`, `weekly_projs` |

Example: `?components=1&component1_type=weekly&component1_chart_type=donut`

<br/>
<details>
<summary>Click to expand full customization parameter list</summary>
  
### All Shared Parameters

| **Parameter**            | **Components**         | **Value**            | **Description**                                                                 | **Example**                         |
|--------------------------|------------------------|----------------------|---------------------------------------------------------------------------------|-------------------------------------|
| `username`               | All                    | `string`             | Optional. Hackatime username, Slack ID, or numeric user ID. Omit it to use the account that owns the API key (`my`). | `username=yourname`               |
| `api_key`                | All                    | string               | Fallback for local/one-off use. Ignored when `HACKATIME_API_KEY` is set in Vercel. Prefer the environment variable. | `api_key=your_key`                |
| `theme`                  | All                    | `string`             | Color theme for all card colors.                                                | `theme=teal_neon`                 |
| `bg_color`               | All                    | hex color            | Background color of the SVG card.                                               | `bg_color=ffffff`                 |
| `title_color`            | All                    | hex color            | Color of the title text.                                                        | `title_color=000000`              |
| `text_color`             | All                    | hex color            | Color of all other text.                                                        | `text_color=333333`               |
| `logo_color`             | All                    | hex color            | Color used to fill the header mark.                                             | `logo_color=a68b2c`               |
| `font_family`            | All                    | string               | Font used across the card.                                                      | `font_family=Fira Code`           |
| `border_color`           | All                    | hex color            | Color of the outer border.                                                      | `border_color=cccccc`             |
| `border_width`           | All                    | number (px)          | Border thickness in pixels.                                                     | `border_width=2`                  |
| `border_radius`          | All                    | number (px)          | Rounded border radius.                                                          | `border_radius=10`                |
| `show_header`            | All                    | `true` / `false`     | Toggle the top header (logo + title). Default is `false` when only 1 component, otherwise `true`. | `show_header=false`               |
| `show_logo`              | All                    | `true` / `false`     | Whether to show the header mark.                                                | `show_logo=true`                  |
| `title_prefix`           | All                    | string               | Prefix text for the title.                                                      | `title_prefix=My`                 |
| `title_scale_value`      | All                    | decimal              | Scales the title block width (relative to the widest component).                | `title_scale_value=0.8`           |
| `scale`                  | All                    | `true` / `false`     | Whether to auto-scale all components to the same width.                         | `scale=true`                      |
| `componentX_scale_value` | All                    | decimal              | Per-component width scale relative to the widest one. Overrides `scale`.        | `component1_scale_value=1.5`      |

### All Component-Specific Parameters

| **Parameter**            | **Components**                          | **Value**                     | **Description**                                                                 | **Example**                          |
|--------------------------|-----------------------------------------|-------------------------------|---------------------------------------------------------------------------------|--------------------------------------|
| `type`                   | All                 | `basic`, `heatmap`, `spedometer`, `weekly`, `weekly_avg`, `weekly_langs`, `weekly_projs`, `all_langs`, `all_projs`      | Specifies which card to render.                                                | `component1_type=weekly_avg`        |
| `chart_type`             | `weekly`, `weekly_avg`, `weekly_langs`, `weekly_projs`, `all_langs`, `all_projs` | `bar`, `bar_vertical`, `line`, `area`, `radar`, `bubble`, `donut`, `spiral` → See notes below for compatibility.  | Chart visualization style.                                          | `component1_chart_type=radar`       |
| `chart_color`            | Same as above                          | hex color                     | Color of bars/lines in charts.                                                 | `component1_chart_color=fcf9f2`      |
| `chart_curved_line`      | Same as above                          | `true` / `false`              | Enables curved line chart if applicable.                                       | `component1_chart_curved_line=true`  |
| `start_day`              | `heatmap`, `weekly`, `weekly_projs`, `weekly_langs` | `mo`, `-7`, etc.              | Starting point for data in charts.                                             | `component1_start_day=-7`           |
| `heading_type`           | `heatmap`, `weekly`, `weekly_avg`, `weekly_langs`, `weekly_projs`, `all_langs`, `all_projs`                    | `friendly`, `compact`         | Title formatting style.                                                        | `component2_heading_type=compact`    |
| `hide_title`             | All                                     | `true` / `false`              | Hides the component title.                                                     | `component3_hide_title=true`        |
| `hide_total`, `hide_time`, `hide_percentage`, `hide_legend` | Most charts                   | `true` / `false`                          | Optionally hide stats within chart.                                | `component2_hide_legend=true`       |
| `y_axis`, `y_axis_label` | Most bar charts                        | `true` / `false`              | Controls Y-axis visibility and label.                                          | `component1_y_axis=true`            |
| `num_langs`, `num_projs` | `all_langs`, `all_projs`               | integer                        | How many top items to show.                                                    | `component2_num_langs=5`            |
| `heatmap_color`          | `heatmap`                              | hex color                     | Color of the heatmap blocks.                                                   | `component3_heatmap_color=fcf9f2`    |
| `difficulty`             | `spedometer`                           | `self`, `easy`, `medium`, `hard`      | Gauge scale. Hackatime has no global leader ranks, so `easy`/`medium`/`hard` all scale against your daily average; `self` scales against your best day. | `component1_difficulty=medium`       |
| `label_type`             | `spedometer`                           | `standard`, `emoji`, `game`, `emojiStandard`, `emojiGame`, `customEmoji`, `customEmojiStandard`, `customEmojiGame`           | How labels are shown above the gauge.                                          | `component1_label_type=emojiGame`        |
| `custom_emojis`          | `spedometer`                           | 5 emojis string                  | Used when label_type includes customEmoji variations.                                 | `component1_custom_emojis=🐢🐇🚀🔥👑`    |
| `show_high_score`        | `spedometer`                           | `true` / `false`              | Whether to show your highest speed value.                                      | `component1_show_high_score=true`    |

</details>
