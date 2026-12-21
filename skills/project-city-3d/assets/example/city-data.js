// Invented example: a small web shop. Shows every field; replace all of it with the real project.
const META={title:'Web shop city',lang:'en',issueUrl:'https://example.com/issues/{id}'};

// ZONES = islands: one per network, cloud account, owner or external SaaS
const ZONES=[
 {id:'users',bn:'Outside',t:'THE INTERNET',s:'customers and partners',what:'Everything outside our network.',own:'nobody'},
 {id:'cloud',bn:'Cloud project',t:'CLOUD PROJECT · production',s:'shop-prod',what:'The cloud account that holds the shop.',own:'platform team'},
 {id:'k8s',in:'cloud',bn:'Cluster',t:'KUBERNETES CLUSTER',s:'shop-cluster',what:'Runs the shop applications.',own:'platform team'},
 {id:'office',bn:'Warehouse',t:'WAREHOUSE NETWORK',s:'on-prem',what:'The private network of the warehouse.',own:'warehouse IT'},
 {id:'git',bn:'Git hosting',t:'GIT HOSTING (SaaS)',s:'code and pipelines',sky:1,what:'Where the code lives and the pipelines run.',own:'every team'},
 {id:'mon',bn:'Monitoring',t:'MONITORING (SaaS)',s:'metrics and alerts',sky:1,what:'Metrics, dashboards and alerts.',own:'platform team'},
];
// PLOTS = areas inside a zone: namespaces, environments
const PLOTS=[{id:'shop',z:'k8s',t:'shop',s:'namespace shop'},{id:'ops',z:'k8s',t:'operations',s:'namespace ops',c:0xc9f2de}];
// NODES = buildings: one per real resource
const NODES=[
 {id:'customer',z:'users',k:'person',ic:'user',n:'Customer',s:'buys in the browser',what:'A person who places an order.',src:'README.md:3'},
 {id:'gw',z:'k8s',k:'gate',ic:'gate',n:'Gateway',s:'HTTPS entry to the cluster',what:'Receives every request from outside and picks the application by path.',tech:[['shop-gateway','the Gateway object']],own:'platform team',ops:'404 = no route for that path. 503 = the route exists, the application is down.',src:'k8s/gateway.yaml:1'},
 {id:'web',z:'k8s',plot:'shop',k:'app',ic:'globe',n:'Web application',s:'the pages of the shop',what:'Serves the pages and calls the orders API.',own:'shop team',src:'web/Dockerfile:1'},
 {id:'orders',z:'k8s',plot:'shop',k:'svc',ic:'box',n:'Orders API',s:'takes and stores orders',what:'Checks the order, writes it to the database and announces it on the queue.',tech:[['orders-api','the Deployment']],own:'shop team',ops:'Look at the database connections first.',src:'orders/main.go:12',tk:[['SHOP-12','Too many connections','done'],['SHOP-31','Retry on timeout','wip']]},
 {id:'agent',z:'k8s',plot:'ops',k:'depot',ic:'truck',n:'Metrics agent',s:'collects and forwards metrics',what:'Reads metrics from every pod and sends them to the monitoring service.',src:'k8s/agent.yaml:1'},
 {id:'db',z:'cloud',k:'db',ic:'db',n:'Database',s:'orders and customers',what:'The relational database of the shop.',tech:[['shop-pg','the instance name']],own:'platform team',ops:'Disk usage and open connections.',src:'infra/db.tf:4'},
 {id:'queue',z:'cloud',k:'queue',ic:'kafka',n:'Order queue',s:'orders waiting for the warehouse',what:'Holds each order until the warehouse has read it.',src:'infra/queue.tf:1'},
 {id:'files',z:'cloud',k:'bucket',ic:'bucket',n:'File bucket',s:'product pictures',what:'Storage for pictures and exports.',src:'infra/bucket.tf:1'},
 {id:'secrets',z:'cloud',k:'vault',ic:'key',n:'Secret store',s:'passwords and keys',what:'Applications read their passwords from here.',src:'infra/secrets.tf:1'},
 {id:'replica',z:'cloud',k:'db',ic:'db',n:'Read replica',s:'planned copy for reports',what:'A second database, so reports stop slowing down orders.',layer:'target',src:'docs/roadmap.md:8'},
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
 {id:'deploy',n:'Deploy',steps:[{t:'The pipeline deploys a new version to the cluster.',p:['ci','orders']}]},
 {id:'metrics',n:'Metrics',steps:[{t:'The agent sends the metrics; the alert rules read them.',p:['agent','alerts']}]},
 {id:'reports',n:'Reports from the replica',layer:'target',steps:[{t:'Reports will read the copy and not the main database.',p:['db','replica']}]},
];
// INCIDENTS = past outages worth remembering, replayed like flows
const INCIDENTS=[{id:'conn',n:'12 March: orders refused',lesson:'Set a limit on the connection pool.',tk:['SHOP-12'],steps:[
 {t:'A new version opened a connection for every request.',nodes:['orders']},{t:'The database refused new connections and orders failed.',p:['orders','db'],nodes:['orders','db']}]}];
