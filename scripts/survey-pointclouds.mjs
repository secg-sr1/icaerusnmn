#!/usr/bin/env node
/**
 * Survey point clouds used by the Model page (Scene.jsx):
 * - GET /items/icaerus_flights → pointcloud_rgb, pointcloud_ndvi, pointcloud_nir
 * - GET /files/:id per unique asset for filename + size (no full download)
 *
 * Usage:
 *   node scripts/survey-pointclouds.mjs
 *   node scripts/survey-pointclouds.mjs --json
 *
 * Env (from .env at repo root or export manually):
 *   DIRECTUS_URL         — absolute Directus base URL (recommended for this script)
 *   VITE_API_URL           — used if it is already absolute (https://...)
 *   DIRECTUS_TOKEN       — optional Bearer token if collections/files are not public
 *
 * Note: In dev, VITE_API_URL is often "/api" (Vite proxy). Node cannot call that;
 * set DIRECTUS_URL to the real server (see vite.config.js proxy target) or pass
 * DIRECTUS_URL=https://your-directus.host when running this script.
 */

import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = join(__dirname, '..');

function loadDotEnv() {
  try {
    const raw = readFileSync(join(root, '.env'), 'utf8');
    for (let line of raw.split('\n')) {
      line = line.trim();
      if (!line || line.startsWith('#')) continue;
      const eq = line.indexOf('=');
      if (eq === -1) continue;
      const key = line.slice(0, eq).trim();
      let val = line.slice(eq + 1).trim();
      if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
        val = val.slice(1, -1);
      }
      if (!(key in process.env)) process.env[key] = val;
    }
  } catch {
    // no .env — rely on process.env only
  }
}

function fmtBytes(n) {
  if (n == null || Number.isNaN(n)) return '—';
  if (n < 1024) return `${n} B`;
  if (n < 1024 ** 2) return `${(n / 1024).toFixed(1)} KB`;
  if (n < 1024 ** 3) return `${(n / 1024 ** 2).toFixed(1)} MB`;
  return `${(n / 1024 ** 3).toFixed(2)} GB`;
}

