// Homelab Dashboard · Alerts 1.3.0 · Diagnostics run in the administrator's Home Assistant session.
const SERVICES = {
  uptime_kuma: {
    name: "Uptime Kuma",
    icon: "activity",
    title: "Service availability",
    guide: "https://www.home-assistant.io/integrations/uptime_kuma/",
    instructions:
      "In Kuma 2, open Settings → API Keys → Add API Key. Enter the base URL and key in Home Assistant. Add a monitor in Kuma if you have none yet.",
    verify: "Compare one monitor and its current status with Kuma.",
  },
  speedtest_tracker: {
    name: "Speedtest Tracker",
    icon: "gauge",
    title: "Internet speed",
    repo: "metaathron/ha-speedtest-tracker",
    min: "2025.1.0",
    instructions:
      "Create a token in Speedtest Tracker under Settings → API Tokens. Select results:read and use the base URL. Keep the generated webhook ID private. Polling works without sending webhooks. HTTPS on port 8443 needs a matching trusted certificate.",
    verify: "Check the latest completed test in Tracker against the times and speeds here.",
  },
  scrutiny: {
    name: "Scrutiny",
    icon: "drive",
    title: "Drive health",
    repo: "vitals5/ha_scrutiny",
    min: "2026.3.0",
    instructions:
      "Use the Scrutiny web interface URL. Check which drives appear in Scrutiny.",
    verify: "Match one disk, its SMART result and temperature with Scrutiny.",
  },
  beszel: {
    name: "Beszel",
    icon: "server",
    title: "Hosts & containers",
    repo: "maxexcloo/homeassistant-beszel-integration",
    min: "2026.12.3",
    instructions:
      "Connect to Beszel Hub 0.18.0 or newer with a Hub account. Grant the account access to the hosts you want to monitor. Enable container monitoring for Docker details.",
    verify: "Compare the visible systems and CPU values with the Hub.",
  },
  traefik: {
    name: "Traefik",
    icon: "route",
    title: "Reverse proxy",
    repo: "AboveColin/HA-Traefik",
    instructions:
      "Enter the API and optional Prometheus base addresses. Leave off /metrics. Use verified HTTPS when sending credentials.",
    verify: "Check HTTP routers for the API and Configuration reloads for Prometheus.",
  },
};
const DOMAINS = Object.keys(SERVICES);
// A static attribute (for example a monitor type) is insufficient for live coverage.
const LIVE_KEYS = {
  uptime_kuma: ["status", "response_time", "uptime_1d", "uptime_30d", "uptime_365d"],
  speedtest_tracker: [
    "download",
    "upload",
    "ping",
    "packet_loss",
    "last_test_time",
    "healthy",
    "status",
  ],
  scrutiny: ["overall_device_status", "smart_test_result", "last_smart_update", "temperature"],
  beszel: [
    "status",
    "cpu_usage",
    "memory_usage",
    "disk_usage",
    "container_cpu_usage",
    "container_health",
    "container_memory_used",
    "uptime",
  ],
  traefik: [
    "http_routers",
    "http_services",
    "configuration_problem",
    "router_status",
    "router_problem",
    "open_connections",
    "backend_unhealthy",
  ],
};

const glyphs = {
  bell: "M18 9a6 6 0 0 0-12 0c0 6-3 6-3 8h18c0-2-3-2-3-8M10 21h4",
  clock: "M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 7v5l3 2",
  menu: "M3 6h18M3 12h18M3 18h18",
  activity: "M2 12h5l3-9 4 18 3-9h5",
  server:
    "M4 3h16q1 0 1 1v5q0 1-1 1H4q-1 0-1-1V4q0-1 1-1ZM4 14h16q1 0 1 1v5q0 1-1 1H4q-1 0-1-1v-5q0-1 1-1ZM7 6.5h.1M7 17.5h.1M12 10v4",
  drive: "M3 14 6 4h12l3 10M5 12h14q2 0 2 2v4q0 2-2 2H5q-2 0-2-2v-4q0-2 2-2ZM7 16h.2M11 16h.2",
  route:
    "M9 5h6M9 5a3 3 0 1 1-6 0 3 3 0 0 1 6 0ZM21 5a3 3 0 1 1-6 0 3 3 0 0 1 6 0ZM12 5v8q0 5 3 5M21 18a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z",
  gauge:
    "M4 19a10 10 0 1 1 16 0ZM12 5v2M5.5 9l1.4 1.3M12 15l5-6M13.5 15a1.5 1.5 0 1 1-3 0 1.5 1.5 0 0 1 3 0Z",
  refresh: "M21 4v6h-6M3 20v-6h6M4 9a8.5 8.5 0 0 1 16.5 1M20 15A8.5 8.5 0 0 1 3.5 14",
  copy: "M9 8h10q2 0 2 2v9q0 2-2 2H9q-2 0-2-2v-9q0-2 2-2ZM16 4q0-1-2-1H5q-2 0-2 2v10",
  check: "M4 13l5 5L20 6",
  arrow: "M4 12h16m-7-7 7 7-7 7",
  open: "M14 4h6v6M20 4l-9 9M10 5H5q-1 0-1 1v13q0 1 1 1h13q1 0 1-1v-5",
  search: "M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0ZM15 15l6 6",
  alert: "M12 8v5m0 3v.3M11 3 2 19q-.5 1.3 1.2 1.3h17.6q1.7 0 1.2-1.3L13 3q-1-1.6-2 0Z",
  grid: "M3 3h7v7H3ZM14 3h7v7h-7ZM3 14h7v7H3ZM14 14h7v7h-7Z",
  list: "M3 5h.5M3 12h.5M3 19h.5M8 5h13M8 12h13M8 19h13",
  plug: "M8 3v5m8-5v5M5 8h14v3a7 7 0 0 1-14 0ZM12 18v4",
  down: "M5 11l7 7 7-7M12 18V4",
  up: "M5 12l7-7 7 7M12 5v14",
};
const icon = (n) =>
  `<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="${glyphs[n]}"/></svg>`;
