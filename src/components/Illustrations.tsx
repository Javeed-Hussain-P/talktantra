import { useMemo } from 'react';

interface IllustrationProps {
  className?: string;
}

/** Scales of Justice + law books (Legal Assistance) */
export function ScalesBooksIllustration({ className = '' }: IllustrationProps) {
  return (
    <svg viewBox="0 0 200 190" className={className} role="img" aria-label="Scales of justice and law books" fill="none">
      <defs>
        <linearGradient id="tt-gold" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#FCD34D" />
          <stop offset="1" stopColor="#D97706" />
        </linearGradient>
        <linearGradient id="tt-book-a" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#6D28D9" />
          <stop offset="1" stopColor="#8B5CF6" />
        </linearGradient>
        <linearGradient id="tt-book-b" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#4C1D95" />
          <stop offset="1" stopColor="#6D28D9" />
        </linearGradient>
      </defs>
      <ellipse cx="100" cy="176" rx="82" ry="8" fill="#EDE7FE" />
      {/* pillar */}
      <rect x="96" y="40" width="8" height="98" rx="3" fill="url(#tt-gold)" />
      <circle cx="100" cy="34" r="8" fill="url(#tt-gold)" />
      <rect x="86" y="132" width="28" height="8" rx="3" fill="url(#tt-gold)" />
      {/* beam */}
      <rect x="40" y="46" width="120" height="6" rx="3" fill="url(#tt-gold)" />
      {/* left pan */}
      <path d="M52 52 L34 96 M52 52 L70 96" stroke="#D97706" strokeWidth="2" />
      <path d="M28 96 Q52 118 76 96 Z" fill="url(#tt-gold)" />
      {/* right pan */}
      <path d="M148 52 L130 90 M148 52 L166 90" stroke="#D97706" strokeWidth="2" />
      <path d="M124 90 Q148 112 172 90 Z" fill="url(#tt-gold)" />
      {/* books */}
      <rect x="38" y="148" width="104" height="14" rx="3" fill="url(#tt-book-b)" />
      <rect x="44" y="150" width="92" height="2" rx="1" fill="#C4B5FD" opacity="0.8" />
      <rect x="52" y="134" width="88" height="14" rx="3" fill="url(#tt-book-a)" />
      <rect x="58" y="136" width="76" height="2" rx="1" fill="#DDD6FE" opacity="0.9" />
      <rect x="62" y="120" width="70" height="14" rx="3" fill="#A78BFA" />
      <rect x="68" y="122" width="58" height="2" rx="1" fill="#EDE9FE" />
      <rect x="150" y="136" width="14" height="26" rx="2" fill="#7C3AED" transform="rotate(8 157 149)" />
    </svg>
  );
}

/** Document with magnifier (Document Analysis) */
export function DocumentMagnifierIllustration({ className = '' }: IllustrationProps) {
  return (
    <svg viewBox="0 0 200 190" className={className} role="img" aria-label="Document with magnifying glass" fill="none">
      <defs>
        <linearGradient id="tt-doc" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#C4B5FD" />
          <stop offset="1" stopColor="#8B5CF6" />
        </linearGradient>
        <linearGradient id="tt-lens" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#F5F3FF" />
          <stop offset="1" stopColor="#DDD6FE" />
        </linearGradient>
      </defs>
      <ellipse cx="100" cy="176" rx="78" ry="8" fill="#EDE7FE" />
      {/* back sheet */}
      <rect x="62" y="26" width="92" height="124" rx="10" fill="#DDD6FE" transform="rotate(8 108 88)" />
      {/* front sheet */}
      <rect x="44" y="22" width="92" height="124" rx="10" fill="#FFFFFF" stroke="#C4B5FD" strokeWidth="2" />
      <rect x="44" y="22" width="92" height="22" rx="10" fill="url(#tt-doc)" />
      <rect x="56" y="31" width="40" height="5" rx="2.5" fill="#FFFFFF" opacity="0.9" />
      <rect x="56" y="58" width="68" height="5" rx="2.5" fill="#E9E3FF" />
      <rect x="56" y="72" width="56" height="5" rx="2.5" fill="#E9E3FF" />
      <rect x="56" y="86" width="64" height="5" rx="2.5" fill="#E9E3FF" />
      <rect x="56" y="100" width="46" height="5" rx="2.5" fill="#E9E3FF" />
      <rect x="56" y="114" width="60" height="5" rx="2.5" fill="#E9E3FF" />
      {/* magnifier */}
      <circle cx="132" cy="112" r="26" fill="url(#tt-lens)" fillOpacity="0.75" stroke="#6D28D9" strokeWidth="6" />
      <path d="M118 104 Q124 96 134 96" stroke="#FFFFFF" strokeWidth="4" strokeLinecap="round" opacity="0.9" />
      <rect x="150" y="132" width="9" height="36" rx="4.5" fill="#4C1D95" transform="rotate(-42 154 150)" />
    </svg>
  );
}

