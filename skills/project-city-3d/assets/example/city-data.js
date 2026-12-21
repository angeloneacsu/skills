// Invented example: a small web shop. Shows every field; replace all of it with the real project.
const META={title:'Web shop city',lang:'en',issueUrl:'https://example.com/issues/{id}'};
// ENVS = environments, shown one at a time. Leave out when the project has one.
const ENVS=[{id:'test',n:'TEST',g:'non-prod',note:'One small database; orders go to a test warehouse.'},{id:'prod',n:'PROD',g:'prod',note:'Real customers. Changes need an approved ticket.'}];

// ZONES = districts: one per purpose, in the order of the main journey. The network or account name goes in `s`.
const ZONES=[
 {id:'users',bn:'Customers',t:'CUSTOMERS',s:'the internet',what:'Where every order starts. Outside our network.',own:'nobody'},
 {id:'cloud',bn:'Taking orders',t:'TAKING ORDERS',s:'cloud project shop-<env>',what:'Receives the order, stores it and hands it to the warehouse.',own:'platform team',seen:['prod']},
 {id:'k8s',in:'cloud',bn:'Applications',t:'APPLICATIONS',s:'cluster shop-cluster',what:'Runs the shop applications.',own:'platform team',seen:['prod']},
 {id:'office',bn:'Shipping',t:'SHIPPING THE ORDER',s:'warehouse network, on-prem',what:'Picks and ships what was ordered.',own:'warehouse IT'},
 {id:'git',bn:'How changes get in',t:'HOW CHANGES GET IN',s:'git hosting (SaaS)',sky:1,what:'Where the code lives and the pipelines run.',own:'every team'},
 {id:'mon',bn:'Watching it',t:'WATCHING IT',s:'monitoring (SaaS)',sky:1,what:'Metrics, dashboards and alerts.',own:'platform team'},
];
// PLOTS = areas inside a zone: namespaces, environments
const PLOTS=[{id:'shop',z:'k8s',t:'shop',s:'namespace shop'},{id:'ops',z:'k8s',t:'operations',s:'namespace ops',c:0xc9f2de}];
// NODES = buildings: one per real resource. `big` = what the district is about; `of` = a small thing that serves one building
const NODES=[
 {id:'customer',z:'users',k:'person',ic:'user',n:'Customer',s:'buys in the browser',what:'A person who places an order.',src:'README.md:3'},
 {id:'gw',z:'k8s',k:'gate',ic:'gate',n:'Gateway',s:'HTTPS entry to the cluster',what:'Receives every request from outside and picks the application by path.',tech:[['shop-gateway','the Gateway object']],own:'platform team',ops:'404 = no route for that path. 503 = the route exists, the application is down.',src:'k8s/gateway.yaml:1'},
 {id:'web',z:'k8s',plot:'shop',k:'app',ic:'globe',n:'Web application',s:'the pages of the shop',what:'Serves the pages and calls the orders API.',own:'shop team',src:'web/Dockerfile:1'},
 {id:'orders',z:'k8s',plot:'shop',big:1,k:'svc',ic:'box',n:'Orders API',s:'takes and stores orders',what:'Checks the order, writes it to the database and announces it on the queue.',tech:[['orders-api','the Deployment']],own:'shop team',ops:'Look at the database connections first.',src:'orders/main.go:12',tk:[['SHOP-12','Too many connections','done'],['SHOP-31','Retry on timeout','wip']]},
 {id:'orders_sa',of:'orders',k:'kiosk',ic:'user',n:'Service account',s:'the identity the Orders API runs as',what:'Lets the Orders API write to the database and publish to the queue.',tech:[['orders-api@shop','the account']],src:'infra/iam.tf:3'},
 {id:'orders_pw',of:'orders',k:'vault',ic:'key',n:'Database password',s:'secret read at start',what:'The password the Orders API uses for the database. Name only, no value here.',src:'infra/secrets.tf:9'},
 {id:'agent',z:'k8s',plot:'ops',k:'depot',ic:'truck',n:'Metrics agent',s:'collects and forwards metrics',what:'Reads metrics from every pod and sends them to the monitoring service.',src:'k8s/agent.yaml:1'},
 {id:'db',z:'cloud',k:'db',ic:'db',n:'Database',s:'orders and customers',what:'The relational database of the shop.',tech:[['shop-pg','the instance name']],own:'platform team',ops:'Disk usage and open connections.',src:'infra/db.tf:4'},
 {id:'db_test',as:'db',env:'test',k:'db',ic:'db',n:'Test database',s:'small, wiped every night',what:'One small instance with invented orders.',tech:[['shop-pg-test','the instance name']],own:'shop team',src:'infra/env/test.tfvars:2'},
 {id:'queue',z:'cloud',k:'queue',ic:'kafka',n:'Order queue',s:'orders waiting for the warehouse',what:'Holds each order until the warehouse has read it.',src:'infra/queue.tf:1'},
 {id:'queue_sub',of:'queue',k:'depot',ic:'truck',n:'Warehouse subscription',s:'what the warehouse reads from',what:'Keeps each order until the stock system confirms it.',src:'infra/queue.tf:14'},
 {id:'files',z:'cloud',k:'bucket',ic:'bucket',n:'File bucket',s:'product pictures',what:'Storage for pictures and exports.',src:'infra/bucket.tf:1'},
 {id:'secrets',z:'cloud',k:'vault',ic:'key',n:'Secret store',s:'passwords and keys',what:'Applications read their passwords from here.',src:'infra/secrets.tf:1'},
 {id:'replica',z:'cloud',env:'prod',k:'db',ic:'db',n:'Read replica',s:'planned copy for reports',what:'A second database, so reports stop slowing down orders.',layer:'target',src:'docs/roadmap.md:8'},
 {id:'cache',z:'cloud',k:'idea',ic:'clock',n:'Page cache',s:'idea: keep hot pages in memory',what:'Would take load off the web application.',layer:'idea',src:'SHOP-40'},
 {id:'vpn',z:'office',k:'tunnel',ic:'lock',n:'VPN',s:'encrypted link to the cloud',what:'The private link between the warehouse and the cloud project.',own:'warehouse IT',src:'infra/vpn.tf:1'},
 {id:'stock',z:'office',k:'servers',ic:'server',n:'Stock system',s:'picks and ships the orders',what:'Reads new orders and prepares the parcels.',own:'warehouse IT',src:'docs/warehouse.md:5'},
 {id:'fax',z:'office',k:'old',ic:'doc',n:'Paper orders',s:'the old way',what:'Orders printed on paper.',gone:1,src:'docs/roadmap.md:14'},
 {id:'ci',z:'git',k:'factory',ic:'gha',n:'Pipelines',s:'build, test, deploy',what:'Builds the images and deploys them to the cluster.',src:'.github/workflows/deploy.yml:1'},
 {id:'alerts',z:'mon',k:'radar',ic:'bell',n:'Alerts',s:'wakes up whoever is on call',what:'Rules that turn metrics into alerts.',src:'infra/alerts.tf:1'},
];
// FLOWS = animated journeys; p = path of node ids (or [x,z,height] points), nodes = buildings to highlight
const FLOWS=[
 {id:'order',n:'A customer places an order',steps:[
  {t:'The browser sends the order to the gateway, which passes it to the web application.',p:['customer','gw','web']},
  {t:'The web application calls the orders API, which stores the order.',p:['web','orders','db']},
  {t:'The orders API announces the order on the queue.',p:['orders','queue']},
  {t:'The stock system reads the order through the VPN.',p:['queue','vpn','stock']}]},
 {id:'wipe',n:'Nightly wipe on TEST',steps:[{t:'The pipeline empties the test database every night.',env:'test',p:['ci','db']}]},
 {id:'deploy',n:'Deploy',steps:[{t:'The pipeline deploys a new version to the cluster.',p:['ci','orders']}]},
 {id:'metrics',n:'Metrics',steps:[{t:'The agent sends the metrics; the alert rules read them.',p:['agent','alerts']}]},
 {id:'reports',n:'Reports from the replica',layer:'target',steps:[{t:'Reports will read the copy and not the main database.',p:['db','replica']}]},
];
// INCIDENTS = past outages worth remembering, replayed like flows
const INCIDENTS=[{id:'conn',n:'12 March: orders refused',lesson:'Set a limit on the connection pool.',tk:['SHOP-12'],steps:[
 {t:'A new version opened a connection for every request.',nodes:['orders']},{t:'The database refused new connections and orders failed.',p:['orders','db'],nodes:['orders','db']}]}];
// BOARD = work that has to be done once per environment: [state, what is known]. States: open, wip, blocked, done.
const BOARD=[{id:'pool',n:'Connection pool limit',tk:'SHOP-12',nodes:['orders','db'],env:{test:['done','limit 20, checked with a load test'],prod:['blocked','waits for the change window']}},
 {id:'sub',n:'Dead-letter on the warehouse subscription',tk:'SHOP-31',nodes:['queue_sub'],env:{test:['wip','rule written, not applied'],prod:['open']}}];
