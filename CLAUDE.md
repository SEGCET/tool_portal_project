# CLAUDE.md

## Tech Stack

- Plain HTML, CSS and JavaScript only.
- No frameworks, libraries or build step – files are opened or served as they are.

## Project Structure

- `index.html` – the portal homepage, with a grid of tool cards.
- `css/styles.css` – shared styles, including the light and dark colour sets.
- `js/theme.js` – the shared light/dark theme toggle.
- `tools/<tool-name>/` – one folder per tool, each with its own `index.html`.
  - `tools/project-schedule/` – the Project schedule (CPM) tool: `index.html` (page), `cpm.js` (the calculation only), `app.js` (reads the inputs and draws the results and Gantt chart) and `styles.css` (styles used only by this tool).
- `CLAUDE.md` – this file.

Update this section as files and folders are added.

## Key Requirements

1. Every page must be responsive and work on desktop, tablet and phone.
2. Users can toggle between a light and a dark theme. The default is the light theme.
3. Text must stay easy to read, with good contrast between text and background, in both the light and the dark theme.

## Feature Plan

A web portal where students of Business Process and Engineering Management try out small web tools.

### Portal structure

- **Homepage (`index.html`)** – a short intro and a grid of tool cards. Each card shows the tool's name, a one-line description and a link.
- **Opening a tool** – clicking a card opens that tool's own page.
- **Getting back** – every page shares the same header, with the portal name linking to the homepage and the theme toggle.
- **Adding a tool later** – create a folder `tools/<tool-name>/` with its own `index.html` and scripts, then add one card for it on the homepage. Shared styles (`css/styles.css`) and the theme script (`js/theme.js`) are reused, not copied.

### Phases

**Phase 1 – Portal and first tool**
- [x] Homepage, shared header, shared styles and the light/dark theme toggle. First tested with a placeholder card, now replaced by the CPM tool. Styling is neutral until a visual design is chosen.
- [x] Project schedule (CPM) tool. Built in `tools/project-schedule/`. Uses day numbers, an editable task table and a business/IT example project (rolling out a new software system; 28 days, critical path A → B → D → F → H).
  - **In:** tasks with an ID, a name, a duration in days and the tasks that must finish first.
  - **Out:** the project length, the critical path, a results table (earliest/latest start and finish, and slack) and a Gantt chart with the critical path highlighted.
  - Also includes an example project, plain-language error messages and short explanations of each term.

**Phase 2 – More tools**
- Add further tools one at a time, each in its own folder with its own homepage card. Which tools to add is still to be decided.

**Phase 3 – Polish (to be decided)**
- Ideas only for now, such as letting students save or share their inputs, or grouping tools by topic on the homepage once there are many.

## Rules for Claude

- Explain technical terms in plain language.
- Ask before making big changes.
- When something is unclear, ask rather than guess.
