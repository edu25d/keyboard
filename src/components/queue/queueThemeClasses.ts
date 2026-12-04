import { type StageThemeId } from '../../constants/stageThemes';

export interface CardThemeClasses {
  doneCard: string;
  currentCard: string;
  waitingCard: string;
  watermarkText: string;
  typedText: string;
  dotReached: string;
  dotPending: string;
  dotShape: string;
}

export function getCardThemeClasses(
  stageThemeId: StageThemeId,
  isErrorState: boolean,
): CardThemeClasses {
  if (stageThemeId === 'cozy') {
    return {
      doneCard:
        'rounded-xl bg-[#fef3c7] border-2 border-[#d97706] text-[#92400e] shadow-[2px_3px_0_#d97706]',
      currentCard: isErrorState
        ? 'rounded-2xl bg-rose-50 border-2 border-rose-400 ring-4 ring-rose-200/70 shadow-lg'
        : 'rounded-2xl bg-[#fffdf7] border-2 border-[#92400e] shadow-[0_10px_24px_rgba(120,82,40,0.16),4px_5px_0_#d6b892]',
      waitingCard:
        'rounded-2xl bg-[#faf3e5] border-2 border-[#d6b892] text-[#a16207]/75 shadow-sm',
      watermarkText: 'text-[#78350f]/30',
      typedText: 'text-[#78350f]',
      dotReached: 'bg-[#0f766e]',
      dotPending: 'bg-[#e7d3b7]',
      dotShape: 'w-2 h-2 rounded-full',
    };
  }

  if (stageThemeId === 'cyber') {
    return {
      doneCard:
        'rounded-lg bg-emerald-500/15 border border-emerald-400 text-emerald-300 shadow-[0_0_12px_rgba(52,211,153,0.3)]',
      currentCard: isErrorState
        ? 'rounded-2xl bg-rose-950/85 border-2 border-rose-400 ring-4 ring-rose-500/35 shadow-[0_0_24px_rgba(244,63,94,0.45)]'
        : 'rounded-2xl bg-slate-900/80 backdrop-blur-md border-2 border-cyan-400 shadow-[0_0_24px_rgba(34,211,238,0.45),inset_0_0_12px_rgba(34,211,238,0.15)]',
      waitingCard:
        'rounded-2xl bg-slate-800/65 border border-pink-500/45 text-pink-300/85 shadow-sm',
      watermarkText: 'text-cyan-200/35',
      typedText: 'text-cyan-50 drop-shadow-[0_0_8px_rgba(34,211,238,0.75)]',
      dotReached: 'bg-cyan-400 shadow-[0_0_6px_#22d3ee]',
      dotPending: 'bg-slate-600/60',
      dotShape: 'w-2.5 h-1 rounded-full',
    };
  }

  if (stageThemeId === 'lofi') {
    return {
      doneCard:
        'rounded-xl bg-violet-400/20 border border-purple-400 text-purple-100 shadow-sm',
      currentCard: isErrorState
        ? 'rounded-3xl bg-rose-950/85 border-2 border-rose-400 ring-4 ring-rose-500/35 shadow-lg'
        : 'rounded-3xl bg-gradient-to-br from-[#2e1a47] to-[#1f1135] border-2 border-pink-400 shadow-[0_12px_28px_rgba(244,114,182,0.28)]',
      waitingCard:
        'rounded-2xl bg-[#2e1a47]/65 border border-purple-400/35 text-purple-200/80 shadow-sm',
      watermarkText: 'text-pink-100/35',
      typedText: 'text-pink-50',
      dotReached: 'bg-pink-400',
      dotPending: 'bg-purple-300/30',
      dotShape: 'w-1.5 h-2.5 rounded-full',
    };
  }

  return {
    doneCard:
      'rounded-2xl bg-emerald-50 border-2 border-emerald-400 text-emerald-700 shadow-sm',
    currentCard: isErrorState
      ? 'rounded-3xl bg-rose-50 border-3 border-rose-400 ring-4 ring-rose-200/70 shadow-lg'
      : 'rounded-3xl bg-white border-3 border-amber-400 ring-4 ring-amber-200/60 shadow-lg',
    waitingCard:
      'rounded-2xl bg-white/85 border-2 border-slate-200 text-slate-500 shadow-sm',
    watermarkText: 'text-slate-300',
    typedText: 'text-slate-800',
    dotReached: 'bg-emerald-500',
    dotPending: 'bg-slate-200',
    dotShape: 'w-1.5 h-1.5 rounded-full',
  };
}
