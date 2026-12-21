# city-data.js

Plain JavaScript constants, no imports. Required: `ZONES`, `NODES`. Optional: `META`, `PLOTS`, `FLOWS`, `INCIDENTS`, `ICONS`.
Positions are computed, so leave them out. Order matters a little: neighbours in the list become neighbours in the city.

## META
| Field | Meaning |
|---|---|
| `title` | page title |
| `lang` | `en` (default) or `ro`: interface texts and date format |
| `text` | overrides for interface texts (keys: `TEXT.en` in `assets/engine.js`) |
| `issueUrl` | ticket link with `{id}`, for example `https://tracker.example.com/browse/{id}` |

## ZONES: islands (a network, cloud account, owner or external SaaS)
| Field | Meaning |
|---|---|
| `id` | unique |
| `t`, `s` | title and technical name, written on the ground |
| `bn` | short name for the menu (default `t`) |
| `what`, `own` | what it is; who runs it |
| `in` | id of the parent zone: drawn as a fenced yard inside it (a cluster in a cloud project) |
| `sky:1` | floats behind the city: SaaS that you do not host |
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
| `layer` | `'target'` = planned, `'idea'` = proposal; leave out for what exists |
| `gone:1` | exists now, retired in the target state |
| `rot`, `len`, `dx`, `dz` | rotation in degrees; length of a `wall` or `tunnel`; small shift from the automatic place |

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
| `layer` | flows only: `'target'` or `'idea'` |
| `lesson`, `tk` | incidents: the lesson in one sentence; ticket ids |

Three to six steps read well. Split a longer journey into two flows.
