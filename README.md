# Homelab Dashboard

![Homelab Dashboard icon](custom_components/homelab_dashboard/brand/icon.png)

A Home Assistant sidebar panel for administrators. Check hosts, containers, drives, network speed and reverse proxy health in one place. Optional phone alerts run in Home Assistant even when the panel is closed.

## Install with HACS

Requires Home Assistant Core 2026.12.3 or newer and HACS. The dashboard is a **custom integration**.

1. In HACS open the three-dot menu and select **Custom repositories**.
2. Add `https://github.com/sljenkins975/ha-homelab-dashboard` as **Integration**.
3. Find **Homelab Dashboard**, download the latest stable version and restart Home Assistant.
4. For a new installation, go to **Settings → Devices & services → Add integration → Homelab Dashboard**. An administrator can now open **Homelab** in the sidebar.

### Migrating from a manual installation

Back up Home Assistant first. Keep the existing integration entry. Move your old `custom_components/homelab_dashboard` folder outside `custom_components` before downloading through HACS. Wait until HACS finishes before restarting. Restore your old folder before restarting if the download fails. The integration domain and local alert storage key are unchanged. Check the footer version and verify the selected phone and rules. Removing the integration entry deletes alert settings and history.

## Connect services

Add any combination of the following integrations in Home Assistant. Open **Connections** to see enabled sensor counts and data availability. Names, hosts and entities come from the current Home Assistant instance.

| Integration | Readings |
| --- | --- |
| [Uptime Kuma](https://www.home-assistant.io/integrations/uptime_kuma/) | Monitor status and response time |
| [Beszel](https://github.com/maxexcloo/homeassistant-beszel-integration) | Host usage, availability and container health |
| [Scrutiny](https://github.com/vitals5/ha_scrutiny) | Drive status, SMART and temperature |
| [Speedtest Tracker](https://github.com/metaathron/ha-speedtest-tracker) | Download, upload, latency and recent download history |
| [Traefik](https://github.com/AboveColin/HA-Traefik) | Routers, services and optional Prometheus metrics |

**Overview** summarizes the available readings. **Sensors** lets you filter entities and open the native Home Assistant detail window. **Connections** uses the existing integrations for optional checks. A manual metrics test requires a single loaded Traefik entry with matching API and metrics base addresses and certificate verification enabled. It refuses credentialed HTTP. Separate endpoint configurations can still display their sensor readings.

## Phone alerts

1. Register a phone through the Home Assistant Companion app and allow notifications.
2. In **Alerts**, select the device, choose **Send test** and confirm the notification on the phone.
3. Review each rule, turn on **Enable alerts** and save. Automatic delivery starts off. Test messages go to the selected device even during maintenance.

The initial rules cover service and host downtime (2 minutes), unhealthy containers (5 minutes), CPU and memory (90% for 10 minutes), disk usage (85%), drive failure, certificate expiry (14 days), slow downloads (3 distinct observed tests under 500 Mbps) and Traefik configuration problems. You can adjust limits and delays, pause automatic notifications for up to 24 hours and toggle recovery messages.

Checks use the latest available readings every 15 seconds. Missing values never count as failures or recoveries. A stopped or missing container may have no health reading. Monitor important endpoints separately. Delivery requires Home Assistant and the mobile notification service to be available. Receipt on the phone is not guaranteed.

## Privacy and maintenance

Settings, notification history and incident state stay in Home Assistant storage. The panel sends no analytics. Optional push notifications can contain device names and measurements and may pass through the mobile push service. Review lock screen settings. Keep credentials in the source integrations. Redact hostnames, URLs, personal names, device identifiers, credentials and raw logs before filing issues.

Use HACS for subsequent updates and restart Home Assistant after updating. Check [release notes](https://github.com/sljenkins975/ha-homelab-dashboard/releases) before upgrading.
