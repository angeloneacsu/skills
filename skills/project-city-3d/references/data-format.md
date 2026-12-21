# city-data.js

Plain JavaScript constants, no imports. Required: `ZONES`, `NODES`. Optional: `META`, `ENVS`, `PLOTS`, `FLOWS`, `INCIDENTS`, `BOARD`, `ICONS`.
Positions are computed, so leave them out. Order matters: neighbours in the list become neighbours in the city, so list the
zones in the order of the main journey.

## META
| Field | Meaning |
|---|---|
| `title` | page title |
| `lang` | `en` (default) or `ro`: interface texts and date format |
| `text` | overrides for interface texts (keys: `TEXT.en` in `assets/engine.js`) |
| `issueUrl` | ticket link with `{id}`, for example `https://tracker.example.com/browse/{id}` |
| `env` | id of the environment shown first (default: the first in `ENVS`) |

## ENVS: environments, shown one at a time
Leave out when the project has one environment. `[{id, n, g, note}]`: id; name on the button; group label (`'non-prod'`,
`'prod'`); one line that says what is different around this environment.
List only the environments this project has: another project in the same organisation may have a different set.

## ZONES: districts, one per purpose
A zone answers "what is this part for": a stage of the main journey (take the order, ship it), a concern (how changes
get in, access and keys, monitoring) or an outside party. The network, account or product name goes in `s`. Do not make
a zone per resource type ("service accounts", "secrets") or per network when that is not how people talk about the project.
| Field | Meaning |
|---|---|
| `id` | unique |
| `t`, `s` | title and technical name, written on the ground |
| `bn` | short name for the menu (default `t`) |
| `what`, `own` | what it is; who runs it |
| `in` | id of the parent zone: drawn as a fenced yard inside it (a cluster in a cloud project) |
| `sky:1` | floats behind the city: SaaS that you do not host |
| `seen` | environments on which its content was confirmed (default for its nodes, see `seen` below) |
| `c` | colour, `0xRRGGBB` |
| `x`, `z` | fixed position, only to correct the automatic one |

## PLOTS: areas inside a zone (namespace, environment)
`id`, `z` (zone id), `t`, `s`, `c`. A plot with no buildings is not drawn.

## NODES: buildings, one per real resource
| Field | Meaning |
|---|---|
| `id`, `z`, `plot` | unique id; zone id; plot id (optional) |
| `k` | building kind, below |
| `ic` | icon, below |
| `n`, `s` | plain name; one-line subtitle |
| `what` | what it does, one simple sentence |
| `tech` | `[['technical-name','what that name is'], …]` |
| `own`, `ops` | who answers for it; what to check when it breaks |
| `src` | where you found it: `file:line`, ticket or page |
| `tk` | tickets: `[['KEY-1','title','open'\|'wip'\|'blocked'\|'done'], …]` |
| `doc` | link to a page with details |
| `big:1` | the one or two buildings a zone is about: drawn larger |
| `of` | id of the building this serves: a service account, key, secret, subscription, role or rule. Drawn small at the foot of that building; its sign shows when you come close or pick the building. Takes the zone of its building |
| `env` | environment id or list: exists only there. Leave out for what every environment has |
| `as` | id of the node whose role this plays on its `env`: it stands in the same place and the other one is hidden there. Needs `env` |
| `seen` | environments on which it was confirmed. On the others it is drawn pale, as "assumed the same". Leave out when confirmed everywhere |
| `layer` | `'target'` = planned, `'idea'` = proposal; leave out for what exists |
| `gone:1` | exists now, retired in the target state |
| `rot`, `len`, `dx`, `dz` | rotation in degrees; length of a `wall` or `tunnel`; small shift from the automatic place |

Environments, by example: in the bundled shop, the database is `{id:'db',…}` in a zone with `seen:['prod']`. The test one, smaller
and with another name, is `{id:'db_test',as:'db',env:'test',…}`: on TEST it stands where `db` stands. Something only one
environment has (the read replica) is `env:'prod'`. A support resource without `env` follows its building. "Differences from" compares two environments: another
thing in the same place (`as`), things only one of them has (`env`), and `BOARD` rows in a different state. What is merely
not confirmed (`seen`) is never reported as a difference.

An autoscaled or scheduled resource is one node, for example `s:'variable, follows the schedule'` and
`ops:'1 server, 05:00-20:30 UTC on weekdays (read 2026-01-15 with <command>)'`.

**Kinds:** `svc` service · `app` one application · `appduo` two related services · `appdev` applications in development ·
`appgroup` a group of applications · `others` applications of other teams · `db` database · `queue` queue or stream ·
`bucket` file storage · `vault` secrets · `archive` registry or log store · `gate` gateway or ingress · `tunnel` VPN or
private link · `wall` firewall · `servers` virtual machines · `depot` agent or collector · `kiosk` identity or token
service · `factory` CI/CD · `portal` console · `saas` SaaS platform · `radar` monitoring · `tower` alerting · `board`
dashboard or planning board · `shop` external source · `hq` large business system · `person` human · `old` legacy ·
`construction` site being built · `idea` proposal.

**Icons:** `kafka k8s gcp github gha datadog mysql terraform shop truck bucket lock shield gate key logs antenna cube cup
server cloud user vm doc bell clock globe box db`. Add your own in `ICONS`: `{pay:{t:'PAY',c:'#0a6ed1'}}` for a short
text badge, or `{p:'<SVG path, 24x24>',c:'#…'}`.

## FLOWS and INCIDENTS: animated steps
| Field | Meaning |
|---|---|
| `id`, `n`, `c` | unique id; name on the button; colour |
| `steps` | `[{t, p, nodes, sub}]` |
| `steps[].t` | what happens, one sentence |
| `steps[].p` | path of node ids; long hops rise over the buildings by themselves |
| `steps[].nodes` | buildings to highlight (instead of a path or with it) |
| `steps[].sub` | small second line, for example a topic or endpoint name |
| `steps[].env` | the step happened on this environment: the page switches to it |
| `layer` | flows only: `'target'` or `'idea'` |
| `lesson`, `tk` | incidents: the lesson in one sentence; ticket ids |

Three to six steps read well. Split a longer journey into two flows.

Paths and highlights name the base node; on another environment its variant (`as`) is used.

## BOARD: work done once per environment
`[{id, n, tk, nodes, env}]`: id; name; ticket id; the buildings it touches; `env:{dev:['done','what is known'], prod:['blocked','why']}`.
States: `open`, `wip`, `blocked`, `done`. An environment you know nothing about is left out, not guessed. The page shows a
table (rows × environments) and a ring of the state colour under the buildings on the chosen environment.