/** Coins stack + rising bars (Financial Assistant) */
export function CoinsChartIllustration({ className = '' }: IllustrationProps) {
  return (
    <svg viewBox="0 0 160 110" className={className} role="img" aria-label="Coins and growth chart" fill="none">
      <defs>
        <linearGradient id="tt-coin" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#FDE68A" />
          <stop offset="1" stopColor="#F59E0B" />
        </linearGradient>
        <linearGradient id="tt-bar" x1="0" y1="1" x2="0" y2="0">
          <stop offset="0" stopColor="#6D28D9" />
          <stop offset="1" stopColor="#A78BFA" />
        </linearGradient>
      </defs>
      <rect x="62" y="64" width="14" height="36" rx="3" fill="url(#tt-bar)" />
      <rect x="82" y="46" width="14" height="54" rx="3" fill="url(#tt-bar)" />
      <rect x="102" y="28" width="14" height="72" rx="3" fill="url(#tt-bar)" />
      <rect x="122" y="10" width="14" height="90" rx="3" fill="url(#tt-bar)" />
      <path d="M58 56 L84 38 L104 22 L132 6" stroke="#10B981" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M124 6 L132 6 L132 14" stroke="#10B981" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      {/* coin stacks */}
      {[0, 1, 2, 3].map((i) => (
        <g key={`s1-${i}`}>
          <ellipse cx="26" cy={90 - i * 9} rx="20" ry="7" fill="url(#tt-coin)" stroke="#B45309" strokeWidth="1" />
          <rect x="6" y={90 - i * 9} width="40" height="5" fill="#F59E0B" />
          <ellipse cx="26" cy={95 - i * 9} rx="20" ry="7" fill="#F59E0B" stroke="#B45309" strokeWidth="1" />
        </g>
      ))}
      <ellipse cx="26" cy="54" rx="20" ry="7" fill="url(#tt-coin)" stroke="#B45309" strokeWidth="1" />
      <text x="26" y="57" textAnchor="middle" fontSize="9" fontWeight="700" fill="#92400E">
        ₹
      </text>
      <ellipse cx="46" cy="102" rx="14" ry="5" fill="url(#tt-coin)" stroke="#B45309" strokeWidth="1" />
    </svg>
  );
}

interface RepaymentChartProps {
  loanAmount: number;
  annualInterestRate: number;
  tenureMonths: number;
  monthlyEmi: number;
  formatMoney: (n: number) => string;
}

interface YearBucket {
  label: string;
  principal: number;
  interest: number;
  balance: number;
}

