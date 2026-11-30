import handsBaseImg from '../../assets/hands_base.png';
import { type ColorGroup, type FingerId, THEME_PALETTE } from '../../constants/keyboardLayout';

interface FingerTipSpec {
  id: string;
  finger: FingerId;
  hand: 'left' | 'right';
  cx: number;
  cy: number;
  rx: number;
  ry: number;
  rotate: number;
  gradientId: string;
}

const FINGER_TIPS: readonly FingerTipSpec[] = [
  // 왼손 (시안 3-3 1376x768 좌표)
  { id: 'left-pinky-tip', finger: 'left_pinky', hand: 'left', cx: 248, cy: 316, rx: 34, ry: 76, rotate: -19.6, gradientId: 'grad-pinky' },
  { id: 'left-ring-tip', finger: 'left_ring', hand: 'left', cx: 314, cy: 244, rx: 36, ry: 82, rotate: -11.6, gradientId: 'grad-ring' },
  { id: 'left-middle-tip', finger: 'left_middle', hand: 'left', cx: 379, cy: 200, rx: 38, ry: 86, rotate: 3.0, gradientId: 'grad-middle' },
  { id: 'left-index-tip', finger: 'left_index', hand: 'left', cx: 472, cy: 231, rx: 38, ry: 84, rotate: 1.8, gradientId: 'grad-index' },

  // 오른손 (시안 3-3 1376x768 좌표)
  { id: 'right-index-tip', finger: 'right_index', hand: 'right', cx: 909, cy: 231, rx: 38, ry: 84, rotate: 4.9, gradientId: 'grad-index' },
  { id: 'right-middle-tip', finger: 'right_middle', hand: 'right', cx: 993, cy: 199, rx: 38, ry: 86, rotate: 9.4, gradientId: 'grad-middle' },
  { id: 'right-ring-tip', finger: 'right_ring', hand: 'right', cx: 1060, cy: 242, rx: 36, ry: 82, rotate: 20.8, gradientId: 'grad-ring' },
  { id: 'right-pinky-tip', finger: 'right_pinky', hand: 'right', cx: 1124, cy: 315, rx: 34, ry: 76, rotate: 17.8, gradientId: 'grad-pinky' },
];

const GRADIENT_COLORS: ReadonlyArray<{ id: string; group: Exclude<ColorGroup, 'thumb'> }> = [
  { id: 'grad-pinky', group: 'pinky' },
  { id: 'grad-ring', group: 'ring' },
  { id: 'grad-middle', group: 'middle' },
  { id: 'grad-index', group: 'index' },
];

export interface HandsGuideProps {
  activeFinger?: FingerId;
  /** F/J 홈 체크인처럼 복수 손가락을 동시에 강조할 때 사용 */
  highlightFingers?: readonly FingerId[];
  isErrorShake?: boolean;
}

export function HandsGuide({
  activeFinger,
  highlightFingers,
  isErrorShake = false,
}: HandsGuideProps) {
  const isTipActive = (finger: FingerId): boolean => {
    if (highlightFingers && highlightFingers.length > 0) {
      return highlightFingers.includes(finger);
    }
    return activeFinger === finger;
  };

  const renderHandGroup = (hand: 'left' | 'right') => (
    <g id={`${hand}-hand-group`}>
      {FINGER_TIPS.filter((tip) => tip.hand === hand).map((tip) => {
        const active = isTipActive(tip.finger);
        const shake = active && isErrorShake;

        return (
          <g
            key={tip.id}
            style={{
              opacity: active ? 1 : 0.65,
              transform: active ? 'scale(1.08)' : 'scale(1)',
              transformOrigin: `${tip.cx}px ${tip.cy}px`,
              transition: 'opacity 160ms ease, transform 180ms ease',
            }}
          >
            <g className={shake ? 'animate-finger-shake' : undefined}>
              <ellipse
                id={tip.id}
                className="tip-ellipse"
                cx={tip.cx}
                cy={tip.cy}
                rx={tip.rx}
                ry={tip.ry}
                transform={`rotate(${tip.rotate} ${tip.cx} ${tip.cy})`}
                fill={`url(#${tip.gradientId})`}
                style={{ mixBlendMode: 'multiply' }}
              />
            </g>
          </g>
        );
      })}
    </g>
  );

  return (
    <svg
      viewBox="0 0 1376 768"
      className="w-full h-full pointer-events-none select-none"
      aria-hidden="true"
    >
      <defs>
        {GRADIENT_COLORS.map(({ id, group }) => {
          const hex = THEME_PALETTE[group];
          return (
            <radialGradient key={id} id={id} cx="50%" cy="22%" r="68%">
              <stop offset="0%" stopColor={hex} stopOpacity="0.96" />
              <stop offset="55%" stopColor={hex} stopOpacity="0.45" />
              <stop offset="100%" stopColor={THEME_PALETTE.skin} stopOpacity="0" />
            </radialGradient>
          );
        })}
      </defs>

      {/* 레이어 1: 100% 무변형 투명 배경 원본 손 일러스트 */}
      <image
        href={handsBaseImg}
        x="0"
        y="0"
        width="1376"
        height="768"
        preserveAspectRatio="none"
      />

      {/* 레이어 2: 시안 3-3 방사형 그라데이션 타원 8개 */}
      {renderHandGroup('left')}
      {renderHandGroup('right')}
    </svg>
  );
}