const esc = (v) =>
  String(v ?? "").replace(
    /[&<>"']/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c],
  );
const title = (s) =>
  String(s || "")
    .replaceAll("_", " ")
    .replace(/^./, (m) => m.toUpperCase());
const plural = (n, s, p = s + "s") => `${n.toLocaleString()} ${n === 1 ? s : p}`;
const fmt = new Intl.NumberFormat(undefined, { maximumFractionDigits: 2 });
const valid = (s) =>
  s !== undefined &&
  s !== null &&
  !["", "unknown", "unavailable"].includes(String(s).trim().toLowerCase());
const numeric = (e) => (valid(e?.value) && Number.isFinite(Number(e.value)) ? Number(e.value) : null);
const stamp = (x, tz) => {
  const t = new Date(x);
  if (!Number.isFinite(+t)) return "—";
  return t.toLocaleString(undefined, {
    timeZone: tz,
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
};
function minimum(version, required) {
  if (!required) return true;
  const v = String(version).match(/^(\d+)\.(\d+)\.(\d+)(.*)$/);
  if (!v) return false;
  const r = required.split(".").map(Number);
  for (let i = 0; i < 3; i++) {
    if (+v[i + 1] !== r[i]) return +v[i + 1] > r[i];
  }
  return !/a|b|rc|dev/.test(v[4]);
}
function tone(e) {
  if (!e?.real) return "";
  const s = e.raw.replace(/\s+\(/g, "_").replace(/\)$/, ""),
    key = e.key,
    n = numeric(e);
  if (
    [
      "status",
      "router_status",
      "overall_device_status",
      "smart_test_result",
      "container_health",
    ].includes(key)
  ) {
    if (["up", "enabled", "passed", "healthy", "success", "completed", "ok"].includes(s)) return "ok";
    if (
      [
        "down",
        "failed",
        "failed_smart",
        "failed_scrutiny",
        "unhealthy",
        "error",
        "failure",
        "expired",
      ].includes(s)
    )
      return "bad";
    if (["warning", "warning_scrutiny", "pending", "degraded", "disabled"].includes(s)) return "warn";
    return "";
  }
  if (key === "healthy") return s === "off" ? "bad" : s === "on" ? "ok" : "";
  if (["configuration_problem", "router_problem", "backend_unhealthy", "smart_problem"].includes(key))
    return s === "on" ? "bad" : s === "off" ? "ok" : "";
  if (["http_router_errors", "http_service_errors", "failed_services"].includes(key))
    return n > 0 ? "bad" : "";
  if (key === "cert_days_remaining" && n !== null && (!e.unit || e.unit === "d"))
    return n <= 0 ? "bad" : n <= 14 ? "warn" : "";
  if (key === "certificate_expiry" && Number.isFinite(Date.parse(s))) {
    const days = (Date.parse(s) - Date.now()) / 86400000;
    return days <= 0 ? "bad" : days <= 14 ? "warn" : "";
  }
  if (key === "disk_usage" && e.unit === "%" && n >= 90) return "warn";
  return "";
}
const badge = (t, c = "") => `<span class="badge ${c}"><i></i>${esc(t)}</span>`;
function renderValue(e, tz) {
  if (!e?.real) return e?.raw === "unavailable" ? "Unavailable" : e?.raw === "unknown" ? "Unknown" : "—";
  if (
    e.attrs.device_class === "timestamp" ||
    ["last_test_time", "last_smart_update", "certificate_expiry", "container_last_report"].includes(
      e.key,
    )
  )
    return stamp(e.value, tz);
  if (e.id.startsWith("binary_sensor.") && ["on", "off"].includes(e.raw)) {
    const on = e.raw === "on";
    if (e.key === "healthy") return on ? "Healthy" : "Unhealthy";
    if (
      ["configuration_problem", "router_problem", "backend_unhealthy", "smart_problem"].includes(e.key)
    )
      return on ? "Problem" : "Clear";
    return on ? "On" : "Off";
  }
  if (e.key === "container_health" && e.raw === "none") return "No health check";
  if (numeric(e) !== null)
    return fmt.format(+e.value) + (e.unit ? (e.unit === "%" ? "" : " ") + e.unit : "");
  return title(e.value);
}
// The old backend only knows about the legacy hacs entry. A catalog link
// should never be treated as an availability test for the five services.
function installationGuide(meta, hass) {
  if (hass.config?.components?.includes("marketplace") || minimum(meta.version, "2026.11.0")) {
    return {
      name: "Marketplace",
      url: "/marketplace",
      help: "Open <b>Settings → Marketplace</b> and search by project name. If it’s missing, choose <b>Add from link</b> and paste the repository URL. Connect GitHub if prompted. Install the project and restart Home Assistant if requested.",
    };
  }
  if (meta.hacs || hass.config?.components?.includes("hacs")) {
    return {
      name: "HACS",
      url: "/hacs",
      help: "Search HACS for the project. If needed, open <b>HACS → ⋮ → Custom repositories</b>, add its GitHub URL as an integration, then download it and restart Home Assistant.",
    };
  }
  return {
    name: "Installation guide",
    url: "",
    help: "Use the project’s installation guide. After installing, restart Home Assistant if requested.",
  };
}

function transform(meta, hass, results = {}) {
  const catalog = installationGuide(meta, hass);
  const all = [],
    sources = {},
    tz = hass.config?.time_zone;
  for (const d of DOMAINS) {
    const source = meta.sources[d],
      spec = SERVICES[d],
      groups = new Map();
    const loaded = source.entries.includes("loaded"),
      configured = source.entries.length > 0;
    const entities = source.entities.map((record) => {
      const state = loaded && record.loaded !== false ? hass.states[record.id] : null,
        attrs = state?.attributes || {},
        value = state?.state;
      const e = {
        ...record,
        domain: d,
        value,
        raw: String(value ?? "")
          .trim()
          .toLowerCase(),
        real: valid(value),
        unit: attrs.unit_of_measurement || "",
        attrs,
        friendly: attrs.friendly_name || record.id,
      };
      e.tone = tone(e);
      e.flag = e.tone === "bad" || e.tone === "warn";
      e.display = renderValue(e, tz);
      const key = d === "speedtest_tracker" ? e.entry : e.device;
      if (!groups.has(key))
        groups.set(key, {
          name: record.name || spec.name,
          parent: record.parent,
          items: [],
          fields: Object.create(null),
        });
      const g = groups.get(key);
      g.items.push(e);
      if (e.key && (!g.fields[e.key] || (!g.fields[e.key].real && e.real))) g.fields[e.key] = e;
      return e;
    });
    const data = [...groups.values()]
      .map((g) => ({ ...g, flags: g.items.filter((e) => e.flag) }))
      .sort(
        (a, b) =>
          Number(!!b.flags.length) - Number(!!a.flags.length) ||
          a.name.localeCompare(b.name, undefined, { numeric: true }),
      );
    const live = loaded && entities.some((e) => e.real && LIVE_KEYS[d].includes(e.key)),
      flags = entities.filter((e) => e.flag);
    const compatible = minimum(meta.version, spec.min);
    const fail = source.entries.some((s) =>
      ["setup_retry", "setup_error", "failed_unload", "migration_error"].includes(s),
    );
    const apiRead = d === "traefik" && entities.some(e => ["http_routers","http_services"].includes(e.key) && numeric(e) !== null);
    const prom = d === "traefik" ? entities.filter(e => ["config_reloads","open_connections","last_reload"].includes(e.key)) : [];
    const promRead = prom.some(e => e.real);
    const promEnabled = prom.length > 0;
    const partial = apiRead && !promRead && (promEnabled || source.check?.address === "same");
    const hubFailed = d === "beszel" && source.check?.poll_ok === false;
    const stale = d === "beszel" && source.check?.up > 0 && source.check?.fresh === 0;
    const status = fail
      ? live
        ? "Partial setup"
        : "Check setup"
      : hubFailed
        ? "Refresh failed"
        : stale
          ? "No recent stats"
      : partial
        ? "API only"
        : d === "beszel" && source.check?.systems === 0 && loaded && !live
          ? "No systems"
      : live
        ? "Reporting"
        : configured
          ? loaded
            ? "Waiting for data"
            : "Check entry"
          : source.installed
            ? "Ready to add"
            : !compatible
              ? "Check version"
              : "Install needed";
    sources[d] = {
      ...source,
      ...spec,
      domain: d,
      data,
      entities,
      flags,
      live,
      loaded,
      configured,
      fail,
      compatible,
      status,
      apiRead, promRead, promEnabled, test: results[d],
      level: fail || hubFailed ? "bad" : partial || stale ? "warn" : live ? "ok" : configured || (!compatible && !source.installed) ? "warn" : "",
    };
    all.push(...entities);
  }
  return {
    all,
    sources,
    catalog,
    reporting: Object.values(sources).filter((s) => s.live).length,
    flags: all.filter((e) => e.flag),
    unavailable: all.filter((e) => !e.real),
  };
}

function more(e, body, cls = "") {
  return e
    ? `<button class="${cls}" data-action="more" data-id="${esc(e.id)}" title="${esc(e.friendly)} · ${esc(e.id)}">${body}</button>`
    : `<div class="${cls}">${body}</div>`;
}
const see = (d, txt, filter = "all") =>
  `<button class="link" data-action="browse" data-id="${d}" data-filter="${filter}">${esc(txt)} ${icon("arrow")}</button>`;
const connect = (d, label = "Set up") =>
  `<button class="link" data-action="setup" data-id="${d}">${esc(label)} ${icon("arrow")}</button>`;
const nameplate = (s) => `<div class="mark ${s.domain}">${icon(s.icon)}</div>`;
const header = (s, setup = false) =>
  `<div class="lead">${nameplate(s)}<div><div class="caption">${setup ? s.title : s.name}</div><h2>${setup ? s.name : esc(s.title)}</h2></div></div>`;
const smallMetric = (label, e, arrow = "") =>
  more(
    e,
    `<span>${arrow ? icon(arrow) : ""}${label}</span><strong class="${e?.tone || ""}">${esc(e?.display || "—")}</strong>`,
    "metric",
  );
const statusRow = (g, e, info = "", value, classes = "") =>
  more(
    e || g.items[0],
    `<span class="rowname">${esc(g.name)}${info ? `<small>${esc(info)}</small>` : ""}</span>${value ? `<span class="measurement">${esc(value.display)}</span>` : ""}${badge(e?.display || "No status", e?.tone)}`,
    "row " + classes,
  );
const meter = (label, e) => {
  const n = numeric(e),
    show = n !== null && e.unit === "%";
  return more(
    e,
    `<span>${label}<b class="${e?.tone || ""}">${esc(e?.display || "—")}</b></span><i><i class="${e?.tone || ""}" style="width:${show ? Math.min(100, Math.max(0, n)) : 0}%"></i></i>`,
    "meter",
  );
};
const primaryLink = (d, configured) =>
  configured
    ? `/config/integrations/integration/${d}`
    : `/config/integrations/dashboard/add?domain=${d}`;
function barChart(series) {
  if (!series || series.points.length < 2) return "";
  const { points, unit } = series;
  const high = Math.max(...points.map((p) => p.y)),
    low = Math.min(...points.map((p) => p.y));
  const top = high || 1,
    x0 = points[0].t,
    dx = points.at(-1).t - x0 || 1;
  const line = points
    .map(
      (p, i) =>
        `${i ? "L" : "M"}${(((p.t - x0) * 392) / dx + 4).toFixed(1)} ${(60 - (52 * p.y) / top).toFixed(1)}`,
    )
    .join(" ");
  return `<div class="plot"><div class="between"><span>Download · past 24h</span><span>${fmt.format(low)} – ${fmt.format(high)} ${esc(unit)}</span></div><svg viewBox="0 0 400 60" preserveAspectRatio="none" role="img" aria-label="Download history, ${points.length} recorded readings"><path d="M0 30H400M0 59H400" stroke="var(--line)" stroke-dasharray="3 4"/><path d="${line} L396 60 L4 60Z" fill="currentColor" opacity=".10"/><path d="${line}" fill="none" stroke="currentColor" stroke-width="2" vector-effect="non-scaling-stroke" stroke-linejoin="round" stroke-linecap="round"/></svg></div>`;
}
function speedCard(s, series) {
  const gs = s.data.filter((g) => g.fields.download || g.fields.upload || g.fields.ping);
  if (!gs.length) return "";
  return gs
    .map((g) => {
      const f = g.fields;
      const plot =
        series && series.id === f.download?.id && series.unit === f.download?.unit
          ? barChart(series)
          : "";
      return `${gs.length > 1 ? `<h3>${esc(g.name)}</h3>` : ""}<div class="metrics">${smallMetric("Download", f.download, "down")}${smallMetric("Upload", f.upload, "up")}${smallMetric("Ping", f.ping)}</div>
    ${plot || `<p class="history-note">The 24-hour chart appears after Home Assistant records two download readings.</p>`}
    ${f.healthy?.real ? more(f.healthy, `<span>Test health</span>${badge(f.healthy.display, f.healthy.tone)}`, "row") : ""}
    ${f.download_avg?.real ? more(f.download_avg, `<span>Tracker average · download</span><strong>${esc(f.download_avg.display)}</strong>`, "row") : ""}
    <div class="note between">${more(f.last_test_time, `Last test · ${esc(f.last_test_time?.display || "Time unavailable")}`, "plain")}${f.packet_loss?.real ? more(f.packet_loss, `Loss ${esc(f.packet_loss.display)}`, "plain") : ""}</div>`;
    })
    .join("");
}
function kumaCard(s) {
  const gs = s.data.filter((g) => g.fields.status || g.fields.response_time || g.fields.uptime_1d);
  if (!gs.length) return "";
  const up = gs.filter((g) => g.fields.status?.raw === "up").length,
    down = gs.filter((g) => g.fields.status?.raw === "down").length;
  return `<div class="monitor-summary"><strong>${up} <span>/ ${gs.length}</span></strong> monitors up ${down ? badge(`${down} down`, "bad") : ""}</div>
  <div class="bar" aria-hidden="true"><i style="width:${(up / gs.length) * 100}%"></i><i class="bad" style="width:${(down / gs.length) * 100}%"></i></div>
  ${gs
    .slice(0, 4)
    .map((g) => {
      const f = g.fields;
      const info = [
        f.uptime_1d?.real ? `${f.uptime_1d.display} over 24h` : "",
        f.cert_days_remaining?.flag ? `Certificate · ${f.cert_days_remaining.display} left` : "",
      ]
        .filter(Boolean)
        .join(" · ");
      return statusRow(g, f.status, info, f.response_time?.real ? f.response_time : null);
    })
    .join("")}
  ${gs.length > 4 ? see(s.domain, `All ${gs.length} monitors`, "monitors") : ""}`;
}
function beszelCard(s) {
  const hosts = s.data.filter(
    (g) => g.fields.cpu_usage || g.fields.memory_usage || g.fields.disk_usage || g.fields.status,
  );
  const containers = s.data.filter((g) => g.items.some((e) => e.key.startsWith("container_")));
  if (!hosts.length && !containers.length) return "";
  const unhealthy = containers.filter((g) => g.fields.container_health?.raw === "unhealthy");
  return `${hosts
    .slice(0, 6)
    .map((g) => {
      const f = g.fields;
      return `<div class="host"><div class="between"><h3>${esc(g.name)}</h3>${more(f.status, badge(f.status?.display || "No status", f.status?.tone), "plain")}</div>
    <div class="bars">${meter("CPU", f.cpu_usage)}${meter("RAM", f.memory_usage)}${meter("Disk", f.disk_usage)}</div></div>`;
    })
    .join("")}
  ${containers.length ? `<div class="between note">${see(s.domain, plural(containers.length, "container"), "containers")}${unhealthy.length ? badge(`${unhealthy.length} unhealthy`, "bad") : ""}</div>` : `<p class="note">No container sensors detected in Beszel.</p>`}`;
}
function driveCard(s) {
  const gs = s.data.filter(
    (g) => g.fields.overall_device_status || g.fields.smart_test_result || g.fields.temperature,
  );
  if (!gs.length) return "";
  return `<div class="caption between"><span>${plural(gs.length, "drive")} detected</span><span>Temp · Status</span></div>
  ${gs
    .slice(0, 7)
    .map((g) => {
      const f = g.fields;
      const main = f.overall_device_status,
        smart = f.smart_test_result;
      const status = main?.flag ? main : smart?.flag ? smart : main?.real ? main : smart || main;
      const detail = [
        f.capacity?.real ? f.capacity.display : "",
        f.last_smart_update?.real
          ? `SMART · ${f.last_smart_update.display}`
          : smart?.real && main?.real
            ? `SMART · ${smart.display}`
            : "",
      ]
        .filter(Boolean)
        .join(" · ");
      return statusRow(g, status, detail, f.temperature);
    })
    .join("")}`;
}
function proxyCard(s) {
  const nodes = s.data.filter(
    (g) => g.fields.http_routers || g.fields.http_services || g.fields.configuration_problem,
  );
  const routes = s.data.filter((g) => g.fields.router_status || g.fields.router_problem);
  if (!nodes.length && !routes.length) return "";
  return (
    nodes
      .map((g) => {
        const f = g.fields;
        return `${nodes.length > 1 ? `<h3>${esc(g.name)}</h3>` : ""}<div class="metrics">${smallMetric("HTTP routers", f.http_routers)}${smallMetric("HTTP services", f.http_services)}${f.open_connections?.real ? smallMetric("Open connections", f.open_connections) : smallMetric("Router errors", f.http_router_errors)}</div>
    ${s.apiRead && !s.promRead ? `<div class="between note"><span>No Prometheus readings</span>${connect("traefik","Check metrics")}</div>` : ""}
    ${f.configuration_problem ? more(f.configuration_problem, `<span>Configuration</span>${badge(f.configuration_problem.display, f.configuration_problem.tone)}`, "row") : ""}
    ${f.certificate_expiry?.real ? more(f.certificate_expiry, `<span>Next certificate expiry</span><strong class="${f.certificate_expiry.tone}">${esc(f.certificate_expiry.display)}</strong>`, "row") : ""}`;
      })
      .join("") +
    routes
      .filter((g) => g.flags.length)
      .slice(0, 4)
      .map((g) =>
        statusRow(
          g,
          g.fields.router_status || g.fields.router_problem,
          g.flags.map((e) => title(e.key)).join(", "),
        ),
      )
      .join("")
  );
}
function serviceCard(s, series) {
  const body =
    s.loaded && !(s.check && !s.live && ["beszel","traefik"].includes(s.domain)) &&
    {
      speedtest_tracker: speedCard,
      uptime_kuma: kumaCard,
      beszel: beszelCard,
      scrutiny: driveCard,
      traefik: proxyCard,
    }[s.domain](s, series);
  return `<section class="tile ${s.domain}"><div class="between cap">${header(s)}${s.flags.length ? see(s.domain, `${s.flags.length} flagged`, "flags") : badge(s.status, s.level)}</div>
    <div class="flexbody">${body || `<p>${s.fail ? "Home Assistant could not finish setup. Open the integration and check the error." : s.configured ? esc(checkHint(s) || "Open Connections to check the sensor readings.") : s.instructions}</p>`}</div>
    <div class="foot">${s.entities.length ? see(s.domain, plural(s.entities.length, "sensor")) : connect(s.domain, "Connection details")}${s.entities.length ? connect(s.domain, "Setup") : ""}</div>
  </section>`;
}
function copyPart(val, label) {
  return `<div class="copy"><code>${esc(val)}</code><button class="mini" data-action="copy" data-id="${esc(val)}" aria-label="Copy ${label}" title="Copy ${label}">${icon("copy")}</button></div>`;
}
function checkHint(s) {
  const h = s.check;
  if (!h || !s.loaded) return "";
  if (h.polling_off) return "Automatic polling is off. Open the integration’s system options and enable polling.";
  if (s.domain === "beszel") {
    if (h.poll_ok === false) return "The last Hub refresh failed. Check Beszel in Settings → System → Logs.";
    if (h.systems === 0) return "The Hub returned no systems to Home Assistant. Check the Hub URL and the systems shared with the saved account.";
    if (h.active === 0 && h.systems > 0) return "The Hub has systems, but Home Assistant loaded no sensors. Reload the Beszel entry and check the sensor platform logs.";
    if (h.active === 0) return "The saved sensors have no active source. Reload Beszel in Devices & services.";
    if (h.up === 0 && h.systems > 0) return "The Hub reports no online systems. Check the agents in Beszel.";
    if (h.up > 0 && h.fresh === 0) return "No host statistics from the last five minutes. Check recent Hub graphs, account access and clocks.";
    if (!s.live) return "No host or container readings yet. Compare the states below with the Hub.";
    return "";
  }
  if (s.domain === "traefik") {
    if (s.promRead && h.tls) return "";
    if (h.address === "empty") return "The integration has no saved metrics address. The API can still report router counts.";
    if (h.address === "path") return "Remove /metrics from the metrics address. The integration adds this path itself.";
    if (!h.tls) return "Certificate verification is off. Use a trusted HTTPS address and turn verification on.";
    if (h.address === "other") return "The manual test requires matching API and metrics base addresses. Sensor readings still work with separate addresses.";
    if (h.prometheus === false) return "Traefik reports a different metrics provider. Check the Prometheus settings on the reverse proxy.";
    if (!s.promEnabled) return "No enabled instance metrics sensors. Check Open connections or Configuration reloads.";
    return "Test the metrics connection from Home Assistant.";
  }
  return "";
}
function testMessage(r) {
  if (!r) return "";
  if (r.result === "refreshed") {
    if (r.poll_ok === false) return "The Hub refresh failed. Check the Beszel integration log.";
    if (r.systems === 0) return "No systems returned. Check the Hub address and whether the saved account can see your systems.";
    if (r.systems == null) return "Refresh requested. Check the sensor counts again in one minute.";
    return `Hub response · ${r.up} of ${plural(r.systems, "system")} online · ${r.fresh} with recent statistics.`;
  }
  const simple = {
    working: "Checking from Home Assistant…",
    busy: "A check just ran. Wait 10 seconds before trying again.",
    read: "Home Assistant read Prometheus samples. Allow one polling cycle for the sensors to update.",
    settings: "The test requires matching addresses and verified TLS when using credentials. No request was sent.",
    unsupported: "This version does not expose a compatible client. Check the integration’s version and logs.",
    entry: "This test needs one loaded integration entry. Review the entries under Devices & services.",
    failed: "Check failed. Confirm this dashboard update is loaded, then review the integration log.",
  };
  if (simple[r.result]) return simple[r.result];
  if (r.result === "timeout") return "The request timed out. Check the integration log.";
  const label = {
    denied: "Metrics access denied (401 or 403).",
    no_samples: "No Prometheus samples received.", not_found: "Metrics path missing (404).",
    connection: "Connection failed.", client: "Unexpected metrics response.", timeout: "Connection timed out."
  };
  return (label[r.result] || "No metrics response.") + " Check the metrics route and access policy.";
}
function checkBlock(s) {
  const h = s.check;
  if (!h || !s.loaded) return "";
  let label, detail, help;
  if (s.domain === "beszel") {
    label = "Refresh Beszel";
    detail = [
      h.systems != null ? plural(h.systems, "system") + " from Hub" : "",
      plural(h.active, "active sensor"),
      h.fresh != null && h.up > 0 ? h.fresh + " of " + plural(h.up, "online host") + " with recent data" : "",
    ].filter(Boolean).join(" · ");
    help = "Ask the existing Beszel integration for its latest data.";
  } else {
    label = "Test metrics";
    detail = [
      s.apiRead ? "API connected" : "API waiting",
      s.promRead ? "Prometheus connected" : "No metrics readings",
    ].join(" · ");
    help = "Uses the metrics client configured in Home Assistant.";
  }
  const r = s.test;
  const hint = checkHint(s);
  const showHint = !r || h.polling_off || (s.domain === "beszel" && h.systems > 0 && h.poll_ok !== false) || (s.domain === "traefik" && (h.address !== "same" || !h.tls || !s.promEnabled));
  const permitted = s.domain === "beszel" || (h.address === "same" && h.tls);
  return `<section class="diagnosis">
    <b>${esc(detail)}</b>
    ${showHint && hint ? `<p class="explain">${esc(hint)}</p>` : ""}
    ${permitted ? `<button class="link runcheck" data-action="test" data-id="${s.domain}" ${r?.result === "working" ? "disabled" : ""}>${icon("refresh")}${label}</button><p class="tip">${esc(help)}</p>` : ""}
    ${r ? `<div class="check-result" role="status"><small>${r.at ? "Checked " + esc(r.at) : "Connection test"}</small><p>${esc(testMessage(r))}</p></div>` : ""}
  </section>`;
}

function setupCard(s, catalog) {
  const repo = s.repo ? "https://github.com/" + s.repo : null;
  const admin = primaryLink(s.domain, s.configured);
  const guide = `<a class="link" target="_blank" rel="noopener noreferrer" href="${repo || s.guide}">Guide ${icon("open")}</a>`;
  const head = `<div class="between cap">${header(s, true)}${badge(s.status, s.level)}</div>`;
  if (s.configured) {
    const available = s.entities.filter((e) => e.real).length;
    const counts = `${available} of ${plural(s.entities.length, "enabled sensor")} with a reading${s.disabled ? ` · ${s.disabled} disabled` : ""}`;
    const issue = s.fail
      ? "Check the integration’s setup error in Home Assistant."
      : !s.loaded
        ? "Open the integration to check its current state."
        : !s.live
          ? s.check ? "" : "Check live states in Home Assistant and reload the integration if needed."
          : "";
    const stats = s.entities.length
      ? `<div class="note">${counts}</div>`
      : `<div class="note">No enabled sensors found</div>`;
    return `<article class="tile configure linked" id="service-${s.domain}">
      ${head}<div class="flexbody">${stats || ""}${checkBlock(s)}
        ${issue ? `<p class="explain">${issue}</p>` : ""}
      </div>
      <div class="foot">
        <a class="btn" href="${admin}">Manage ${s.name} ${icon("arrow")}</a>
        ${s.entities.length ? see(s.domain, "Sensors") : guide}
      </div></article>`;
  }
  const install = s.installed
    ? `<a class="btn" href="${admin}">Add ${s.name} ${icon("arrow")}</a>`
    : catalog.url
      ? `<a class="btn" href="${catalog.url}">Open ${catalog.name} ${icon("arrow")}</a>`
      : `<a class="btn" target="_blank" rel="noopener noreferrer" href="${repo || s.guide}">Installation guide ${icon("open")}</a>`;
  const example = s.address
    ? `<div class="note example">Example only · Use your server’s LAN IP if needed</div>${copyPart(s.address, s.name + " example address")}`
    : "";
  return `<article class="tile configure" id="service-${s.domain}">${head}
    <div class="flexbody">
      ${!s.compatible ? `<div class="warning">Check compatibility with Home Assistant ${s.min}+ before installing.</div>` : ""}
      <p>${s.instructions}</p>
      ${example}
      <p class="verification">${s.verify}</p>
    </div>
    ${repo && !s.installed ? `<span class="overline">Project repository</span>${copyPart(repo, s.name + " repository URL")}` : ""}
    <div class="foot">${install}${s.installed || catalog.url ? guide : ""}</div>
    </article>`;
}

const diagram = `<svg aria-hidden="true" viewBox="0 0 220 120" class="diagram" fill="none">
  <g stroke="#6dc7b6" stroke-width="1.2" opacity=".55">
    <path d="M-5 14H29Q37 14 37 22V49Q37 57 45 57H95M-5 92H42Q50 92 50 84V81Q50 73 59 73H96M66 6V32Q66 40 74 40H98M96 89H79Q71 89 71 97V125M124 109V125M165 33H175Q184 33 184 24V-3M166 56H224M164 79H190Q199 79 199 88V113"/>
    <circle cx="13" cy="14" r="3" fill="#91e4ce"/><circle cx="21" cy="92" r="3" fill="#91e4ce"/><circle cx="66" cy="10" r="3" fill="#91e4ce"/><circle cx="185" cy="56" r="3" fill="#91e4ce"/><circle cx="199" cy="110" r="3" fill="#91e4ce"/>
  </g>
  <g stroke="#afe9db" fill="#1c514f" stroke-width="1.5"><rect x="92" y="22" width="77" height="22" rx="5"/><rect x="92" y="48" width="77" height="22" rx="5"/><rect x="92" y="74" width="77" height="22" rx="5"/></g>
  <path stroke="#a5e8d8" stroke-width="2" stroke-linecap="round" d="M102 33h22M102 59h22M102 85h22"/>
  <g fill="#e4eb93"><circle cx="157" cy="33" r="3"/><circle cx="157" cy="59" r="3"/><circle cx="157" cy="85" r="3"/></g>
</svg>`;
function hero(titleText, description, count) {
  return `<aside><div class="intro"><div class="overline"><span class="led"></span> HOMELAB &nbsp; / &nbsp; HOME ASSISTANT</div><h2>${esc(titleText)}</h2><p>${esc(description)}</p></div>${diagram}<div class="ring" style="--arc:${count * 20}%"><div><b>${count}<small> / 5</small></b><span>Reporting</span></div></div></aside>`;
}
function overview(m, series) {
  const incomplete = Object.values(m.sources).filter((s) => !s.live);
  const count = m.reporting;
  const countMissing = m.unavailable.length,
    flagged = m.flags.length;
  return (
    hero(
      !count ? "Waiting for data" : flagged ? `${plural(flagged, "sensor")} flagged` : "Lab overview",
      !count
        ? "Add your first integration in Connections."
        : `${plural(m.all.length - countMissing, "sensor")} with a value · ${countMissing} missing or unknown. Open a reading for its history.`,
      count,
    ) +
    (flagged
      ? `<div class="summary warning">${icon("alert")}<div>${m.flags
          .slice(0, 2)
          .map((e) => more(e, `${esc(e.friendly)} · <b>${esc(e.display)}</b>`, "plain"))
          .join("")}</div>${see("all", "Review", "flags")}</div>`
      : "") +
    (incomplete.length
      ? `<div class="summary">${icon("plug")}<span>Waiting for ${incomplete.map((s) => s.name).join(", ")}</span>${connect("", "Connections")}</div>`
      : "") +
    `<div class="grid">${["uptime_kuma", "speedtest_tracker", "beszel", "scrutiny", "traefik"]
      .sort((a, b) => Number(m.sources[b].live) - Number(m.sources[a].live))
      .map((d) => serviceCard(m.sources[d], series))
      .join("")}</div>`
  );
}
function setup(m, meta) {
  const sources = Object.values(m.sources);
  const connected = sources.filter((s) => s.configured).length;
  const missing = sources.some((s) => s.repo && !s.installed && !s.configured);
  const heading = !connected
    ? "Connect your services"
    : sources.every(s => s.status === "Reporting")
      ? "All five are reporting"
      : "Service connections";
  const intro = !connected
    ? "Start with Uptime Kuma, then add the services you want."
    : "Select Sensors to check the readings or Manage to open the integration.";
  const help =
    connected === sources.length
      ? ""
      : `
    <details id="setup-help">
      <summary>Setup help</summary>
      ${missing ? `<p>${m.catalog.help}</p>` : ""}
      <p>Enter credentials in the integration’s setup form. Prefer trusted HTTPS. Local HTTP is unencrypted and should be used only on a trusted network.</p>
    </details>`;
  return (
    hero(heading, intro, m.reporting) +
    `
    <div class="summary"><div class="steps">
      <div class="between statusbar">
        <div class="version"><b>Home Assistant ${esc(meta.version)}</b><span>${connected} of ${sources.length} configured</span></div>
        <button data-action="refresh" class="link">${icon("refresh")} Check again</button>
      </div>
      ${help}
    </div></div>
    <div class="grid setup">${DOMAINS.map((d) => setupCard(m.sources[d], m.catalog)).join("")}</div>`
  );
}

const filters = {
  all: "All states",
  flags: "Flagged",
  missing: "Missing or unknown",
  containers: "Beszel containers",
  monitors: "Kuma monitors",
};
function options(dict, val) {
  return Object.entries(dict)
    .map(([k, s]) => `<option value="${esc(k)}" ${val === k ? "selected" : ""}>${esc(s)}</option>`)
    .join("");
}
function toolbar(p) {
  const src = {
    all: "All integrations",
    ...Object.fromEntries(DOMAINS.map((d) => [d, SERVICES[d].name])),
  };
  return `<div class="filters"><label>${icon("search")}<input type="search" autocomplete="off" id="search" placeholder="Search hosts, sensors or entity IDs" aria-label="Search sensors" value="${esc(p.query)}"></label><select id="domain" aria-label="Integration">${options(src, p.provider)}</select><select id="filter" aria-label="Filter">${options(filters, p.filter)}</select></div><div id="results"></div>`;
}
function sensors(p) {
  const words = p.query.toLowerCase().trim().split(/\s+/);
  const all = p.model.all
    .filter((e) => {
      if (p.provider !== "all" && p.provider !== e.domain) return false;
      if (
        (p.filter === "flags" && !e.flag) ||
        (p.filter === "missing" && e.real) ||
        (p.filter === "containers" && (e.domain !== "beszel" || !e.key.startsWith("container_"))) ||
        (p.filter === "monitors" && (e.domain !== "uptime_kuma" || e.key !== "status"))
      )
        return false;
      const hay = [e.friendly, e.id, e.parent, e.name, e.display, e.key, SERVICES[e.domain].name]
        .join(" ")
        .toLowerCase();
      return words.every((word) => hay.includes(word));
    })
    .sort(
      (a, b) =>
        Number(b.flag) - Number(a.flag) ||
        a.friendly.localeCompare(b.friendly, undefined, { numeric: true }),
    );
  const last = Math.max(0, Math.ceil(all.length / 50) - 1);
  if (p.index > last) p.index = last;
  const offset = p.index * 50;
  const nav = `<div class="between pages"><button class="link" data-action="prev" ${p.index === 0 ? "disabled" : ""}>Previous</button><span>${offset + 1}–${Math.min(all.length, offset + 50)} of ${all.length}</span><button class="link" data-action="next" ${p.index === last ? "disabled" : ""}>Next</button></div>`;
  return `<div class="between"><h2>${plural(all.length, "sensor")}</h2><button class="link" data-action="browse" data-id="all" data-filter="all">Reset filters</button></div>
    <p>Open a reading for Home Assistant details. Flags count individual readings. Review certificates with 14 days or less remaining and disks at 90% usage or more.</p>
    ${
      all.length
        ? `<div class="tile table">${all
            .slice(offset, offset + 50)
            .map((e) =>
              more(
                e,
                `${nameplate({ ...SERVICES[e.domain], domain: e.domain })}<span class="rowname"><small>${esc([SERVICES[e.domain].name, e.parent, e.name].filter((s, i, a) => s && a.indexOf(s) === i).join(" / "))}</small><b>${esc(e.friendly)}</b><small>${esc(e.id)}</small></span><strong class="${e.tone}">${e.flag ? icon("alert") : ""}${esc(e.display)}</strong>`,
                "row reading",
              ),
            )
            .join("")}${last ? nav : ""}</div>`
        : `<div class="tile none"><h3>${p.model.all.length ? "No matches" : "No sensors yet"}</h3>${p.model.all.length ? "Try another integration or reset your filters." : connect("", "Open Connections")}</div>`
    }`;
}

const alertInfo = {
  service:["Uptime Kuma","A monitor reports down."],
  host:["Beszel","A host reports down."],
  container:["Beszel","A health check reports unhealthy."],
  cpu:["Beszel","Host CPU at or above the limit.","%"],
  ram:["Beszel","Host memory at or above the limit.","%"],
  disk:["Beszel","Host disk usage at or above the limit.","%"],
  smart:["Scrutiny","SMART or Scrutiny reports a failure."],
  cert:["Traefik","Next certificate expires within the limit.","days"],
  speed:["Speedtest Tracker","Download below the limit on consecutive tests.","Mbps"],
  proxy:["Traefik","Configuration problem is on."]
};
function alertPanel(p,a){
  if(!a) return '<p>Restart Home Assistant with the complete dashboard update to load alerts.</p>';
  const c=p.alertDraft||a.config;
  const fmt=t=>new Date(t*1000).toLocaleString(undefined,{month:"short",day:"numeric",hour:"numeric",minute:"2-digit"});
  const paused=a.mute>Date.now()/1000;
  const missing=a.config.enabled&&!a.targets.includes(a.config.target);
  const status=!a.config.enabled?"Off":missing?"Phone unavailable":paused?"Paused":a.error?"Check delivery":"On";
  const input=(label,checked,field)=>`<label class="aswitch"><input type="checkbox" data-field="${field}" ${checked?"checked":""}><span>${label}</span></label>`;
  const busy=p.alertBusy?"disabled":"";
  const rows=Object.entries(alertInfo).map(([key,[source,help,unit]])=>{
    const v=c.rules[key], title=a.labels[key], n=a.counts[key];
    const number=(field,caption,min,max,suffix)=>`<label class="anum">${caption}<span><input type="number" inputmode="numeric" min="${min}" max="${max}" step="1" aria-label="${esc(title)} ${caption} (${suffix})" required data-field="${key}.${field}" value="${esc(v[field])}"><small>${suffix}</small></span></label>`;
    return `<div class="arule"><div>${input(esc(title),v.on,key+".on")}<p>${help}</p><small>${source}${n==null?"":n?" · "+plural(n,"reading"):' · <span class="awarn">No reading</span>'}</small></div><div class="afields">${unit?number("limit",key==="cert"?"Within":key==="speed"?"Below":"At least",1,key==="cert"?365:key==="speed"?100000:100,unit):""}${key==="speed"?number("delay","In a row",1,20,"tests"):number("delay","Wait",0,1440,"min")}</div></div>`;
  }).join("");
  return `<div class="alerts">
    <div class="acard aphone"><div class="between"><div class="lead"><span class="amark">${icon("bell")}</span><h2>Phone notifications</h2></div>${badge(status,status==="On"?"ok":status==="Off"?"":"warn")}</div>
    <p>${a.config.enabled?"Automatic alerts go to the saved phone. Send a test to check the selected device.":"Choose your iPhone and send a test. When it arrives, switch alerts on and save."}</p>
    <div class="atarget"><select aria-label="Companion app device" data-field="target"><option value="">Choose a phone</option>${a.targets.map(t=>`<option value="${esc(t)}" ${c.target===t?"selected":""}>${esc(t.slice(11).replaceAll("_"," "))} · notify.${esc(t)}</option>`).join("")}</select><button class="btn" data-action="alert-test" ${busy} ${!a.targets.includes(c.target)?"disabled":""}>Send test</button></div>
    ${!a.targets.length?'<p class="awarn">Open the Home Assistant Companion app on your iPhone, allow notifications and refresh this page.</p>':""}
    ${missing?'<p class="awarn">Your saved phone is missing. Select a registered device or turn alerts off.</p>':""}
    <div class="aswitches">${input("Enable alerts",c.enabled,"enabled")}${input("Notify on recovery",c.recover,"recover")}</div>
    <div class="asave"><button data-action="alert-save" class="btn" ${busy}>Save settings</button><span role="status" id="alertMsg">${esc(p.alertMessage||"")}</span></div>
    ${a.error?`<p class="awarn">${esc(a.error)}</p>`:""}</div>
    <div class="acard apause"><div class="between"><h2>Maintenance</h2>${icon("clock")}</div>
    <p>${paused?"Paused until "+esc(fmt(a.mute))+".":"Pause automatic messages while you work. Ongoing problems are checked when the pause ends."}</p>
    ${paused?`<button class="btn" data-action="alert-resume" ${busy}>Resume now</button>`:`<div class="apills">${[1,4,12,24].map(h=>`<button data-action="alert-pause" data-id="${h}" ${busy} ${!a.config.enabled||p.alertDraft?"disabled":""}>${h}h</button>`).join("")}</div>`}
    <p class="asub">Checks run in Home Assistant every 15 seconds while enabled. You can close this page.</p></div>
    <div class="acard arules"><div class="between"><h2>Alert rules</h2><small>10 rules</small></div><p>Set the wait to 0 for the next check. Missing readings never count as failures or recoveries.</p>${rows}
    <div class="asave"><button class="btn" data-action="alert-save" ${busy}>Save settings</button><button class="link" data-action="alert-discard" ${busy}>Discard edits</button></div></div>
    <div class="asidealerts"><div class="acard"><div class="between"><h2>Active conditions</h2>${badge(String(a.active.length),a.active.length?"warn":"")}</div>
    ${a.active.map(x=>`<div class="aitem"><strong>${esc(x.name)}</strong><p>${esc(a.labels[x.rule])} · ${esc(x.detail)}</p><small>${esc(x.phase)}</small></div>`).join("")||`<p>${a.config.enabled?"No current conditions to show.":"Turn on alerts to start monitoring."}</p>`}</div>
    <div class="acard"><h2>Recent notifications</h2>${a.history.map(x=>`<div class="aitem"><small>${esc(fmt(x.at))}</small><p>${esc(x.line)}</p></div>`).join("")||"<p>Alerts and recoveries sent through Home Assistant will appear here.</p>"}</div></div>
  </div>`;
}

const STYLE = `
/* Show the panel menu only in the narrow layout. */
@media (width > 870px){header button[data-action="menu"]{display:none}}
:host{display:block;height:100%;min-height:0;--bg:#f2f5f6;--card:#fff;--text:#1b303a;--dim:#556975;--line:#dfe7e9;--mint:#086e64;--green:#087154;--danger:#ad3c32;--amber:#92550f;--light:#e2f4ed;--faint:#eef3f5;--cream:#fff3da;--pink:#ffebe6;--accent:#159881;--button:#106759;--shadow:0 2px 3px #172f3604;color:var(--text);background:var(--bg);font:15px/1.45 -apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Arial,sans-serif;font-variant-numeric:tabular-nums;color-scheme:light}
:host([dark]){--bg:#101b22;--card:#192a34;--text:#ecf5f4;--dim:#aec3cb;--line:#304651;--green:#8cdec2;--mint:#80decc;--danger:#ffa99c;--amber:#fed393;--faint:#243b48;--light:#16453d;--cream:#433623;--pink:#492e2c;--button:#117465;color-scheme:dark}
*{box-sizing:border-box}#screen{height:100%;overflow-y:auto;position:relative;container-type:inline-size;background:var(--bg)}main{width:min(1140px,100% - 48px);margin:auto;padding:0 0 max(35px,env(safe-area-inset-bottom))}
h1,h2,h3,p{margin:0;overflow-wrap:anywhere}h1{font-size:23px;letter-spacing:-.7px;line-height:1.2}h2{font-size:19px;letter-spacing:-.45px;line-height:1.25}h3{font-size:16px;letter-spacing:-.2px}p{font-size:14px;color:var(--dim);line-height:1.58}a,button,select,input{font:inherit;color:inherit;-webkit-tap-highlight-color:transparent}a,button{display:inline-flex;gap:7px;align-items:center;cursor:pointer;border:0;text-decoration:none;background:none;padding:0;text-align:left;transition:background .15s}a:focus-visible,button:focus-visible,select:focus-visible,input:focus-visible{outline:3px solid var(--accent);outline-offset:2px}button:disabled{opacity:.4;cursor:default}button svg,a svg,svg{width:20px;height:20px;flex:none}svg{display:block}button.plain,.plain{display:inline-flex;min-height:28px;font-size:inherit}button.plain:hover,.link:hover{text-decoration:underline}.mini{height:39px;width:39px;border-radius:10px;justify-content:center;flex:none}.mini:hover,button.row:hover,button.metric:hover,button.meter:hover{background:var(--faint)}
nav,header,.between,.lead,.tabs,.row,.foot,.summary,.copy,.monitor-summary,.filters,.filters label,.metric span{display:flex;align-items:center;gap:12px;min-width:0}header,.between,.row,.foot{justify-content:space-between}header{padding:20px 0 14px}header>.lead{gap:8px}header .mini:first-child{margin-left:-7px}header .mini:last-child{margin-right:0}.meta{font-size:13px;color:var(--dim)}.tabs{gap:23px;border-bottom:1px solid var(--line);margin-bottom:21px}.tabs button{padding:10px 2px 12px;margin-bottom:-1px;font-weight:600;font-size:14px;color:var(--dim);border-bottom:3px solid transparent}.tabs button[aria-pressed=true]{border-color:var(--mint);color:var(--mint)}.tabs button:hover{color:var(--text)}.tabs svg{width:17px;height:17px}
aside{display:flex;position:relative;align-items:center;gap:22px;background:linear-gradient(110deg,#102f39,#15524e);padding:26px 32px;border-radius:20px;color:white;isolation:isolate;overflow:hidden;min-height:165px;margin-bottom:18px}.intro{flex:1}.intro h2{font-size:clamp(24px,3.2cqw,32px);font-weight:650;letter-spacing:-1px;margin:6px 0}.overline{display:block;font-size:11px;letter-spacing:1.25px;font-weight:680;color:var(--dim);text-transform:uppercase}.intro .overline{color:#a7e4d7;display:flex;align-items:center;gap:7px}.led{width:7px;height:7px;border-radius:50%;background:#dce88f}.intro p{color:#d2e9e7;max-width:535px;font-size:14px}.diagram{width:25%;height:auto;max-height:146px;margin:-14px 12px -14px 0}.ring{display:grid;place-items:center;width:108px;height:108px;flex:none;background:conic-gradient(#bcecae var(--arc),#477677 var(--arc));border-radius:50%;padding:6px}.ring div{display:flex;flex-flow:column;align-items:center;justify-content:center;background:#144648;border-radius:50%;width:100%;height:100%}.ring b{font-size:27px;line-height:1.2;font-weight:650}.ring small{font-size:17px;color:#c4dedb;font-weight:500}.ring span{font-size:12px;color:#c4dedb}
.grid{display:grid;gap:18px;grid-template-columns:repeat(2,minmax(0,1fr))}.tile,.summary{background:var(--card);border:1px solid var(--line);border-radius:18px;box-shadow:var(--shadow);padding:21px 23px;min-width:0}.tile{display:flex;flex-direction:column;scroll-margin-top:16px}.cap{margin:0 0 19px;gap:8px}.mark{display:grid;place-items:center;background:var(--light);color:var(--mint);height:41px;width:41px;border-radius:12px;flex:none}.mark svg{width:23px;height:23px}.mark.beszel{background:#e3edfd;color:#2e5fa9}.mark.traefik{background:#e3f3fa;color:#176987}.mark.speedtest_tracker{background:#eee9fb;color:#6650ab}.mark.scrutiny{background:#fff0d3;color:#915b12}.caption,.note{color:var(--dim);font-size:12px;font-weight:500}.caption{margin-bottom:3px;letter-spacing:.1px}.flexbody{flex:1}.badge{font-size:12px;display:inline-flex;align-items:center;font-weight:600;line-height:1.28;gap:6px;padding:5px 9px;border-radius:14px;background:var(--faint);color:var(--dim);overflow-wrap:anywhere;min-width:0;max-width:45%}.badge i{width:6px;height:6px;border-radius:50%;background:currentColor;flex:none}.ok{color:var(--green)}.warn{color:var(--amber)}.bad{color:var(--danger)}.badge.ok{background:var(--light)}.badge.warn{background:var(--cream)}.badge.bad{background:var(--pink)}.cap .badge{flex:none}.plain .badge{max-width:none}.link,.btn{font-size:13px;font-weight:630;min-height:34px;color:var(--mint);line-height:1.3;justify-content:center}.link svg,.btn svg{height:16px;width:16px}.btn{color:white;background:var(--button);padding:10px 14px;border-radius:10px}.btn:hover{filter:brightness(1.1)}.foot{margin-top:16px;border-top:1px solid var(--line);padding-top:10px;margin-bottom:-7px}.foot .link:last-child:not(:first-child){color:var(--dim)}
.warning{color:var(--amber);background:var(--cream);border-radius:12px;padding:12px 15px;font-size:14px;margin-bottom:14px}.summary{margin:0 0 18px;padding:14px 19px;font-size:14px}.summary>:nth-child(2){flex:1}.summary.warning>div{display:grid;gap:2px;overflow-wrap:anywhere}.summary.warning button.plain{flex-wrap:wrap;column-gap:6px;row-gap:0}.steps{width:100%}.steps p{margin:5px 0}.steps .between{flex-wrap:wrap;gap:4px}.setup .verification{font-size:13px;margin:10px 0 17px}.copy,.outlined{background:var(--faint);border-radius:10px;margin-top:7px;justify-content:space-between;gap:7px;padding-left:11px;min-height:42px}.copy .mini{width:36px;height:36px;color:var(--mint);margin-right:2px}.copy .mini svg{width:17px}.copy code{padding:6px 0;color:var(--text);font-size:12px;user-select:all;line-height:1.5;overflow-wrap:anywhere}.configure .foot{margin-top:15px;padding-top:14px;margin-bottom:0}.configure .note:last-child{margin:12px 0 0}.configure:target{outline:2px solid var(--mint)}.outlined{display:flex;align-items:center}
.row{width:100%;padding:12px 0;min-height:47px;font-size:14px;border-bottom:1px solid var(--line);overflow-wrap:anywhere}.row:last-child{border-bottom:0}.rowname{flex:1;min-width:0;font-weight:580}.rowname small{display:block;color:var(--dim);font-weight:400;font-size:12px;margin:2px 0;overflow-wrap:anywhere}.row .measurement{color:var(--dim);font-size:13px}.monitor-summary{font-size:14px;color:var(--dim);gap:8px}.monitor-summary strong{color:var(--text);font-size:26px;font-weight:640;letter-spacing:-1px}.monitor-summary strong span{font-size:20px;color:var(--dim);font-weight:500}.bar,.meter>i{display:flex;overflow:hidden;height:6px;border-radius:6px;background:var(--faint);width:100%}.bar{margin:5px 0 9px}.bar i,.meter i i{background:var(--accent);height:100%}.meter i i.warn{background:#e29333}.bar i.bad{background:#cf5248}.host{margin:0 0 13px}.host+.host{border-top:1px solid var(--line);padding-top:13px}.bars,.metrics{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:13px;margin:8px 0}.meter,.metric{display:flex;align-items:stretch;flex-direction:column;gap:5px;padding:3px 0 6px;min-width:0;overflow-wrap:anywhere}.meter span{display:flex;align-items:center;justify-content:space-between;font-size:12px;color:var(--dim);gap:3px;flex-wrap:wrap}.meter b{color:var(--text);font-weight:640}.meter b.warn{color:var(--amber)}.meter:nth-child(2)>i i{background:#6684d1}.metric span{gap:2px;color:var(--dim);font-weight:510;font-size:13px}.metric span svg{width:15px;height:15px}.metric strong{font-size:clamp(16px,1.85cqw,21px);font-weight:630;letter-spacing:-.4px}.history-note{margin:16px 0;padding:14px 15px;font-size:13px;border-radius:10px;background:var(--faint)}.plot{margin:14px 0 4px;color:var(--mint)}.plot .between{font-size:12px;color:var(--dim)}.plot svg{margin-top:4px;width:100%;height:65px}.note.between{flex-wrap:wrap;gap:4px;font-size:13px}
.filters{margin-bottom:26px;flex-wrap:wrap;gap:10px}.filters label{position:relative;flex:1;min-width:210px}.filters label svg{position:absolute;left:12px;color:var(--dim)}.filters input,.filters select{min-height:44px;background:var(--card);border:1px solid var(--line);border-radius:11px;font-size:14px;padding:8px 12px;min-width:0}.filters input{width:100%;padding-left:40px}.table{margin:16px 0;padding:5px 14px}.reading{padding:10px;border-radius:6px}.reading strong{max-width:35%;text-align:right}.reading strong svg{display:inline-block;width:16px;height:16px;vertical-align:middle;margin-right:4px}.pages{padding:10px 6px;color:var(--dim);font-size:13px}.none{text-align:center;padding:40px 12px;gap:12px;margin-top:18px}footer{color:var(--dim);font-size:12px;text-align:center;margin:25px 0}.notice{position:fixed;left:50%;bottom:30px;transform:translateX(-50%);background:#18323a;color:white;box-shadow:0 2px 18px #151d2040;padding:10px 16px;border-radius:12px;font-size:14px;z-index:5}.notice:empty{display:none}
.version{display:flex;align-items:center;flex-wrap:wrap;gap:4px 16px}
.version span{color:var(--dim);font-weight:500;font-size:13px}
.steps .statusbar{display:flex;align-items:center;gap:2px 16px;flex-wrap:wrap}
.steps details{margin-top:5px;border-top:1px solid var(--line);padding-top:5px}
.steps summary{cursor:pointer;color:var(--mint);font-size:13px;font-weight:600;line-height:32px;width:fit-content}
.steps summary:focus-visible{outline:2px solid var(--accent);outline-offset:2px}
.setup .linked .note{font-size:14px;margin:0;line-height:1.5}
.setup .linked .cap{margin-bottom:12px}
.explain{margin:8px 0;color:var(--amber)}
.diagnosis{margin-top:13px;padding-top:13px;border-top:1px solid var(--line);font-size:14px;line-height:1.52;overflow-wrap:anywhere}
.diagnosis b{font-weight:600}.diagnosis .runcheck{padding:6px 0;min-height:38px;font-weight:650}.diagnosis .tip{font-size:12px;color:var(--dim)}.diagnosis .explain{margin:6px 0 0}
.check-result{margin-top:12px;border-radius:12px;border:1px solid var(--line);padding:12px 14px;background:var(--faint)}.check-result p{color:var(--text);margin:3px 0}.check-result div,.check-result small{font-size:12px;color:var(--dim)}
.example{margin:10px 0 0}
.configure .foot a,.configure .foot button{min-height:40px}
@container(min-width:816px){.grid:not(.setup)>.tile:last-child:nth-child(odd),.setup>.tile:first-child{grid-column:1/-1}.setup>.tile:first-child{display:grid;grid-template-columns:minmax(0,1fr) 210px;column-gap:28px}.setup>.tile.linked:first-child{grid-template-columns:minmax(0,1fr) auto;align-items:center}.setup>.tile.linked:first-child .cap{grid-column:1;grid-row:1;margin-bottom:6px}.setup>.tile.linked:first-child .foot{grid-column:2;grid-row:1/4;flex-direction:row;align-items:center;gap:20px}.setup>.tile.linked:first-child .flexbody{grid-column:1}.setup>.tile:first-child>.cap,.setup>.tile:first-child>.note{grid-column:1/-1}.setup>.tile:first-child .flexbody{grid-row:2/4}.setup>.tile:first-child .foot{display:flex;flex-direction:column;align-items:stretch;margin:0;padding:0;border:0;gap:3px;justify-content:flex-start}.setup>.tile:first-child .overline{margin:9px 0;text-align:center}.setup>.tile:first-child .verification{margin-bottom:0}}
@container(max-width:920px){.diagram{display:none}.tile{padding:18px}.grid{gap:14px}.mark{width:35px;height:35px}.cap .lead{gap:9px}.cap h2{font-size:17px}.badge{font-size:11px}.metrics,.bars{gap:8px}}
@container(max-width:815px){main{width:min(640px,100% - 28px)}.grid{grid-template-columns:minmax(0,1fr)}.filters label{flex-basis:100%}.filters select{flex:1}.filters select,.filters input{font-size:16px}.metric strong{font-size:19px}}
@container(max-width:555px){main{width:calc(100% - 22px)}header{padding:10px 4px 5px}h1{font-size:21px}.meta{font-size:12px}.tabs{justify-content:space-around;gap:0;margin-bottom:13px}.tabs button{font-size:13px;gap:5px}.tabs svg{width:15px;height:15px}aside{padding:18px 15px;min-height:130px;border-radius:15px;gap:8px;margin-bottom:12px}.intro .overline{font-size:9px;letter-spacing:.6px;gap:4px}.intro h2{font-size:22px;line-height:1.1}.intro p{font-size:13px}.ring{width:74px;height:74px;padding:4px}.ring b{font-size:21px}.ring small{font-size:13px}.ring span{font-size:10px}.summary{padding:11px 14px;gap:6px;flex-wrap:wrap;font-size:13px;margin-bottom:12px}.summary>svg{display:none}.summary>:nth-child(2){flex-basis:100%}.steps .between:not(.statusbar){display:block}.steps p{font-size:13px}.tile{padding:15px;border-radius:15px}.cap{margin-bottom:14px}.badge{font-size:11px;padding:5px 7px;gap:4px}.cap .badge{max-width:37%}.badge i{width:5px;height:5px}.row{gap:7px;font-size:13px}.row .measurement{font-size:12px}.meter span{font-size:11px}.metric strong{font-size:16px;line-height:1.4}.metric span{font-size:12px}.table{padding:4px 10px}.reading .mark{display:none}.reading{padding:9px 0}.rowname small{font-size:11px}.configure .btn{padding:10px 12px}.filters select{font-size:14px;padding:8px}.copy code{font-size:12px}.link,.btn{min-height:38px}}
@container(max-width:370px){.tabs svg,.cap .mark,.meta{display:none}.ring{width:64px;height:64px}.ring span{font-size:9px}.cap .badge{max-width:40%}.tile{padding:12px}.grid{gap:10px}.row .badge{max-width:34%}.metrics,.bars{gap:5px}.metric strong{font-size:15px}.intro .overline{font-size:8px}}
.alerts{display:grid;grid-template-columns:minmax(0,1.75fr) minmax(0,1fr);gap:18px;align-items:start}
.acard{padding:22px;background:var(--card);border:1px solid var(--line);border-radius:19px;box-shadow:var(--shadow);min-width:0;overflow-wrap:anywhere}
.alerts .aphone,.alerts .apause{align-self:stretch}.acard>p{margin:10px 0}.alerts small,.alerts .asub,.asave span{color:var(--dim);font-size:13px}
.alerts .awarn{color:var(--amber)}.alerts .amark{display:grid;place-items:center;border-radius:12px;width:39px;height:39px;background:var(--light);color:var(--mint)}
.atarget,.aswitches,.asave,.apills,.afields,.aswitch,.arule{display:flex;align-items:center;gap:12px}
.atarget{margin:14px 0}.atarget select{flex:1;min-width:0;max-width:100%;text-overflow:ellipsis}
.atarget select,.anum span,.apills button{background:var(--faint);border:1px solid var(--line);border-radius:10px;padding:10px;font-size:14px}
.aswitches,.asave{flex-wrap:wrap;gap:12px 22px;margin-top:18px}.aswitch{font-weight:600;gap:9px;cursor:pointer;font-size:15px}
.aswitch input{margin:0;width:35px;height:21px;appearance:none;border-radius:22px;background:var(--dim);padding:3px;cursor:pointer;flex-shrink:0}
.aswitch input:before{content:"";display:block;height:15px;width:15px;border-radius:50%;background:white}
.aswitch input:checked{background:#128573}.aswitch input:checked:before{transform:translateX(14px)}
.alerts button:disabled{cursor:default;opacity:.5}.apills{gap:7px;margin:19px 0}.apills button{flex:1;justify-content:center;color:var(--mint);font-weight:650}.apills button:enabled:hover{border-color:var(--mint)}
.arule{justify-content:space-between;border-top:1px solid var(--line);padding:16px 0}.arule p{margin:4px 0 1px;font-size:13px}
.arule small{font-size:12px}.afields{gap:8px;flex-shrink:0}.anum{display:grid;gap:4px;font-size:12px;color:var(--dim)}
.anum span{display:flex;align-items:center;gap:3px;padding:7px 8px}.anum input{background:transparent;border:none;max-width:68px;color:var(--text);width:60px;font-size:16px;padding:0}
.asidealerts{display:grid;gap:18px;min-width:0}.aitem{border-top:1px solid var(--line);margin-top:12px;padding-top:12px}.aitem p{margin:3px 0}
@container(max-width:945px){.alerts{grid-template-columns:1fr;gap:13px}.acard{padding:17px}.apills{max-width:380px}}
@container(max-width:590px){.tabs svg{display:none}.tabs button{font-size:13px;gap:0}.acard h2{font-size:17px}.arule{align-items:start;flex-direction:column}.atarget{flex-wrap:wrap}.atarget select{flex-basis:100%;font-size:16px}.aswitches{gap:14px}.alerts .amark{display:none}.afields{width:100%}.anum{flex:1}.anum input{width:100%;flex:1;max-width:none;min-width:0}.anum span{min-width:0}.alerts .btn{min-height:42px}.alerts .asave span{max-width:100%}.alerts .badge{white-space:normal}}
@container(max-width:360px){.tabs button{font-size:12px}}

`;

class HomelabOverview extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this.shadowRoot.innerHTML = `<style>${STYLE}</style><div id="screen"><main>
    <header><div class="lead"><button class="mini" data-action="menu" aria-label="Toggle sidebar">${icon("menu")}</button><h1>Homelab</h1></div><div class="lead"><span id="meta" class="meta">Checking connections</span><button class="mini" id="refresh" data-action="refresh" title="Refresh connections" aria-label="Refresh connections">${icon("refresh")}</button></div></header>
    <nav class="tabs" aria-label="Homelab">${[
      ["overview", "grid"],
      ["sensors", "list"],
      ["connections", "plug"],
      ["alerts","bell"],
    ]
      .map(([t, i]) => `<button data-action="tab" data-id="${t}">${icon(i)}${title(t)}</button>`)
      .join("")}</nav>
    <div id="error" role="alert"></div><div id="body"><p>Reading Home Assistant entities…</p></div>
    <footer>Homelab Dashboard &nbsp; · &nbsp; Administrator view &nbsp; · &nbsp; v1.3.0</footer>
    </main><div role="status" class="notice"></div></div>`;
    this.$ = (s) => this.shadowRoot.querySelector(s);
    this.shadowRoot.addEventListener("click", (e) => this.handleClick(e));
    this.shadowRoot.addEventListener("input", (e) => {
      if(e.target.dataset.field){this.editAlert(e.target);return;}
      if (e.target.id === "search") {
        this.query = e.target.value;
        this.index = 0;
        this.drawResults();
      }
    });
    this.shadowRoot.addEventListener("change", (e) => {
      if(e.target.dataset.field){this.editAlert(e.target);return;}
      if (e.target.id === "domain") {
        this.provider = e.target.value;
        if (["monitors", "containers"].includes(this.filter))
          this.filter = this.$("#filter").value = "all";
      } else if (e.target.id === "filter") {
        this.filter = e.target.value;
        if (["monitors", "containers"].includes(this.filter))
          this.provider = this.$("#domain").value =
            this.filter === "containers" ? "beszel" : "uptime_kuma";
      } else return;
      this.index = 0;
      this.drawResults();
    });
    this.provider = "all";
    this.filter = "all";
    this.index = 0;
    this.query = "";
    this.page = null;
    this.meta = null;
    this.series = null;
    this.ids = [];
    this.updated = 0;
    this.tests = {};
    this.onVisibility = () => {
      if (!document.hidden) this.refresh();
    };
  }
  set hass(value) {
    const old = this._hass;
    this._hass = value;
    if (!this.isConnected || !value) return;
    this.toggleAttribute("dark", !!value.themes?.darkMode);
    if (!old || old.connection !== value.connection || (!old.connected && value.connected)) {
      this.refresh();
      return;
    }
    if (value.connected === false) {
      this.problem("Home Assistant is disconnected. Last readings may be out of date.");
      return;
    }
    if (this.meta && this.ids.some((id) => value.states[id] !== old.states[id])) this.queueRender();
  }
  get hass() {
    return this._hass;
  }
  connectedCallback() {
    clearInterval(this.timer);
    this.timer = setInterval(() => {
      if (!document.hidden) this.refresh();
    }, 60000);
    document.addEventListener("visibilitychange", this.onVisibility);
    if (this.hass) {
      this.toggleAttribute("dark", !!this.hass.themes?.darkMode);
      this.refresh();
    }
  }
  disconnectedCallback() {
    clearInterval(this.timer);
    clearTimeout(this.redraw);
    this.redraw = null;
    clearTimeout(this.messageTimer);
    document.removeEventListener("visibilitychange", this.onVisibility);
  }
  queueRender() {
    if (this.redraw) return;
    this.redraw = setTimeout(() => {
      this.redraw = null;
      if (this.isConnected && this.meta) this.draw();
    }, 450);
  }
  problem(message) {
    this.$("#error").innerHTML = message
      ? `<div class="warning">${esc(message)} <button data-action="refresh" class="link">Try again</button></div>`
      : "";
  }
  notice(message) {
    this.$(".notice").textContent = message;
    clearTimeout(this.messageTimer);
    this.messageTimer = setTimeout(() => (this.$(".notice").textContent = ""), 2600);
  }
  async refresh(manual = false) {
    if (!this.hass || this.busy) return;
    this.busy = true;
    this.$("#refresh").disabled = true;
    try {
      const meta = await this.hass.callWS({ type: "homelab_dashboard/sources" });
      if (!this.isConnected) return;
      this.meta = meta;
      this.ids = DOMAINS.flatMap((d) => meta.sources[d].entities.map((e) => e.id));
      if (!this.page)
        this.page = DOMAINS.some((d) => meta.sources[d].entries.includes("loaded"))
          ? "overview"
          : "connections";
      this.updated = Date.now();
      this.problem("");
      this.draw(manual);
      if (manual) this.notice("Connections refreshed");
    } catch (err) {
      this.problem(
        "Could not read connections. Check Home Assistant and confirm that Homelab Dashboard is loaded for an administrator.",
      );
      if (!this.meta) this.$("#body").innerHTML = "";
      console.warn("Homelab panel", err?.message || err?.code || "unavailable");
    } finally {
      this.busy = false;
      this.$("#refresh").disabled = false;
    }
  }
  async history(force = false) {
    if (this.page !== "overview" || !this.model || this.chartBusy) return;
    if (Array.isArray(this.hass.config?.components) && !this.hass.config.components.includes("history"))
      return;
    const e = this.model.sources.speedtest_tracker.entities.find(
      (e) => e.key === "download" && numeric(e) !== null,
    );
    if (!e) {
      this.series = null;
      return;
    }
    const now = Date.now(),
      last = this.series;
    if (
      !force &&
      last?.id === e.id &&
      last.unit === e.unit &&
      now - last.time < 300000 &&
      (last.value === e.value || now - last.time < 15000)
    )
      return;
    this.chartBusy = true;
    const chart = { time: now, id: e.id, unit: e.unit, value: e.value, points: [] };
    try {
      const data = await this.hass.callWS({
        type: "history/history_during_period",
        entity_ids: [e.id],
        start_time: new Date(now - 86400000).toISOString(),
        end_time: new Date(now).toISOString(),
        no_attributes: false,
        minimal_response: false,
        include_start_time_state: false,
      });
      for (const r of data[e.id] || []) {
        const y = r.s ?? r.state,
          t = Number(r.lu ?? r.lc ?? Date.parse(r.last_updated) / 1000);
        const unit = r.a?.unit_of_measurement ?? r.attributes?.unit_of_measurement ?? e.unit;
        if (
          unit === e.unit &&
          valid(y) &&
          Number.isFinite(+y) &&
          +y >= 0 &&
          Number.isFinite(t) &&
          t >= (now - 86400000) / 1000
        )
          chart.points.push({ t, y: +y });
      }
    } catch {
      /* Recorder or History may be disabled. The current reading still works. */
    } finally {
      this.chartBusy = false;
    }
    this.series = chart;
    if (
      this.isConnected &&
      this.page === "overview" &&
      (chart.points.length > 1 || last?.points.length > 1)
    )
      this.queueRender();
  }
  drawResults() {
    const place = this.$("#results");
    if (place) place.innerHTML = sensors(this);
  }
  draw(force = false) {
    if (!this.meta || !this.page) return;
    this.model = transform(this.meta, this.hass, this.tests);
    const screen = this.$("#screen"),
      scroll = screen.scrollTop,
      active = this.shadowRoot.activeElement;
    const body = this.$("#body");
    this.$("#meta").textContent =
      `Checked ${new Date(this.updated).toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" })}`;
    for (const t of this.shadowRoot.querySelectorAll(".tabs button"))
      t.setAttribute("aria-pressed", t.dataset.id === this.page ? "true" : "false");
    if(this.page==="alerts"){
      const a=this.meta.alerts;
      const hash=JSON.stringify([a,this.alertBusy,this.alertMessage]);
      if(force||!body.querySelector(".alerts")||(!this.alertDraft&&hash!==this.alertHash&&!active?.matches("input,select"))){
        this.alertHash=hash;
        body.innerHTML=alertPanel(this,a);
        if(this.alertBusy) body.querySelectorAll("button,input,select").forEach(el=>el.disabled=true);
      }
    } else if (this.page === "sensors") {
      if (!this.$("#results")) body.innerHTML = toolbar(this);
      this.drawResults();
    } else if (this.page === "connections") {
      const html = setup(this.model, this.meta);
      if (html !== this.lastSetup || !body.querySelector(".setup")) {
        const open = !!this.$("#setup-help")?.open;
        const focused = active?.matches("#setup-help summary");
        body.innerHTML = html;
        if (open && this.$("#setup-help")) this.$("#setup-help").open = true;
        if (focused) this.$("#setup-help summary")?.focus({ preventScroll: true });
      }
      this.lastSetup = html;
    } else {
      body.innerHTML = overview(this.model, this.series);
      this.history(force);
    }
    if (active && active.dataset.action && !active.isConnected) {
      const same = [...body.querySelectorAll("button")].find(
        (b) => b.dataset.id === active.dataset.id && b.dataset.action === active.dataset.action,
      );
      if (same) same.focus({ preventScroll: true });
    }
    screen.scrollTop = scroll;
  }
  toTop() {
    const el = this.$("#screen");
    el.scrollTop = 0;
    if (el.getBoundingClientRect().top < 0) el.scrollIntoView({ block: "start" });
  }
  go(page, focus) {
    if (!this.meta) return;
    this.page = page;
    this.$("#body").innerHTML = "";
    this.draw();
    this.toTop();
    if (focus) {
      const node = this.shadowRoot.getElementById("service-" + focus);
      if (node) {
        node.scrollIntoView({ block: "center" });
        node.querySelector("button, a")?.focus({ preventScroll: true });
      }
    }
  }
  editAlert(el) {
    if(!el.dataset.field || !this.meta?.alerts) return;
    const a=this.meta.alerts;
    if(!this.alertDraft) {
      this.alertDraft=JSON.parse(JSON.stringify(a.config));
      this.editRevision=a.revision;
    }
    const [name,field]=el.dataset.field.split(".");
    const value=el.type==="checkbox"?el.checked:el.type==="number"?(el.value===""?"":Number(el.value)):el.value;
    if(field) this.alertDraft.rules[name][field]=value;
    else this.alertDraft[name]=value;
    this.alertMessage="Unsaved changes";
    this.$("#alertMsg").textContent=this.alertMessage;
    this.$('[data-action="alert-test"]').disabled=!a.targets.includes(this.alertDraft.target)||this.alertBusy;
    this.shadowRoot.querySelectorAll('[data-action="alert-pause"]').forEach(btn=>btn.disabled=true);
  }
  async alertAction(action,id) {
    if(this.alertBusy)return;
    const a=this.meta.alerts,c=this.alertDraft||a.config;
    if(action==="discard"){
      this.alertDraft=null;
      this.alertMessage="Edits discarded";
      this.draw(true);
      return;
    }
    let payload;
    if(action==="save"){
      for(const el of this.shadowRoot.querySelectorAll(".alerts input[type=number]")) if(!el.reportValidity())return;
      if(c.enabled&&!a.targets.includes(c.target)){
        this.alertMessage="Choose your iPhone first.";
        this.$("#alertMsg").textContent=this.alertMessage;
        this.notice(this.alertMessage);return;
      }
      payload={...c,target:a.targets.includes(c.target)?c.target:"",revision:this.alertDraft?this.editRevision:a.revision};
    }else if(action==="test")payload={target:c.target};
    else{
      if(this.alertDraft){this.notice("Save or discard your edits first.");return;}
      payload={revision:a.revision,hours:action==="resume"?0:Number(id)};
      action="pause";
    }
    this.alertBusy=true;
    this.alertMessage=action==="test"?"Requesting test…":"Saving…";
    this.draw(true);
    try{
      const result=await this.hass.callWS({type:"homelab_dashboard/alerts",action,payload});
      this.meta.alerts=result;
      if(action==="save")this.alertDraft=null;
      this.alertMessage=action==="test"?"Test requested. Check your phone.":action==="save"?"Settings saved.":payload.hours?"Notifications paused.":"Notifications resumed.";
    } catch(err) {
      this.alertMessage=err?.message||"Could not complete the request. Check Home Assistant.";
    } finally {
      this.alertBusy=false;
      if(this.isConnected){this.notice(this.alertMessage);this.draw(true);}
    }
  }

  async handleClick(evt) {
    const button = evt.target.closest("button[data-action]");
    if (!button) return;
    const { action, id, filter } = button.dataset;
    if(action.startsWith("alert-")) return this.alertAction(action.slice(6),id);
    if (action === "menu" || action === "more") {
      this.dispatchEvent(
        new CustomEvent(action === "menu" ? "hass-toggle-menu" : "hass-more-info", {
          bubbles: true,
          composed: true,
          detail: action === "more" ? { entityId: id } : {},
        }),
      );
    } else if (action === "test") {
      if (!["beszel","traefik"].includes(id) || this.tests[id]?.result === "working") return;
      this.tests[id] = { result:"working" };
      this.draw();
      try {
        const response = await this.hass.callWS({type:"homelab_dashboard/check",domain:id});
        this.tests[id] = {...response,at:new Date().toLocaleTimeString()};
        await this.refresh();
      } catch {
        this.tests[id] = {result:"failed"};
      }
      if (this.isConnected && this.meta) this.draw();
    } else if (action === "refresh") {
      await this.refresh(true);
    } else if (action === "tab") {
      this.go(id);
    } else if (action === "setup") {
      this.go("connections", id);
    } else if (action === "browse") {
      this.provider = id || "all";
      this.filter = filter || "all";
      this.index = 0;
      this.query = "";
      this.go("sensors");
    } else if (action === "next" || action === "prev") {
      this.index = Math.max(0, this.index + (action === "next" ? 1 : -1));
      this.drawResults();
      this.toTop();
    } else if (action === "copy") {
      try {
        await navigator.clipboard.writeText(id);
        this.notice("Copied");
      } catch {
        const target = button.previousElementSibling,
          range = document.createRange();
        range.selectNodeContents(target);
        const sel = window.getSelection();
        sel.removeAllRanges();
        sel.addRange(range);
        let copied = false;
        try {
          copied = document.execCommand("copy");
        } catch {}
        this.notice(copied ? "Copied" : "Select the address and copy it manually.");
      }
    }
  }
}
if (!customElements.get("homelab-overview-panel"))
  customElements.define("homelab-overview-panel", HomelabOverview);
