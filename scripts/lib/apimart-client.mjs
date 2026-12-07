// Minimal APIMart client: submit an image or video generation task, poll it to
// completion and download results. Image edits take references inline as
// data URIs; models that only accept public URLs get references uploaded to
// APIMart's short-lived file storage instead.
// API reference: https://docs.apimart.ai/en/api-reference/tasks/status.md

import { randomUUID } from 'node:crypto';
import { createWriteStream } from 'node:fs';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import { setTimeout as sleep } from 'node:timers/promises';

const BASE_URL = 'https://api.apimart.ai/v1';
const RETRYABLE_STATUS = new Set([429, 500, 502, 503, 504]);
const MAX_ATTEMPTS = 5;
const POLL_INTERVAL_MS = 6000;
const POLL_TIMEOUT_MS = 20 * 60 * 1000;
const PENDING_STATUSES = new Set(['submitted', 'pending', 'processing']);
// Inline references of one request may total at most 11 MiB.
const MAX_REFERENCE_BYTES = 11 * 1024 * 1024;
// Uploaded references are kept for this many days; 3 is the free tier.
const UPLOAD_RETENTION_DAYS = 3;

// A failed fetch() carries no status; the reason (a reset connection, a DNS
// failure) is in its cause.
const describeNetworkError = (error) =>
  error.cause ? `${error.message} (${error.cause.code ?? error.cause.message})` : error.message;

// Network failures have no response, so only reads are retried by default. A
// submission is retried only together with its idempotency key, so a request
// that already reached APIMart cannot start a second paid task.
async function fetchWithRetry(url, init, label, { retryNetwork }) {
  for (let attempt = 1; ; attempt++) {
    try {
      return await fetch(url, init);
    } catch (error) {
      if (!retryNetwork || attempt >= MAX_ATTEMPTS) {
        throw new Error(`${label} failed: ${describeNetworkError(error)}`, { cause: error });
      }
      await sleep(2 ** attempt * 1000);
    }
  }
}

export class ApimartClient {
  constructor(apiKey) {
    if (!apiKey) {
      throw new Error('APIMART_API_KEY is not set. Copy .env.example to .env and add your key.');
    }
    this.apiKey = apiKey;
  }

  // Sends a request, retrying rate limits and transient server errors with
  // exponential backoff. POSTs carry one idempotency key across retries.
  async request(method, endpoint, body) {
    const headers = { Authorization: `Bearer ${this.apiKey}` };
    if (body) {
      headers['Content-Type'] = 'application/json';
      headers['Idempotency-Key'] = randomUUID();
    }
    const label = `APIMart ${method} ${endpoint}`;
    for (let attempt = 1; ; attempt++) {
      const response = await fetchWithRetry(
        `${BASE_URL}${endpoint}`,
        { method, headers, body: body ? JSON.stringify(body) : undefined },
        label,
        { retryNetwork: true },
      );
      if (RETRYABLE_STATUS.has(response.status) && attempt < MAX_ATTEMPTS) {
        await sleep(2 ** attempt * 1000);
        continue;
      }
      const text = await response.text();
      if (!response.ok) throw new Error(`${label} failed: HTTP ${response.status} ${text}`);
      const payload = JSON.parse(text);
      if (payload.code !== 200 || !payload.data) {
        throw new Error(`${label} returned an error: ${text}`);
      }
      return payload.data;
    }
  }

  // Uploads a local JPEG reference and returns its public URL. Uploads are
  // free within the account's 3-day allowance, so a retry cannot double-charge.
  async uploadImage(file) {
    const endpoint = `/uploads/images?retention_days=${UPLOAD_RETENTION_DAYS}`;
    const label = `APIMart POST ${endpoint}`;
    const bytes = await readFile(file);
    for (let attempt = 1; ; attempt++) {
      const form = new FormData();
      form.append('file', new Blob([bytes], { type: 'image/jpeg' }), path.basename(file));
      const response = await fetchWithRetry(
        `${BASE_URL}${endpoint}`,
        { method: 'POST', headers: { Authorization: `Bearer ${this.apiKey}` }, body: form },
        label,
        { retryNetwork: true },
      );
      if (RETRYABLE_STATUS.has(response.status) && attempt < MAX_ATTEMPTS) {
        await sleep(2 ** attempt * 1000);
        continue;
      }
      const text = await response.text();
      if (!response.ok) throw new Error(`${label} failed: HTTP ${response.status} ${text}`);
      const { url } = JSON.parse(text);
      if (!url) throw new Error(`${label} returned no url: ${text}`);
      return url;
    }
  }

  // Runs an image generation and returns the output URLs.
  async generateImage(input) {
    const task = await this.runTask('/images/generations', input);
    return task.result?.images?.flatMap((image) => image.url) ?? [];
  }

  // Runs a video generation and returns the output URLs.
  async generateVideo(input) {
    const task = await this.runTask('/videos/generations', input);
    return task.result?.videos?.flatMap((video) => video.url) ?? [];
  }

  async runTask(endpoint, input) {
    const [submitted] = await this.request('POST', endpoint, input);
    const id = submitted?.task_id;
    if (!id) throw new Error(`APIMart POST ${endpoint} returned no task_id`);
    const deadline = Date.now() + POLL_TIMEOUT_MS;

    while (Date.now() < deadline) {
      await sleep(POLL_INTERVAL_MS);
      const task = await this.request('GET', `/tasks/${id}?language=en`);
      if (task.status === 'completed') return task;
      if (!PENDING_STATUSES.has(task.status)) {
        throw new Error(`Task ${id} ${task.status}: ${task.error?.message ?? 'no error message'}`);
      }
    }
    throw new Error(`Task ${id} did not finish within ${POLL_TIMEOUT_MS / 60000} minutes`);
  }
}

// Reads local JPEG references into data URIs, refusing a set over the size
// APIMart accepts in one request.
export async function referenceUris(files) {
  const buffers = await Promise.all(files.map((file) => readFile(file)));
  const total = buffers.reduce((sum, buffer) => sum + buffer.length, 0);
  if (total > MAX_REFERENCE_BYTES) {
    throw new Error(`References total ${total} bytes, over APIMart's ${MAX_REFERENCE_BYTES}-byte limit`);
  }
  return buffers.map((buffer) => `data:image/jpeg;base64,${buffer.toString('base64')}`);
}

export async function download(url, destination) {
  const response = await fetchWithRetry(url, undefined, `Download of ${url}`, { retryNetwork: true });
  if (!response.ok || !response.body) {
    throw new Error(`Download of ${url} failed: HTTP ${response.status}`);
  }
  await pipeline(Readable.fromWeb(response.body), createWriteStream(destination));
}