async function main() {
  const jsonOut = process.argv.includes('--json');
  loadDotEnv();

  let baseURL =
    process.env.DIRECTUS_URL ||
    process.env.VITE_DIRECTUS_URL ||
    '';

  const viteApi = (process.env.VITE_API_URL || '').replace(/\/$/, '');
  if (/^https?:\/\//i.test(viteApi)) {
    baseURL = viteApi;
  }

  baseURL = baseURL.replace(/\/$/, '');

  if (!baseURL || !/^https?:\/\//i.test(baseURL)) {
    console.error(
      'Need an absolute Directus URL for Node (fetch).\n' +
        '  Example: DIRECTUS_URL=https://directus.example.com npm run survey:pointclouds\n' +
        'If VITE_API_URL is only "/api", set DIRECTUS_URL to your real Directus host (same as vite proxy target).'
    );
    process.exit(1);
  }

  const token = process.env.DIRECTUS_TOKEN || process.env.VITE_DIRECTUS_TOKEN || '';

  async function request(path, { method = 'GET', headers = {} } = {}) {
    const url = `${baseURL}${path.startsWith('/') ? path : `/${path}`}`;
    const h = { ...headers };
    if (token) h.Authorization = `Bearer ${token}`;
    const res = await fetch(url, { method, headers: h });
    const text = await res.text();
    let body = null;
    try {
      body = text ? JSON.parse(text) : null;
    } catch {
      body = text;
    }
    if (!res.ok) {
      const msg = typeof body === 'object' && body?.errors?.[0]?.message
        ? body.errors[0].message
        : `${res.status} ${res.statusText}`;
      const err = new Error(`${msg} (${url})`);
      err.status = res.status;
      throw err;
    }
    return body;
  }

  /** @returns {Promise<{ size: number|null, filename: string|null, type: string|null, source: string }>} */
  async function fileMeta(id) {
    try {
      const data = await request(
        `/files/${id}?fields=id,filename_disk,filename_download,type,filesize`
      );
      const f = data?.data;
      return {
        size: typeof f?.filesize === 'number' ? f.filesize : null,
        filename: f?.filename_download || f?.filename_disk || null,
        type: f?.type || null,
        source: 'GET /files/:id',
      };
    } catch {
      try {
        const url = `${baseURL}/assets/${id}`;
        const h = token ? { Authorization: `Bearer ${token}` } : {};
        const res = await fetch(url, { method: 'HEAD', headers: h });
        const len = res.headers.get('content-length');
        return {
          size: len ? parseInt(len, 10) : null,
          filename: null,
          type: res.headers.get('content-type'),
          source: 'HEAD /assets/:id',
        };
      } catch (e2) {
        return {
          size: null,
          filename: null,
          type: null,
          source: `error: ${e2.message}`,
        };
      }
    }
  }

  let flightsRes;
  try {
    flightsRes = await request(
      '/items/icaerus_flights?fields=date_flight,pointcloud_rgb,pointcloud_ndvi,pointcloud_nir&limit=-1&sort=date_flight'
    );
  } catch (e) {
    console.error('Failed to load icaerus_flights:', e.message);
    console.error('If this is 403, set DIRECTUS_TOKEN to a static token with read access.');
    process.exit(1);
  }

  const rows = flightsRes?.data ?? [];
  const assetIds = new Set();
  for (const r of rows) {
    if (r.pointcloud_rgb) assetIds.add(r.pointcloud_rgb);
    if (r.pointcloud_ndvi) assetIds.add(r.pointcloud_ndvi);
    if (r.pointcloud_nir) assetIds.add(r.pointcloud_nir);
  }

  const metaById = new Map();
  let i = 0;
  for (const id of assetIds) {
    i += 1;
    if (!jsonOut) process.stderr.write(`\rResolving files ${i}/${assetIds.size}…`);
    metaById.set(id, await fileMeta(id));
  }
  if (!jsonOut && assetIds.size) process.stderr.write('\r' + ' '.repeat(40) + '\r');

  const report = rows.map((r) => ({
    date_flight: r.date_flight,
    pointcloud_rgb: r.pointcloud_rgb,
    pointcloud_ndvi: r.pointcloud_ndvi,
    pointcloud_nir: r.pointcloud_nir,
    rgb_ok: !!r.pointcloud_rgb,
    ndvi_ok: !!r.pointcloud_ndvi,
    nir_ok: !!r.pointcloud_nir,
    rgb_size: r.pointcloud_rgb ? metaById.get(r.pointcloud_rgb)?.size ?? null : null,
    ndvi_size: r.pointcloud_ndvi ? metaById.get(r.pointcloud_ndvi)?.size ?? null : null,
    nir_size: r.pointcloud_nir ? metaById.get(r.pointcloud_nir)?.size ?? null : null,
    rgb_meta: r.pointcloud_rgb ? metaById.get(r.pointcloud_rgb) : null,
    ndvi_meta: r.pointcloud_ndvi ? metaById.get(r.pointcloud_ndvi) : null,
    nir_meta: r.pointcloud_nir ? metaById.get(r.pointcloud_nir) : null,
  }));

  const totals = {
    baseURL,
    flight_count: rows.length,
    unique_asset_ids: assetIds.size,
    bytes_rgb: report.reduce((s, x) => s + (x.rgb_size || 0), 0),
    bytes_ndvi: report.reduce((s, x) => s + (x.ndvi_size || 0), 0),
    bytes_nir: report.reduce((s, x) => s + (x.nir_size || 0), 0),
  };

  if (jsonOut) {
    console.log(JSON.stringify({ totals, flights: report, assets: Object.fromEntries(metaById) }, null, 2));
    return;
  }

  console.log(`Directus: ${baseURL}`);
  console.log(`Flights: ${totals.flight_count}   Unique point-cloud file IDs: ${totals.unique_asset_ids}`);
  console.log('');

  const col = (s, w) => String(s).padEnd(w).slice(0, w);
  console.log(
    col('date_flight', 14) +
      col('RGB', 10) +
      col('NDVI', 10) +
      col('NIR', 10) +
      col('RGB size', 12) +
      col('NDVI size', 12) +
      col('NIR size', 12)
  );
  console.log('-'.repeat(80));

  for (const x of report) {
    const rgb = x.rgb_ok ? 'yes' : '—';
    const ndvi = x.ndvi_ok ? 'yes' : '—';
    const nir = x.nir_ok ? 'yes' : '—';
    console.log(
      col(x.date_flight ?? '—', 14) +
        col(rgb, 10) +
        col(ndvi, 10) +
        col(nir, 10) +
        col(fmtBytes(x.rgb_size), 12) +
        col(fmtBytes(x.ndvi_size), 12) +
        col(fmtBytes(x.nir_size), 12)
    );
  }

  console.log('');
  console.log('Sum of reported file sizes per column (sum over flights; shared IDs counted multiple times):');
  console.log(`  RGB:  ${fmtBytes(totals.bytes_rgb)}`);
  console.log(`  NDVI: ${fmtBytes(totals.bytes_ndvi)}`);
  console.log(`  NIR:  ${fmtBytes(totals.bytes_nir)}`);
  console.log('');
  console.log('Asset detail (first resolution source wins):');
  for (const [id, m] of metaById) {
    console.log(`  ${id}  ${fmtBytes(m.size)}  ${m.filename || ''}  [${m.source}]`);
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
