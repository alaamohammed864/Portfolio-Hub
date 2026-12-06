import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildRepoCoverPrompt,
  normalizeCategory,
  parseAndValidateSummary,
  sanitizeCoverSlug,
  sanitizeHttpUrl,
  sanitizePlainText,
} from './sanitize';

test('sanitizePlainText strips HTML tags and control characters', () => {
  const dirty = '<script>alert(1)</script> مرحباً <b>بالعالم</b>\u0007';
  assert.equal(sanitizePlainText(dirty), 'alert(1) مرحباً بالعالم');
});

test('sanitizeHttpUrl accepts http/https and rejects unsafe schemes', () => {
  assert.equal(sanitizeHttpUrl('https://github.com/alaamohammed864'), 'https://github.com/alaamohammed864');
  assert.equal(sanitizeHttpUrl('javascript:alert(1)'), '');
});

test('sanitizeCoverSlug neutralizes path traversal and normalizes slugs', () => {
  assert.equal(sanitizeCoverSlug('../../etc/passwd'), 'etc-passwd');
  assert.equal(sanitizeCoverSlug('Apex-HSE-Enterprise'), 'apex-hse-enterprise');
});

test('buildRepoCoverPrompt embeds exact project files and motif context', () => {
  const prompt = buildRepoCoverPrompt({
    slug: 'Apex-HSE-Enterprise',
    title: 'منصة السلامة ISO 45001',
    purpose: 'نظام تصاريح العمل الآمنة وتحليل المخاطر',
    category: 'محاكاة هندسية',
    language: 'TypeScript',
    tech: ['React', 'Three.js'],
    visualSpec: {
      motif: 'hse-ptw-matrix',
      accentHex: '#08BAF4',
      secondaryHex: '#F59E0B',
      modules: ['PermitEngine.tsx', 'RiskMatrix.ts'],
      seed: 101,
    },
  });
  assert.ok(prompt.includes('PermitEngine.tsx'));
  assert.ok(prompt.includes('hse-ptw-matrix'));
});

test('normalizeCategory falls back to أخرى for unknown values', () => {
  assert.equal(normalizeCategory('محاكاة هندسية'), 'محاكاة هندسية');
  assert.equal(normalizeCategory('UnknownCategory'), 'أخرى');
});

test('parseAndValidateSummary parses valid JSON and fenced JSON', () => {
  const fenced = '```json\n{"title":"محاكاة مصفاة","purpose":"عرض ثلاثي الأبعاد","usage":"للمهندسين","benefits":"تدريب آمن","features":["تجول حر","P&ID","تفاعلي"],"tech":["Three.js","TypeScript"],"category":"محاكاة هندسية","status":"منشور"}\n```';
  const parsed = parseAndValidateSummary(fenced);
  assert.ok(parsed);
  assert.equal(parsed?.title, 'محاكاة مصفاة');
  assert.equal(parsed?.category, 'محاكاة هندسية');
  assert.equal(parsed?.features.length, 3);
});

test('parseAndValidateSummary returns null for invalid JSON or missing required fields', () => {
  assert.equal(parseAndValidateSummary('not json at all'), null);
  assert.equal(parseAndValidateSummary('{"title":"only title"}'), null);
});

test('parseAndValidateSummary sanitizes visualSpec motif, hex colors, and modules', () => {
  const raw = JSON.stringify({
    title: 'محاكي المضخات',
    purpose: 'محاكاة هندسية للمضخات',
    usage: 'للمهندسين',
    benefits: 'تشخيص التكهف',
    features: ['حساب التكهف'],
    tech: ['Three.js'],
    category: 'محاكاة هندسية',
    status: 'منشور',
    visualSpec: {
      motif: 'pump-machinery',
      accentHex: '#38BDF8',
      secondaryHex: 'javascript:alert(1)',
      modules: ['<b>cavitation_model.glb</b>', 'impeller_types.glb'],
    },
  });
  const parsed = parseAndValidateSummary(raw);
  assert.ok(parsed?.visualSpec);
  assert.equal(parsed?.visualSpec?.motif, 'pump-machinery');
  assert.equal(parsed?.visualSpec?.accentHex, '#38BDF8');
  assert.equal(parsed?.visualSpec?.secondaryHex, '#22D3EE');
  assert.deepEqual(parsed?.visualSpec?.modules, ['cavitation_model.glb', 'impeller_types.glb']);
});
