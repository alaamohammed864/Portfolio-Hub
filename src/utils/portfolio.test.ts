import assert from 'node:assert/strict';
import test from 'node:test';
import type { PortfolioProject } from '../types/portfolio';
import {
  computePortfolioStats,
  extractAvailableLanguages,
  filterAndSortProjects,
  formatIsoDateShort,
  getProjectDeploymentInfo,
  getSafeExternalUrl,
  getVercelProjectLink,
  selectFeaturedProjects,
  selectLatestPublished,
} from './portfolio';

const SAMPLE_PROJECTS: PortfolioProject[] = [
  {
    id: '1',
    slug: 'varnholt-refinery-digital-twin',
    source: 'hybrid',
    title: 'التوأم الرقمي لمصفاة',
    purpose: 'محاكاة ثلاثية الأبعاد بوضع WALK MODE',
    usage: 'استعراض المصفاة والتجول الحر',
    benefits: 'فهم تدفق العمليات الهندسية',
    features: ['وضع التجول الحر', 'عرض P&ID'],
    tech: ['Three.js', 'HTML'],
    category: 'محاكاة هندسية',
    status: 'منشور',
    language: 'HTML',
    stars: 4,
    pushedAt: '2026-12-05T06:22:22Z',
    repoUrl: 'https://github.com/alaamohammed864/varnholt-refinery-digital-twin',
    liveUrl: 'https://varnholt-refinery-digital-twin.vercel.app',
    summarizedAt: '2026-12-05T07:00:00Z',
  },
  {
    id: '2',
    slug: 'Centrifugal-Pump-Academy',
    source: 'github',
    title: 'Centrifugal-Pump-Academy',
    purpose: 'تعليم تفاعلي لمضخات الطرد المركزي',
    usage: '',
    benefits: '',
    features: [],
    tech: ['HTML'],
    category: 'تعليم',
    status: 'منشور',
    language: 'HTML',
    stars: 9,
    pushedAt: '2026-11-21T05:41:00Z',
    repoUrl: 'https://github.com/alaamohammed864/Centrifugal-Pump-Academy',
    liveUrl: 'https://centrifugal-pump-academy.vercel.app',
    summarizedAt: null,
  },
  {
    id: '3',
    slug: 'New-app-x-ray',
    source: 'hybrid',
    title: 'عدسة التشريح',
    purpose: 'تطبيق ويب عربي تعليمي يعمل دون إنترنت على أندرويد',
    usage: '',
    benefits: '',
    features: [],
    tech: ['أندرويد', 'تعليم'],
    category: 'تعليم',
    status: 'مشروع يدوي',
    language: 'Kotlin',
    stars: 1,
    pushedAt: '2026-11-29T17:32:54Z',
    repoUrl: 'https://github.com/alaamohammed864/New-app-x-ray',
    liveUrl: '',
    summarizedAt: null,
  },
];

test('getSafeExternalUrl permits http/https and rejects javascript/invalid URLs', () => {
  assert.equal(getSafeExternalUrl('https://vercel.com/alaamohammed864s-projects'), 'https://vercel.com/alaamohammed864s-projects');
  assert.equal(getSafeExternalUrl('javascript:alert(1)'), '');
  assert.equal(getSafeExternalUrl('data:text/html,hi'), '');
  assert.equal(getSafeExternalUrl(''), '');
});

test('getVercelProjectLink derives Vercel team dashboard URL from live *.vercel.app URL', () => {
  assert.equal(
    getVercelProjectLink(SAMPLE_PROJECTS[0]),
    'https://vercel.com/alaamohammed864s-projects/varnholt-refinery-digital-twin'
  );
  assert.equal(getVercelProjectLink(SAMPLE_PROJECTS[2]), '');
});

test('getProjectDeploymentInfo distinguishes Vercel sites, other web sites, and mobile apps', () => {
  const vercelInfo = getProjectDeploymentInfo(SAMPLE_PROJECTS[0]);
  assert.equal(vercelInfo.kind, 'vercel');
  assert.equal(vercelInfo.hostLabel, 'varnholt-refinery-digital-twin.vercel.app');

  const webInfo = getProjectDeploymentInfo({
    ...SAMPLE_PROJECTS[2],
    liveUrl: 'https://alaamohammed864.github.io/Came-partial/',
  });
  assert.equal(webInfo.kind, 'web');
  assert.equal(webInfo.hostLabel, 'alaamohammed864.github.io');

  const mobileInfo = getProjectDeploymentInfo(SAMPLE_PROJECTS[2]);
  assert.equal(mobileInfo.kind, 'mobile');
  assert.equal(mobileInfo.hostLabel, '');
  assert.equal(mobileInfo.repoUrl, 'https://github.com/alaamohammed864/New-app-x-ray');
});

test('computePortfolioStats calculates counts accurately', () => {
  const stats = computePortfolioStats(SAMPLE_PROJECTS, '2026-12-05T15:30:00Z');
  assert.equal(stats.totalProjects, 3);
  assert.equal(stats.totalRepos, 3);
  assert.equal(stats.uniqueLanguages, 2);
  assert.equal(stats.liveCount, 2);
  assert.equal(formatIsoDateShort(stats.lastUpdatedIso), '2026-12-05');
});

test('filterAndSortProjects filters by search, category, language, and liveMode', () => {
  const liveOnly = filterAndSortProjects(SAMPLE_PROJECTS, {
    query: '',
    category: 'الكل',
    language: 'الكل',
    liveMode: 'live',
    sortMode: 'newest',
  });
  assert.equal(liveOnly.length, 2);
  assert.equal(liveOnly[0].id, '1');

  const searchArabic = filterAndSortProjects(SAMPLE_PROJECTS, {
    query: 'تشريح',
    category: 'الكل',
    language: 'الكل',
    liveMode: 'all',
    sortMode: 'newest',
  });
  assert.equal(searchArabic.length, 1);
  assert.equal(searchArabic[0].id, '3');

  const byStars = filterAndSortProjects(SAMPLE_PROJECTS, {
    query: '',
    category: 'الكل',
    language: 'الكل',
    liveMode: 'all',
    sortMode: 'stars',
  });
  assert.equal(byStars[0].id, '2');

  const byFeatured = filterAndSortProjects(SAMPLE_PROJECTS, {
    query: '',
    category: 'الكل',
    language: 'الكل',
    liveMode: 'all',
    sortMode: 'featured',
  });
  assert.equal(byFeatured[0].slug, 'varnholt-refinery-digital-twin');
  assert.equal(byFeatured[1].slug, 'Centrifugal-Pump-Academy');
});

test('extractAvailableLanguages returns sorted unique languages', () => {
  const langs = extractAvailableLanguages(SAMPLE_PROJECTS);
  assert.equal(langs.length, 2);
  assert.equal(langs[0], 'HTML');
});

test('selectFeaturedProjects and selectLatestPublished return deterministic lists', () => {
  const featured = selectFeaturedProjects(SAMPLE_PROJECTS, 3);
  assert.equal(featured.length, 3);
  assert.equal(featured[0].slug, 'varnholt-refinery-digital-twin');

  const latest = selectLatestPublished(SAMPLE_PROJECTS, 2);
  assert.equal(latest.length, 2);
  assert.equal(latest[0].id, '1');
  assert.equal(latest[1].id, '3');
});
