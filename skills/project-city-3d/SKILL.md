---
name: project-city-3d
description: Build or update a "3D city" of a project - one local HTML page where districts follow what each part of the project is for, every real resource (service, database, queue, gateway, pipeline, SaaS) is a clickable building with its accounts, keys and secrets at its foot, the main flows and past incidents are animated paths, environments are layers that can be compared, and planned or proposed work shows on its own layer. Use when the user asks for a 3D city, a 3D map or a visual overview of a project's infrastructure or architecture, or says "fa orasul 3D", "orasul proiectului", "actualizeaza orasul", "update the city".
---

# Project city 3D

You write one data file, `city/city-data.js`. The bundled engine does the rest: it validates the data, places
every zone and building, and writes `city/city.html`. Never write or copy scene code into the project.

`SKILL_DIR` below is the directory of this file. Needs Node 18+; the page needs no network.

## Phase 1: inventory, then stop

1. Scan the project: code, infrastructure as code (Terraform, Helm, Kubernetes manifests, compose files), CI/CD
   workflows, config, docs, the issue tracker and your memory files. Read only: no calls to live systems unless
   the user asks. For what changes at run time (autoscaling, schedules), look for where the active configuration
   is kept; if only a live system has it, name the read-only command and ask to run it.
2. Before any data, write down the meaning: what the project does in one sentence, the main journey from where things
   come in to who uses the result, and what each part is for. The districts come from that, in the order of the journey:
   stages first, then what serves them (how changes get in, access and keys, monitoring), then the neighbours. Do not
   group by resource type or by network: a district named "service accounts" says nothing about the project.
3. Give each resource its weight. One or two buildings per district are what it is about (`big:1`). Most are ordinary
   buildings. Accounts, keys, secrets, subscriptions, roles and firewall rules are not buildings: attach each to the
   building it serves with `of`. If you cannot say what a resource serves, that is an inventory question (❓), not a
   reason to give it a plot of its own.
4. If there are several environments, list them in `ENVS` and say per resource where it exists (`env`), what plays the
   same role elsewhere (`as`) and where it was actually confirmed (`seen`). Never draw two environments side by side.
5. Write `city/city-data.js`. Start from `SKILL_DIR/assets/example/city-data.js` (an invented shop that uses every
   field) and look fields, kinds and icons up in [references/data-format.md](references/data-format.md).
6. Write `city/inventory.md`: the sentence and the journey from step 2, then per zone what it is for, what you found
   and where (`file:line`), what you looked at and left out, and every guess marked ❓.
7. Run `node SKILL_DIR/scripts/build.mjs city --check`, fix the errors, and fix or explain each warning.
8. Show the inventory and wait for the user's ok. A wrong inventory makes a convincing wrong picture.

## Phase 2: build and look

1. `node SKILL_DIR/scripts/build.mjs city` writes `city/city.html`: one self-contained file, about 700 KB.
2. Check it headless (macOS path shown; elsewhere use `google-chrome` or `chromium`):

   ```bash
   "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --headless=new --use-angle=swiftshader \
     --enable-unsafe-swiftshader --enable-logging=stderr --virtual-time-budget=4000 \
     --window-size=1600,1000 --screenshot=/path/outside/the/project/shot.png "file://$PWD/city/city.html" 2>&1 | grep -E 'CITY-OK|Uncaught'
   ```

   `CITY-OK` must appear and `Uncaught` must not. Then open the screenshot: a page that runs can still be
   unreadable. Take one more per flow with `?flow=<id>&step=<n>`; also `?node=`, `?zone=`, `?inc=`, `?layer=target|idea`,
   `?env=<id>`, `?env=<id>&cmp=<id>` and `?board=<row>,<env>`.
3. Give the user the path. That one file is enough to send to someone else. Over SSH: `python3 -m http.server 8765 --bind 127.0.0.1` in `city/`, plus a tunnel.

## Updating an existing city

Rescan, compare with `city-data.js`, and add what is new or changed without asking what to add. Keep ids stable.
Something planned that now exists loses `layer:'target'`; something being removed gets `gone:1`, and its entry goes
once it is really gone. Rebuild, check, then report what was added, what changed and what you left out.
If the project has an older city with its own hand-written scene, do not overwrite it: ask first.

## Rules

- **Meaning before inventory.** Someone who looks at the whole city for ten seconds should be able to say what the
  project does and where things go. If the picture reads as heaps of resources, regroup; do not add labels.
- **Not everything is a building.** What only exists to serve one building stands small at its foot (`of`).
- **One environment at a time.** The chosen environment is drawn in full colour; what was not confirmed there is pale
  (`seen`), and "differences from" marks what the notes say is different. Pale is not a difference: do not present an
  unknown as one, and do not fill an unknown `BOARD` cell with a guess.
- **Picture first.** Words live in the cards. A sign carries an icon and a plain name; the technical id goes in `tech`.
- **Plain words.** Ordinary IT vocabulary in the user's language ("Log bucket"), no metaphors. `META.lang` is `en`
  or `ro`; for another language pass the interface texts in `META.text`.
- **Nothing invented.** Every building has a `src`. What you could not confirm is ❓ in the inventory.
- **Dynamic resources are shown as dynamic.** An autoscaled group, a scheduled start/stop or a machine that exists only
  during a build has no fixed count or state. Draw the group as one building, say "variable" in its subtitle, and
  give the current value with its date and the command that reads it in `ops`. Show the schedule as a flow.
  Settle it from the configuration, not by asking the user: when the code only seeds a value (a schedule kept on a
  shared disk, limits changed by a job), the active copy wins; write down both and where they differ.
- **A connector is never alone.** For each gateway, tunnel and firewall some flow shows what enters and where it goes.
- **Planned work is visible.** `layer:'target'` is a wireframe under "Now" and solid under "Target"; undecided ideas
  are `layer:'idea'` and show only under "Proposals".
- **No secret values**, only names. The page also describes the infrastructure, so keep it local: do not publish or
  commit it unless the user asks.
- **Engine changes belong in the skill**, not in the generated page: the next build overwrites `city.html`.
