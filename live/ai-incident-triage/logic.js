// What can be seen of a service, and the check of a diagnosis, as in agent.py of AI-Incident-Triage-Agent.
const NAMES = ['errors', 'latency', 'requests', 'cpu', 'memory', 'disk', 'connections'], UNIT = { errors: '%', latency: ' ms', requests: ' per minute', cpu: '%', memory: '%', disk: '%', connections: '' };
const isDb = (s) => s.endsWith('-db');
export const lines = ([metrics, logs, changes], service) => [
  ...metrics.map(([before, now], i) => `${NAMES[i]}${NAMES[i] === 'connections' ? ` of ${isDb(service) ? 200 : 100}` : ''}: ${before}${UNIT[NAMES[i]]} an hour ago, ${now}${UNIT[NAMES[i]]} now`),
  ...logs, ...changes.map(([minutes, kind, text]) => `${minutes} minutes ago, ${kind}: ${text}`)];
const metric = (shop, s, name) => shop[s][0][NAMES.indexOf(name)] ?? [0, 0];
export const blames = ([, logs]) => logs.join(' ').match(/call to ([a-z-]+) failed/)?.[1] ?? '';

// Does the named cause fit what was seen? An empty text means yes. `open`: the services that were opened.
export function problem(shop, open, service, cause) {
  if (!open.includes(service)) return `${service} was never opened`;
  const deeper = blames(shop[service]);
  if (deeper) return `${service} only suffers: its log says that the call to ${deeper} failed. Look at ${deeper}`;
  const now = (n) => metric(shop, service, n)[1], [before, requests] = metric(shop, service, 'requests'), changed = shop[service][2].map(([, kind]) => kind), log = shop[service][1].join(' ').toLowerCase();
  const fits = {
    'bad deploy': changed.includes('deploy') && now('errors') >= 5,
    'bad config': changed.includes('config') && now('errors') >= 5,
    'connection leak': now('connections') >= 0.95 * (isDb(service) ? 200 : 100),
    'memory leak': now('memory') >= 90,
    'disk full': now('disk') >= 95,
    'expired certificate': log.includes('certificate'),
    'provider down': service === 'card-gateway' && now('errors') >= 20,
    'traffic spike': before > 0 && requests >= 2 * before,
    'slow query': isDb(service) && log.includes('query'),
    'false alarm': open.every((s) => metric(shop, s, 'errors')[1] < 5),
  };
  return fits[cause] ? '' : `'${cause}' does not fit the metrics, logs and changes of ${service}`;
}
