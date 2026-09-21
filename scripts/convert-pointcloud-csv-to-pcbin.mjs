#!/usr/bin/env node
/**
 * Convert ICAERUS point cloud CSV (x,y,z,r,g,b per line) to a compact binary file.
 *
 * Output format (.pcbin):
 *   - 16-byte header:
 *       0..3   magic "PCB1"
 *       4..7   uint32 LE version (1)
 *       8..11  uint32 LE pointCount (N)
 *       12..15 uint32 LE flags (bit0: hasRGB)
 *   - positions: N * 3 * float32 LE (x, z, y)  <-- matches current Scene.jsx axis swap
 *   - colors:    N * 3 * uint8 (r, g, b)
 *
 * Usage (PowerShell example):
 *   $env:DIRECTUS_URL="https://directus.icaerusdronemonitoringnoumena.org"
 *   node scripts/convert-pointcloud-csv-to-pcbin.mjs --assetId 45d17da6-0c71-4660-9433-8562f011b24a --out CROPPED_POINTCLOUD_240618_downsampled.pcbin
 *
 * Optional upload + patch:
 *   $env:DIRECTUS_TOKEN="..."
 *   node scripts/convert-pointcloud-csv-to-pcbin.mjs --assetId <id> --out <file.pcbin> --upload --date 2024-06-18 --field pointcloud_rgb
 */