/** Year-by-year repayment chart: stacked principal vs interest bars + remaining-balance line */
export function RepaymentChart({
  loanAmount,
  annualInterestRate,
  tenureMonths,
  monthlyEmi,
  formatMoney,
}: RepaymentChartProps) {
  const buckets = useMemo<YearBucket[]>(() => {
    const months = Math.max(1, Math.round(tenureMonths));
    const r = annualInterestRate / 12 / 100;
    let balance = loanAmount;
    const out: YearBucket[] = [];
    let principal = 0;
    let interest = 0;
    for (let m = 1; m <= months; m++) {
      const interestPart = balance * r;
      const principalPart = Math.min(balance, Math.max(0, monthlyEmi - interestPart));
      balance = Math.max(0, balance - principalPart);
      principal += principalPart;
      interest += interestPart;
      if (m % 12 === 0 || m === months) {
        out.push({
          label: months <= 12 ? `${m}m` : `Y${Math.ceil(m / 12)}`,
          principal,
          interest,
          balance,
        });
        principal = 0;
        interest = 0;
      }
    }
    return out;
  }, [loanAmount, annualInterestRate, tenureMonths, monthlyEmi]);

  // Short loans (<= 12 months) are shown month by month in 3-month groups for a meaningful graph
  const data = buckets;
  const W = 420;
  const H = 190;
  const padL = 44;
  const padR = 14;
  const padT = 14;
  const padB = 26;
  const innerW = W - padL - padR;
  const innerH = H - padT - padB;
  const maxStack = Math.max(1, ...data.map((d) => d.principal + d.interest));
  const slot = innerW / data.length;
  const barW = Math.min(34, slot * 0.58);
  const yFor = (v: number) => padT + innerH - (v / maxStack) * innerH;
  const balMax = Math.max(1, loanAmount);
  const yBal = (v: number) => padT + innerH - (v / balMax) * innerH;
  const ticks = [0, 0.5, 1].map((f) => f * maxStack);

  const linePoints = data
    .map((d, i) => `${padL + slot * i + slot / 2},${yBal(d.balance)}`)
    .join(' ');

  return (
    <div className="p-4 rounded-xl bg-[#FAF9FF] border border-[#ECE8FA] space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm font-bold font-display text-[#1B1642]">Repayment Breakdown</p>
        <div className="flex items-center gap-3 text-[11px] font-semibold text-[#475569]">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-sm bg-[#6D28D9]" /> Principal
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-sm bg-amber-400" /> Interest
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-0.5 bg-emerald-500" /> Balance
          </span>
        </div>
      </div>

      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="w-full h-auto"
        role="img"
        aria-label="Yearly principal versus interest repayment chart with remaining balance line"
      >
        {ticks.map((tv, i) => (
          <g key={i}>
            <line x1={padL} x2={W - padR} y1={yFor(tv)} y2={yFor(tv)} stroke="#E5E7F0" strokeDasharray="3 4" />
            <text x={padL - 6} y={yFor(tv) + 3} textAnchor="end" fontSize="9" fill="#64748B">
              {tv >= 100000 ? `${(tv / 100000).toFixed(1)}L` : tv >= 1000 ? `${Math.round(tv / 1000)}k` : Math.round(tv)}
            </text>
          </g>
        ))}

        {data.map((d, i) => {
          const x = padL + slot * i + (slot - barW) / 2;
          const hP = (d.principal / maxStack) * innerH;
          const hI = (d.interest / maxStack) * innerH;
          return (
            <g key={d.label}>
              <title>{`${d.label}: Principal ${formatMoney(Math.round(d.principal))}, Interest ${formatMoney(
                Math.round(d.interest)
              )}, Balance ${formatMoney(Math.round(d.balance))}`}</title>
              <rect x={x} y={yFor(d.principal)} width={barW} height={hP} rx="3" fill="#6D28D9" />
              <rect x={x} y={yFor(d.principal) - hI} width={barW} height={hI} rx="3" fill="#FBBF24" />
              <text x={x + barW / 2} y={H - 8} textAnchor="middle" fontSize="10" fill="#64748B">
                {d.label}
              </text>
            </g>
          );
        })}

        {data.length > 1 && (
          <>
            <polyline points={linePoints} fill="none" stroke="#10B981" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />
            {data.map((d, i) => (
              <circle key={`pt-${d.label}`} cx={padL + slot * i + slot / 2} cy={yBal(d.balance)} r="3.2" fill="#FFFFFF" stroke="#10B981" strokeWidth="2" />
            ))}
          </>
        )}
      </svg>
    </div>
  );
}
