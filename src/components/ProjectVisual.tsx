import { useState } from 'react';
import type { PortfolioProject, VisualMotif, VisualSpec } from '../types/portfolio';

interface ProjectVisualProps {
  project: PortfolioProject;
  size?: 'card' | 'thumb';
}

const PALETTE_PAIRS: Array<[string, string]> = [
  ['#38BDF8', '#22D3EE'],
  ['#0EA5E9', '#F59E0B'],
  ['#22D3EE', '#34D399'],
  ['#60A5FA', '#A78BFA'],
  ['#34D399', '#38BDF8'],
  ['#F59E0B', '#38BDF8'],
  ['#818CF8', '#22D3EE'],
  ['#2DD4BF', '#60A5FA'],
];

function hashSlug(slug: string): number {
  let h = 2166136261;
  for (let i = 0; i < slug.length; i++) {
    h ^= slug.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

function inferMotif(project: PortfolioProject): VisualMotif {
  const hay = `${project.slug} ${project.title} ${project.category} ${project.purpose}`.toLowerCase();
  if (/varnholt|refinery|pid|oil-center|boc_platform|yamamah/.test(hay)) return 'refinery-pid';
  if (/pump|مضخ/.test(hay)) return 'pump-machinery';
  if (/x-ray|xray|تشريح|health|careflow|heath/.test(hay)) return 'medical-anatomy';
  if (/4mcad|4m-engineering|civil|curviloft|axiom/.test(hay)) return 'cad-fea-mesh';
  if (/autofix|diagnostic/.test(hay)) return 'automotive-diag';
  if (/petrosim|pipe-vision/.test(hay)) return 'reactor-pid';
  if (/chem-lab/.test(hay)) return 'chem-orbital';
  if (/game-|terminal_phase|mirv|cosmos|marine|eng_alaa_mohammed|my-portfolio|galaxy/.test(hay)) return 'tactical-globe';
  if (/football|stadiview/.test(hay)) return 'stadium-3d';
  if (/lift|lifting/.test(hay)) return 'crane-lifting';
  if (/hse|safety|pwt|ptw|permit/.test(hay)) return 'hse-ptw-matrix';
  if (/aunderautryxz|zme|twinlab/.test(hay)) return 'plc-scada-twin';
  if (/aetheris|zai-assistant/.test(hay)) return 'neural-quant';
  if (/cardstudio/.test(hay)) return 'id-card-studio';
  if (/iraq-training|academy|full-app/.test(hay) || project.language === 'Kotlin') return 'edu-android';
  if (/came-partial|hand/.test(hay)) return 'hand-particles';
  return 'code-architecture';
}

function resolveVisualSpec(project: PortfolioProject): VisualSpec {
  const h = hashSlug(project.slug || project.id);
  const [fallbackAccent, fallbackSecondary] = PALETTE_PAIRS[h % PALETTE_PAIRS.length];
  if (project.visualSpec) {
    return {
      motif: project.visualSpec.motif,
      accentHex: project.visualSpec.accentHex || fallbackAccent,
      secondaryHex: project.visualSpec.secondaryHex || fallbackSecondary,
      modules: project.visualSpec.modules || [],
      seed: typeof project.visualSpec.seed === 'number' ? project.visualSpec.seed : h % 997,
    };
  }
  return {
    motif: inferMotif(project),
    accentHex: fallbackAccent,
    secondaryHex: fallbackSecondary,
    modules: (project.tech || []).slice(0, 2),
    seed: h % 997,
  };
}

function MotifArtwork({
  spec,
  uid,
  isThumb,
}: {
  spec: VisualSpec;
  uid: string;
  isThumb: boolean;
}) {
  const { motif, accentHex, secondaryHex, seed } = spec;
  const shift = (seed % 19) - 9;
  const tilt = (seed % 7) - 3;

  switch (motif) {
    case 'refinery-pid':
      return (
        <svg viewBox="0 0 260 150" aria-hidden="true" className={isThumb ? 'h-11 w-14' : 'h-32 w-56'}>
          <rect x="34" y={32 + (seed % 8)} width="28" height={84 - (seed % 8)} rx="12" fill="#0B223D" stroke={accentHex} strokeWidth="1.6" />
          <rect x="82" y="22" width="32" height="94" rx="14" fill="#0F2D4F" stroke={secondaryHex} strokeWidth="1.6" />
          {[36, 50, 64, 78, 92].map((y) => (
            <line key={y} x1="85" y1={y} x2="111" y2={y} stroke={accentHex} strokeOpacity="0.45" strokeWidth="1.2" strokeDasharray="3 2" />
          ))}
          <rect x="138" y="48" width="46" height="30" rx="4" fill="#0C2542" stroke={accentHex} strokeWidth="1.5" />
          <circle cx="208" cy={64 + tilt} r="18" fill="#091C34" stroke={secondaryHex} strokeWidth="1.5" />
          <path d={`M 62 50 H 82 M 114 40 H 161 V 48 M 184 63 H 190 M 208 82 V 112 H 48 V 116`} fill="none" stroke={accentHex} strokeWidth="1.8" />
          <circle cx="161" cy="36" r="6" fill="#071324" stroke={secondaryHex} strokeWidth="1.4" />
        </svg>
      );

    case 'pump-machinery':
      return (
        <svg viewBox="0 0 260 150" aria-hidden="true" className={isThumb ? 'h-11 w-14' : 'h-32 w-56'}>
          <rect x="30" y="110" width="200" height="10" rx="2" fill="#0B1E36" stroke={accentHex} strokeWidth="1.2" />
          <rect x="42" y="56" width="70" height="52" rx="6" fill="#0E2D52" stroke={accentHex} strokeWidth="1.4" />
          {[52, 62, 72, 82, 92, 102].map((x) => (
            <line key={x} x1={x} y1="62" x2={x} y2="102" stroke={secondaryHex} strokeOpacity="0.55" strokeWidth="2" />
          ))}
          <rect x="112" y="75" width="26" height="14" rx="2" fill="#1E3A5F" stroke={secondaryHex} strokeWidth="1.2" />
          <circle cx="170" cy="78" r="32" fill="#0D2847" stroke={accentHex} strokeWidth="1.8" />
          <circle cx="170" cy="78" r="14" fill="#061426" stroke={secondaryHex} strokeWidth="1.4" />
          {[0, 60, 120, 180, 240, 300].map((deg) => {
            const rad = ((deg + seed) * Math.PI) / 180;
            return (
              <line
                key={deg}
                x1={170 + Math.cos(rad) * 14}
                y1={78 + Math.sin(rad) * 14}
                x2={170 + Math.cos(rad + 0.35) * 29}
                y2={78 + Math.sin(rad + 0.35) * 29}
                stroke={accentHex}
                strokeWidth="1.8"
                strokeLinecap="round"
              />
            );
          })}
          <rect x="160" y="22" width="20" height="26" rx="2" fill="#0F3057" stroke={accentHex} strokeWidth="1.4" />
          <rect x="198" y="69" width="22" height="18" rx="2" fill="#0F3057" stroke={secondaryHex} strokeWidth="1.4" />
        </svg>
      );

    case 'medical-anatomy':
      return (
        <svg viewBox="0 0 260 150" aria-hidden="true" className={isThumb ? 'h-11 w-14' : 'h-32 w-56'}>
          <rect x="42" y="16" width="176" height="118" rx="8" fill="#071529" stroke={accentHex} strokeOpacity="0.45" strokeWidth="1.3" />
          <line x1="130" y1="28" x2="130" y2="122" stroke={accentHex} strokeWidth="3.2" strokeDasharray="5 3" />
          {[42, 54, 66, 78, 90].map((y, idx) => {
            const w = 34 + (idx < 3 ? idx * 7 : (4 - idx) * 6);
            return (
              <g key={y} fill="none" stroke={secondaryHex} strokeWidth="2.1" strokeLinecap="round" strokeOpacity="0.88">
                <path d={`M 127 ${y} C ${127 - w * 0.65} ${y - 4}, ${127 - w} ${y + 6}, ${127 - w * 0.7} ${y + 11}`} />
                <path d={`M 133 ${y} C ${133 + w * 0.65} ${y - 4}, ${133 + w} ${y + 6}, ${133 + w * 0.7} ${y + 11}`} />
              </g>
            );
          })}
          <polyline
            points={`54,${108 + tilt} 82,${108 + tilt} 92,${96 + tilt} 102,${116 + tilt} 114,${86 + tilt} 124,${108 + tilt} 206,${108 + tilt}`}
            fill="none"
            stroke="#34D399"
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
        </svg>
      );

    case 'cad-fea-mesh':
      return (
        <svg viewBox="0 0 260 150" aria-hidden="true" className={isThumb ? 'h-11 w-14' : 'h-32 w-56'}>
          <polygon points="130,22 216,66 130,110 44,66" fill="#0B213D" stroke={accentHex} strokeWidth="1.3" strokeOpacity="0.6" />
          <polygon points={`88,52 130,32 172,52 172,90 130,110 88,90`} fill="#0E2E52" fillOpacity="0.7" stroke={secondaryHex} strokeWidth="1.5" />
          <line x1="88" y1="52" x2="130" y2="72" stroke={accentHex} strokeWidth="1.4" />
          <line x1="172" y1="52" x2="130" y2="72" stroke={accentHex} strokeWidth="1.4" />
          <line x1="130" y1="72" x2="130" y2="110" stroke={accentHex} strokeWidth="1.4" />
          <line x1="88" y1="71" x2="130" y2="91" stroke={secondaryHex} strokeDasharray="3 2" strokeWidth="1.2" />
          <line x1="172" y1="71" x2="130" y2="91" stroke={secondaryHex} strokeDasharray="3 2" strokeWidth="1.2" />
          <circle cx="130" cy="72" r="4" fill="#F59E0B" />
          <path d={`M 36 ${36 + (seed % 10)} L 60 36 L 60 58`} fill="none" stroke={accentHex} strokeOpacity="0.7" strokeWidth="1.2" />
        </svg>
      );

    case 'crane-lifting':
      return (
        <svg viewBox="0 0 260 150" aria-hidden="true" className={isThumb ? 'h-11 w-14' : 'h-32 w-56'}>
          <path d="M 54 122 A 96 96 0 0 1 196 40" fill="none" stroke={accentHex} strokeOpacity="0.35" strokeDasharray="4 4" strokeWidth="1.3" />
          <rect x="44" y="108" width="54" height="16" rx="3" fill="#10294A" stroke={accentHex} strokeWidth="1.5" />
          <rect x="52" y="92" width="32" height="16" rx="2" fill="#0B1F3A" stroke={secondaryHex} strokeWidth="1.3" />
          <line x1="74" y1="98" x2={168 + shift} y2={30 + (seed % 8)} stroke="#F59E0B" strokeWidth="4.2" strokeLinecap="round" />
          <line x1="74" y1="98" x2={168 + shift} y2={30 + (seed % 8)} stroke="#FDE68A" strokeWidth="1.2" strokeDasharray="5 4" />
          <line x1={168 + shift} y1={30 + (seed % 8)} x2={168 + shift} y2="82" stroke={accentHex} strokeWidth="1.5" />
          <rect x={152 + shift} y="82" width="32" height="22" rx="3" fill="#0F3052" stroke={secondaryHex} strokeWidth="1.5" />
        </svg>
      );

    case 'tactical-globe':
      return (
        <svg viewBox="0 0 260 150" aria-hidden="true" className={isThumb ? 'h-11 w-14' : 'h-32 w-56'}>
          <circle cx="130" cy="74" r="46" fill="#091C36" stroke={accentHex} strokeWidth="1.5" />
          <ellipse cx="130" cy="74" rx="22" ry="46" fill="none" stroke={accentHex} strokeOpacity="0.45" strokeWidth="1.2" />
          <ellipse cx="130" cy="74" rx="46" ry="18" fill="none" stroke={accentHex} strokeOpacity="0.45" strokeWidth="1.2" />
          <path d={`M 92 ${84 + tilt} Q 130 ${26 + tilt} 178 ${68 - tilt}`} fill="none" stroke="#F59E0B" strokeWidth="2" strokeDasharray="4 3" />
          <circle cx="92" cy={84 + tilt} r="3.5" fill={secondaryHex} />
          <circle cx="178" cy={68 - tilt} r="4" fill="#F59E0B" />
          <circle cx="130" cy="74" r="56" fill="none" stroke={secondaryHex} strokeOpacity="0.25" strokeDasharray="8 6" strokeWidth="1" />
        </svg>
      );

    case 'stadium-3d':
      return (
        <svg viewBox="0 0 260 150" aria-hidden="true" className={isThumb ? 'h-11 w-14' : 'h-32 w-56'}>
          <ellipse cx="130" cy="75" rx="84" ry="44" fill="#0C213D" stroke={accentHex} strokeWidth="1.6" />
          <ellipse cx="130" cy="75" rx="68" ry="34" fill="#0A1B33" stroke={secondaryHex} strokeOpacity="0.65" strokeWidth="1.2" strokeDasharray="4 3" />
          <rect x="82" y="53" width="96" height="44" rx="4" fill="#064E3B" stroke="#34D399" strokeWidth="1.4" />
          <line x1="130" y1="53" x2="130" y2="97" stroke="#A7F3D0" strokeOpacity="0.7" strokeWidth="1.2" />
          <circle cx="130" cy="75" r="10" fill="none" stroke="#A7F3D0" strokeOpacity="0.7" strokeWidth="1.2" />
        </svg>
      );

    case 'hse-ptw-matrix':
      return (
        <svg viewBox="0 0 260 150" aria-hidden="true" className={isThumb ? 'h-11 w-14' : 'h-32 w-56'}>
          {/* 3x3 Risk matrix + Safety shield */}
          {[0, 1, 2].map((r) =>
            [0, 1, 2].map((c) => {
              const heat = r + c;
              const fill = heat >= 3 ? '#B45309' : heat === 2 ? '#0284C7' : '#047857';
              return (
                <rect
                  key={`${r}-${c}`}
                  x={42 + c * 22}
                  y={36 + r * 22}
                  width="19"
                  height="19"
                  rx="3"
                  fill={fill}
                  fillOpacity="0.5"
                  stroke={accentHex}
                  strokeOpacity="0.4"
                  strokeWidth="1"
                />
              );
            })
          )}
          <path
            d="M 164 32 L 204 46 V 74 C 204 96 186 110 164 118 C 142 110 124 96 124 74 V 46 Z"
            fill="#0D2B45"
            stroke={accentHex}
            strokeWidth="1.8"
          />
          <polyline
            points="148,74 159,86 182,60"
            fill="none"
            stroke="#34D399"
            strokeWidth="3.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );

    case 'plc-scada-twin':
      return (
        <svg viewBox="0 0 260 150" aria-hidden="true" className={isThumb ? 'h-11 w-14' : 'h-32 w-56'}>
          <line x1="42" y1="30" x2="42" y2="116" stroke={accentHex} strokeWidth="2.4" />
          <line x1="218" y1="30" x2="218" y2="116" stroke={accentHex} strokeWidth="2.4" />
          {[46, 76, 102].map((y, idx) => (
            <g key={y}>
              <line x1="42" y1={y} x2="218" y2={y} stroke={secondaryHex} strokeOpacity="0.55" strokeWidth="1.5" />
              <rect x={74 + idx * 14} y={y - 9} width="26" height="18" rx="3" fill="#0B223E" stroke={accentHex} strokeWidth="1.4" />
              <circle cx="176" cy={y} r="7" fill={idx === 1 ? '#F59E0B' : '#34D399'} fillOpacity="0.85" />
            </g>
          ))}
        </svg>
      );

    case 'neural-quant':
      return (
        <svg viewBox="0 0 260 150" aria-hidden="true" className={isThumb ? 'h-11 w-14' : 'h-32 w-56'}>
          {[48, 72, 96, 120, 144, 168, 192, 212].map((x, idx) => {
            const h = 18 + ((seed + idx * 17) % 38);
            const y = 96 - h - (idx % 3) * 10;
            const up = (idx + seed) % 2 === 0;
            return (
              <g key={x}>
                <line x1={x} y1={y - 8} x2={x} y2={y + h + 8} stroke={up ? '#34D399' : '#F59E0B'} strokeWidth="1.2" />
                <rect x={x - 5} y={y} width="10" height={h} rx="2" fill={up ? '#10B981' : '#F59E0B'} fillOpacity="0.7" />
              </g>
            );
          })}
          <path
            d={`M 40 ${106 + tilt} C 90 64, 140 88, 220 ${38 - tilt}`}
            fill="none"
            stroke={accentHex}
            strokeWidth="2.2"
          />
        </svg>
      );

    case 'id-card-studio':
      return (
        <svg viewBox="0 0 260 150" aria-hidden="true" className={isThumb ? 'h-11 w-14' : 'h-32 w-56'}>
          <rect x="46" y="28" width="168" height="96" rx="10" fill="#0C213D" stroke={accentHex} strokeWidth="1.6" />
          <rect x="62" y="46" width="38" height="46" rx="5" fill="#133359" stroke={secondaryHex} strokeWidth="1.3" />
          <circle cx="81" cy="62" r="9" fill={accentHex} fillOpacity="0.6" />
          <line x1="114" y1="54" x2="192" y2="54" stroke={accentHex} strokeWidth="3.2" strokeLinecap="round" />
          <line x1="114" y1="68" x2="176" y2="68" stroke="#64748B" strokeWidth="2.4" strokeLinecap="round" />
          <line x1="114" y1="82" x2="160" y2="82" stroke="#64748B" strokeWidth="2.4" strokeLinecap="round" />
          <rect x="172" y="92" width="24" height="20" rx="2" fill="#0F172A" stroke={secondaryHex} strokeWidth="1.2" />
        </svg>
      );

    case 'edu-android':
      return (
        <svg viewBox="0 0 260 150" aria-hidden="true" className={isThumb ? 'h-11 w-14' : 'h-32 w-56'}>
          <rect x="92" y="18" width="76" height="114" rx="12" fill="#0A1E38" stroke={accentHex} strokeWidth="1.8" />
          <rect x="102" y="34" width="56" height="32" rx="4" fill="#12325A" stroke={secondaryHex} strokeWidth="1.1" />
          <rect x="102" y="74" width="25" height="22" rx="4" fill="#0E2A4A" stroke={accentHex} strokeOpacity="0.6" />
          <rect x="133" y="74" width="25" height="22" rx="4" fill="#0E2A4A" stroke={accentHex} strokeOpacity="0.6" />
          <line x1="114" y1="114" x2="146" y2="114" stroke={secondaryHex} strokeWidth="2.6" strokeLinecap="round" />
        </svg>
      );

    case 'hand-particles':
      return (
        <svg viewBox="0 0 260 150" aria-hidden="true" className={isThumb ? 'h-11 w-14' : 'h-32 w-56'}>
          {[
            [92, 102],
            [82, 74],
            [98, 42],
            [118, 36],
            [138, 42],
            [156, 56],
            [144, 102],
            [118, 78],
          ].map(([cx, cy], idx) => (
            <g key={idx}>
              <line x1="118" y1="108" x2={cx} y2={cy} stroke={accentHex} strokeOpacity="0.45" strokeWidth="1.3" />
              <circle cx={cx} cy={cy} r={idx % 2 === 0 ? 4.2 : 3.2} fill={idx % 2 === 0 ? secondaryHex : accentHex} />
            </g>
          ))}
          <circle cx="118" cy="108" r="5" fill="#F59E0B" />
          <circle cx="130" cy="72" r="46" fill="none" stroke={accentHex} strokeOpacity="0.2" strokeDasharray="3 4" />
        </svg>
      );

    case 'chem-orbital':
    case 'reactor-pid':
    case 'automotive-diag':
    default: {
      // Unique node-topology engineering graph seeded per repo slug
      const cx1 = 76 + (seed % 16);
      const cy1 = 52 + (seed % 14);
      const cx2 = 178 - (seed % 14);
      const cy2 = 88 - (seed % 14);
      return (
        <svg viewBox="0 0 260 150" aria-hidden="true" className={isThumb ? 'h-11 w-14' : 'h-32 w-56'}>
          <defs>
            <linearGradient id={`grad-${uid}`} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor={accentHex} stopOpacity="0.35" />
              <stop offset="100%" stopColor={secondaryHex} stopOpacity="0.1" />
            </linearGradient>
          </defs>
          <rect x="38" y="24" width="184" height="100" rx="10" fill={`url(#grad-${uid})`} stroke={accentHex} strokeOpacity="0.4" strokeWidth="1.2" />
          <path d={`M ${cx1} ${cy1} Q 130 ${42 + shift} ${cx2} ${cy2}`} fill="none" stroke={accentHex} strokeWidth="2" />
          <path d={`M ${cx1} ${cy1 + 32} Q 130 ${108 - shift} ${cx2} ${cy2 - 28}`} fill="none" stroke={secondaryHex} strokeWidth="1.6" strokeDasharray="4 3" />
          <circle cx={cx1} cy={cy1} r="8" fill="#0B1F3A" stroke={accentHex} strokeWidth="2" />
          <circle cx={cx1} cy={cy1 + 32} r="6" fill="#0B1F3A" stroke={secondaryHex} strokeWidth="1.8" />
          <circle cx="130" cy={72 + tilt} r="10" fill="#0F2D52" stroke={accentHex} strokeWidth="2" />
          <circle cx={cx2} cy={cy2} r="8" fill="#0B1F3A" stroke={secondaryHex} strokeWidth="2" />
          <circle cx={cx2} cy={cy2 - 28} r="6" fill="#0B1F3A" stroke={accentHex} strokeWidth="1.8" />
        </svg>
      );
    }
  }
}

function getSafeImageUrl(url: string | undefined): string {
  if (!url || typeof url !== 'string') return '';
  const trimmed = url.trim();
  if (!trimmed || trimmed.includes('..')) return '';
  if (trimmed.startsWith('/api/cover?slug=') || trimmed.startsWith('/src/assets/')) {
    return trimmed;
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' ? parsed.toString() : '';
  } catch {
    return '';
  }
}

export function ProjectVisual({ project, size = 'card' }: ProjectVisualProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const isThumb = size === 'thumb';
  const spec = resolveVisualSpec(project);
  const safeImageUrl = getSafeImageUrl(project.imageUrl);

  if (safeImageUrl && !imgFailed) {
    return (
      <div className="relative h-full w-full overflow-hidden bg-[#071122]">
        <img
          src={safeImageUrl}
          alt={project.title}
          referrerPolicy="no-referrer"
          loading="lazy"
          onError={() => setImgFailed(true)}
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#081224]/85 via-transparent to-[#081224]/20" />
      </div>
    );
  }

  return (
    <div
      className="relative flex h-full w-full items-center justify-center overflow-hidden bg-gradient-to-br from-[#071326] via-[#0C213E] to-[#050C1A]"
      style={{
        backgroundImage: `radial-gradient(circle at ${22 + (spec.seed % 50)}% ${24 + (spec.seed % 40)}%, ${spec.accentHex}22, transparent 58%)`,
      }}
    >
      <div
        className="pointer-events-none absolute inset-0 opacity-20"
        style={{
          backgroundImage: `linear-gradient(to right, ${spec.accentHex}33 1px, transparent 1px), linear-gradient(to bottom, ${spec.accentHex}33 1px, transparent 1px)`,
          backgroundSize: isThumb ? '10px 10px' : `${18 + (spec.seed % 6)}px ${18 + (spec.seed % 6)}px`,
        }}
      />

      <MotifArtwork spec={spec} uid={project.id} isThumb={isThumb} />

      {!isThumb && spec.modules.length > 0 && (
        <div
          dir="ltr"
          className="pointer-events-none absolute bottom-2 left-2.5 right-2.5 flex items-center justify-between gap-2 text-[10px] font-mono"
        >
          <span className="truncate rounded bg-slate-950/75 px-2 py-0.5 text-sky-200/90 ring-1 ring-white/10">
            {spec.modules.slice(0, 2).join(' · ')}
          </span>
          <span className="shrink-0 rounded bg-slate-950/75 px-1.5 py-0.5 text-slate-400 ring-1 ring-white/10 tabular-nums">
            #{String(spec.seed).padStart(3, '0')}
          </span>
        </div>
      )}
    </div>
  );
}
