import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { enrichProjectsWithSeed, mergeManualProjects, readSeedProjects } from './storage.js';
import type { ProjectRecord } from './types.js';

function makeProject(overrides: Partial<ProjectRecord> = {}): ProjectRecord {
  return {
    id: 'gh-1',
    slug: 'demo-repo',
    source: 'github',
    title: 'Demo Repo',
    purpose: 'Engineering demo',
    usage: '',
    benefits: '',
    features: [],
    tech: ['TypeScript'],
    category: 'أداة',
    status: 'مستودع',
    language: 'TypeScript',
    stars: 0,
    pushedAt: '2026-01-01T00:00:00Z',
    repoUrl: 'https://github.com/alaamohammed864/demo-repo',
    liveUrl: '',
    summarizedAt: '2026-01-01T00:00:00Z',
    ...overrides,
  };
}

test('enrichProjectsWithSeed backfills missing and /api/cover URLs from seed while preserving Blob HTTPS URLs', () => {
  const seedProjects: ProjectRecord[] = [
    makeProject({
      slug: 'refinery-v3',
      imageUrl: '/src/assets/images/refinery_pid_hmi_v3_1796968729453.jpg',
      visualSpec: {
        motif: 'refinery-pid',
        accentHex: '#38BDF8',
        secondaryHex: '#22D3EE',
        modules: ['index.html'],
        seed: 101,
      },
    }),
    makeProject({
      slug: 'new-refinery',
      imageUrl: '/src/assets/images/new_refinery_meshopt_1796968729239.jpg',
    }),
    makeProject({
      slug: 'custom-blob-repo',
      imageUrl: '/src/assets/images/app_pumps_blueprint_1796968750865.jpg',
    }),
  ];

  const blobProjects: ProjectRecord[] = [
    makeProject({ slug: 'refinery-v3', imageUrl: undefined }),
    makeProject({ slug: 'new-refinery', imageUrl: '/api/cover?slug=new-refinery' }),
    makeProject({
      slug: 'custom-blob-repo',
      imageUrl: 'https://abc123.public.blob.vercel-storage.com/covers/custom.png',
    }),
  ];

  const enriched = enrichProjectsWithSeed(blobProjects, seedProjects);
  assert.equal(enriched[0].imageUrl, '/src/assets/images/refinery_pid_hmi_v3_1796968729453.jpg');
  assert.equal(enriched[0].visualSpec?.motif, 'refinery-pid');
  assert.equal(enriched[1].imageUrl, '/src/assets/images/new_refinery_meshopt_1796968729239.jpg');
  assert.equal(enriched[2].imageUrl, 'https://abc123.public.blob.vercel-storage.com/covers/custom.png');
});

test('mergeManualProjects assigns bespoke covers for 3d zme and yamamah station', () => {
  const merged = mergeManualProjects([], [
    { title: '3d zme', purpose: '', category: '', live: '', repo: '', tags: [] },
    { title: 'yamamah station', purpose: '', category: '', live: '', repo: '', tags: [] },
  ]);

  assert.equal(merged.length, 2);
  assert.equal(merged[0].imageUrl, '/src/assets/images/zme_tank_farm_3d_1796502677629.jpg');
  assert.equal(merged[1].imageUrl, '/src/assets/images/yamamah_station_3d_1796968871525.jpg');
});

test('every seed project has a unique existing raster image asset', async () => {
  const seed = await readSeedProjects();
  assert.equal(seed.projects.length, 55);

  const seen = new Set<string>();
  for (const proj of seed.projects) {
    assert.ok(proj.imageUrl, `Missing imageUrl on ${proj.slug}`);
    assert.ok(proj.imageUrl.startsWith('/src/assets/images/'), `Unexpected imageUrl on ${proj.slug}: ${proj.imageUrl}`);
    assert.equal(seen.has(proj.imageUrl), false, `Duplicate imageUrl ${proj.imageUrl}`);
    seen.add(proj.imageUrl);
    const absPath = path.resolve(process.cwd(), proj.imageUrl.slice(1));
    assert.equal(fs.existsSync(absPath), true, `Missing asset on disk for ${proj.slug}: ${absPath}`);
  }
});