import { createWriteStream, createReadStream, promises as fs } from 'node:fs';
import { basename, dirname, isAbsolute, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import readline from 'node:readline';
import { pipeline } from 'node:stream/promises';
import { Readable } from 'node:stream';

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = resolve(__dirname, '..');

function argValue(name) {
  const i = process.argv.indexOf(name);
  if (i === -1) return null;
  return process.argv[i + 1] ?? null;
}

function hasArg(name) {
  return process.argv.includes(name);
}

function loadDotEnv() {
  try {
    const raw = createReadStream(join(root, '.env'), { encoding: 'utf8' });
    let buf = '';
    raw.on('data', (c) => (buf += c));
    return new Promise((resolveEnv) => {
      raw.on('end', () => {
        for (let line of buf.split('\n')) {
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
        resolveEnv();
      });
      raw.on('error', () => resolveEnv());
    });
  } catch {
    return Promise.resolve();
  }
}

function resolveBaseURL() {
  let baseURL = process.env.DIRECTUS_URL || process.env.VITE_DIRECTUS_URL || '';
  const viteApi = (process.env.VITE_API_URL || '').replace(/\/$/, '');
  if (/^https?:\/\//i.test(viteApi)) baseURL = viteApi;
  baseURL = (baseURL || '').replace(/\/$/, '');
  if (!/^https?:\/\//i.test(baseURL)) {
    throw new Error(
      'Need DIRECTUS_URL set to an absolute URL (Node cannot call Vite proxy "/api").'
    );
  }
  return baseURL;
}

async function request(baseURL, path, { method = 'GET', headers, body } = {}) {
  const url = `${baseURL}${path.startsWith('/') ? path : `/${path}`}`;
  const token = process.env.DIRECTUS_TOKEN || process.env.VITE_DIRECTUS_TOKEN || '';
  const h = { ...(headers || {}) };
  if (token) h.Authorization = `Bearer ${token}`;
  const res = await fetch(url, { method, headers: h, body });
  if (!res.ok) {
    const msg = await res.text().catch(() => '');
    throw new Error(`${res.status} ${res.statusText} (${url}) ${msg ? `- ${msg}` : ''}`.trim());
  }
  return res;
}

function writeHeader({ pointCount }) {
  const header = Buffer.alloc(16);
  header.write('PCB1', 0, 4, 'ascii');
  header.writeUInt32LE(1, 4);
  header.writeUInt32LE(pointCount >>> 0, 8);
  header.writeUInt32LE(1, 12); // hasRGB
  return header;
}

async function convertAssetCsvToPcbin({ baseURL, assetId, outPath }) {
  const outAbs = isAbsolute(outPath) ? outPath : join(root, outPath);
  await fs.mkdir(dirname(outAbs), { recursive: true });

  const tmpDir = join(root, '.tmp-pointcloud');
  await fs.mkdir(tmpDir, { recursive: true });
  const tmpPos = join(tmpDir, `${assetId}.pos.bin`);
  const tmpCol = join(tmpDir, `${assetId}.col.bin`);

  const posStream = createWriteStream(tmpPos);
  const colStream = createWriteStream(tmpCol);

  const res = await request(baseURL, `/assets/${assetId}`, { method: 'GET' });
  if (!res.body) throw new Error('No response body (streaming not supported in this environment).');

  const nodeReadable = Readable.fromWeb(res.body);
  const rl = readline.createInterface({ input: nodeReadable, crlfDelay: Infinity });

  let n = 0;
  let skipped = 0;

  for await (const rawLine of rl) {
    const line = String(rawLine).trim();
    if (!line) continue;
    const parts = line.split(',');
    if (parts.length < 6) {
      skipped += 1;
      continue;
    }
    const x = Number.parseFloat(parts[0]);
    const y = Number.parseFloat(parts[1]);
    const z = Number.parseFloat(parts[2]);
    let r = Number.parseFloat(parts[3]);
    let g = Number.parseFloat(parts[4]);
    let b = Number.parseFloat(parts[5]);

    if (!Number.isFinite(x) || !Number.isFinite(y) || !Number.isFinite(z)) {
      skipped += 1;
      continue;
    }
    if (!Number.isFinite(r) || !Number.isFinite(g) || !Number.isFinite(b)) {
      skipped += 1;
      continue;
    }

    // clamp colors (CSV is 0..255 floats)
    r = Math.min(255, Math.max(0, Math.round(r)));
    g = Math.min(255, Math.max(0, Math.round(g)));
    b = Math.min(255, Math.max(0, Math.round(b)));

    const p = Buffer.allocUnsafe(12);
    // Match Scene.jsx: pointCloudData.push(x, z, y)
    p.writeFloatLE(x, 0);
    p.writeFloatLE(z, 4);
    p.writeFloatLE(y, 8);
    posStream.write(p);

    const c = Buffer.allocUnsafe(3);
    c[0] = r;
    c[1] = g;
    c[2] = b;
    colStream.write(c);

    n += 1;
    if (n % 250000 === 0) {
      process.stderr.write(`\rParsed ${n.toLocaleString()} points…`);
    }
  }

  await new Promise((r) => posStream.end(r));
  await new Promise((r) => colStream.end(r));

  process.stderr.write(`\rParsed ${n.toLocaleString()} points (skipped ${skipped.toLocaleString()}).\n`);

  const header = writeHeader({ pointCount: n });
  const headerPath = join(tmpDir, `${assetId}.hdr.bin`);
  await fs.writeFile(headerPath, header);

  // Concatenate: header + positions + colors
  const outStream = createWriteStream(outAbs);
  await pipeline(createReadStream(headerPath), outStream, { end: false });
  await pipeline(createReadStream(tmpPos), outStream, { end: false });
  await pipeline(createReadStream(tmpCol), outStream);

  const stat = await fs.stat(outAbs);
  return { outAbs, pointCount: n, skipped, bytes: stat.size };
}

async function uploadFileToDirectus({ baseURL, filePath }) {
  const token = process.env.DIRECTUS_TOKEN || '';
  if (!token) throw new Error('DIRECTUS_TOKEN is required for upload.');

  const bytes = await fs.readFile(filePath);
  const name = basename(filePath);
  const form = new FormData();
  form.set('file', new Blob([bytes]), name);

  const res = await request(baseURL, '/files', { method: 'POST', body: form });
  const json = await res.json();
  const id = json?.data?.id;
  if (!id) throw new Error('Upload succeeded but could not read returned file id.');
  return id;
}

async function patchFlightFieldByDate({ baseURL, date, field, fileId }) {
  const token = process.env.DIRECTUS_TOKEN || '';
  if (!token) throw new Error('DIRECTUS_TOKEN is required to patch items.');
  if (!date) throw new Error('--date is required for --upload+patch');
  if (!field) throw new Error('--field is required (pointcloud_rgb|pointcloud_ndvi|pointcloud_nir)');

  const getRes = await request(
    baseURL,
    `/items/icaerus_flights?fields=id&filter[date_flight][_eq]=${encodeURIComponent(date)}&limit=1`,
    { method: 'GET' }
  );
  const getJson = await getRes.json();
  const id = getJson?.data?.[0]?.id;
  if (!id) throw new Error(`No icaerus_flights row found for date_flight=${date}`);

  const body = JSON.stringify({ [field]: fileId });
  await request(baseURL, `/items/icaerus_flights/${id}`, {
    method: 'PATCH',
    headers: { 'content-type': 'application/json' },
    body,
  });
  return id;
}

async function main() {
  await loadDotEnv();
  const baseURL = resolveBaseURL();

  const assetId = argValue('--assetId');
  const out = argValue('--out');
  if (!assetId || !out) {
    console.error('Usage: node scripts/convert-pointcloud-csv-to-pcbin.mjs --assetId <uuid> --out <file.pcbin> [--upload --date YYYY-MM-DD --field pointcloud_rgb]');
    process.exit(1);
  }

  const result = await convertAssetCsvToPcbin({ baseURL, assetId, outPath: out });
  console.log(JSON.stringify({ ...result, baseURL, assetId }, null, 2));

  if (hasArg('--upload')) {
    const date = argValue('--date');
    const field = argValue('--field');
    const uploadedId = await uploadFileToDirectus({ baseURL, filePath: result.outAbs });
    const flightRowId = await patchFlightFieldByDate({ baseURL, date, field, fileId: uploadedId });
    console.log(JSON.stringify({ uploaded_file_id: uploadedId, patched_flight_row_id: flightRowId, date, field }, null, 2));
  }
}

main().catch((e) => {
  console.error(e?.stack || String(e));
  process.exit(1);
});

