#!/usr/bin/env node
/*
 * Start the isolated Peak Lab TEST WordPress (WordPress Playground, no Docker):
 * WooCommerce + NVM Headless Core 2.3.13 (read-only copy of the live plugin in
 * .local/wordpress/plugins) + Peak Lab's real catalogue with the live ids.
 *
 *   npm run wp:test        → http://127.0.0.1:9400 (admin / password)
 *
 * Then in .env.local:
 *   WOOCOMMERCE_URL=http://127.0.0.1:9400
 *   NVM_BRIDGE_KEY=<contents of .local/wordpress/config/bridge-key.txt>
 *
 * Everything lives in .local/wordpress (git-ignored). Delete .local/wordpress/site
 * to start over. Never points at, or sends anything to, peaklabpeptides.com.
 */
import { spawn } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { randomBytes } from "node:crypto";
import path from "node:path";

const root = process.cwd();
const local = path.join(root, ".local", "wordpress");
const site = path.join(local, "site");
const config = path.join(local, "config");
const plugin = path.join(local, "plugins", "nvm-headless-bridge");
const keyFile = path.join(config, "bridge-key.txt");

if (!existsSync(path.join(plugin, "nvm-headless-bridge.php"))) {
  console.error(`NVM Headless Core missing in ${plugin}. Copy the plugin there first.`);
  process.exit(1);
}
mkdirSync(site, { recursive: true });
mkdirSync(config, { recursive: true });
if (!existsSync(keyFile)) writeFileSync(keyFile, randomBytes(32).toString("hex"));

const installed = existsSync(path.join(site, "wp-load.php"));
const args = [
  "-y", "@wp-playground/cli@latest", "server",
  "--port", "9400",
  "--php", "8.2",
  "--blueprint", path.join(root, "tests", "wordpress", "peak-lab", "blueprint.json"),
  "--mount-dir-before-install", site, "/wordpress",
  "--mount-dir", plugin, "/wordpress/wp-content/plugins/nvm-headless-bridge",
  "--mount-dir", path.join(root, "tests", "wordpress", "peak-lab", "mu-plugins"), "/wordpress/wp-content/mu-plugins",
  "--mount-dir", path.join(root, "tests", "wordpress", "peak-lab"), "/peaklab-test",
  "--mount-dir", path.join(root, "fixtures", "store-api"), "/peaklab-catalog",
  "--mount-dir", config, "/peaklab-config",
  "--wordpress-install-mode", installed ? "install-from-existing-files-if-needed" : "download-and-install",
];
console.log(`Peak Lab TEST WordPress (${installed ? "existing site" : "first install"}) → http://127.0.0.1:9400`);
// On Windows npx runs through a shell: quote paths (this project's path has spaces).
const shell = process.platform === "win32";
const quoted = shell ? args.map((arg) => (/[\s"]/.test(arg) ? `"${arg.replace(/"/g, '\\"')}"` : arg)) : args;
const child = spawn("npx", quoted, { stdio: "inherit", shell });
child.on("exit", (code) => process.exit(code ?? 0));
