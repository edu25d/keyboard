import {
  type FingerId,
  THEME_PALETTE,
} from '../../constants/keyboardLayout';

interface FingerTipSpec {
  id: string;
  finger: FingerId;
  cx: number;
  cy: number;
  rx: number;
  ry: number;
  rotate: number;
  wedgeX: number;
  wedgeY: number;
  gradientId: string;
  accentColor: string;
}

/**
 * right_hand.svg 원본 벡터 패스 (viewBox 700 140 500 520 좌표계)
 * 왼손은 X축 대칭(scale(-1, 1))으로 동일 패스를 공유합니다.
 */
const RIGHT_HAND_PATH =
  'M 1005.00,162.00 C 1000.16,161.34 995.06,161.12 990.00,162.00 C 984.94,162.88 985.30,163.36 982.00,166.00 C 978.70,168.64 978.08,168.72 975.00,174.00 C 971.92,179.28 970.42,181.20 968.00,190.00 C 965.58,198.80 965.54,196.18 964.00,214.00 C 962.46,231.82 962.76,248.34 961.00,271.00 C 959.24,293.66 958.42,299.62 956.00,317.00 C 953.58,334.38 951.98,341.20 950.00,350.00 C 948.02,358.80 947.65,356.48 947.00,357.00 C 946.35,357.52 946.32,360.38 945.00,354.00 C 943.68,347.62 942.54,341.20 941.00,328.00 C 939.46,314.80 938.88,311.38 938.00,294.00 C 937.12,276.62 938.10,264.62 937.00,249.00 C 935.90,233.38 935.42,232.46 933.00,223.00 C 930.58,213.54 928.86,211.28 926.00,206.00 C 923.14,200.72 923.74,201.86 920.00,199.00 C 916.26,196.14 914.28,194.32 909.00,193.00 C 903.72,191.68 900.62,192.12 896.00,193.00 C 891.38,193.88 891.30,194.36 888.00,197.00 C 884.70,199.64 883.64,201.04 881.00,205.00 C 878.36,208.96 877.98,209.50 876.00,215.00 C 874.02,220.50 873.54,220.32 872.00,230.00 C 870.46,239.68 869.22,228.64 869.00,259.00 C 868.78,289.36 871.44,336.54 871.00,368.00 C 870.56,399.46 868.76,391.22 867.00,402.00 C 865.24,412.78 864.76,411.94 863.00,417.00 C 861.24,422.06 861.20,422.14 859.00,425.00 C 856.80,427.86 854.56,429.74 853.00,430.00 C 851.44,430.26 858.00,438.44 847.00,427.00 C 836.00,415.56 817.08,391.64 803.00,378.00 C 788.92,364.36 789.60,368.52 783.00,365.00 C 776.40,361.48 777.40,362.66 773.00,362.00 C 768.60,361.34 766.96,361.56 763.00,362.00 C 759.04,362.44 758.08,362.90 755.00,364.00 C 751.92,365.10 752.30,364.36 749.00,367.00 C 745.70,369.64 742.64,372.48 740.00,376.00 C 737.36,379.52 737.88,378.38 737.00,383.00 C 736.12,387.62 735.34,391.28 736.00,397.00 C 736.66,402.72 734.72,400.20 740.00,409.00 C 745.28,417.80 751.20,422.26 760.00,437.00 C 768.80,451.74 772.74,463.02 780.00,476.00 C 787.26,488.98 786.18,486.98 793.00,496.00 C 799.82,505.02 799.12,504.24 811.00,517.00 C 822.88,529.76 835.34,541.02 847.00,554.00 C 858.66,566.98 859.38,569.40 864.00,576.00 C 868.62,582.60 866.24,579.16 868.00,584.00 C 869.76,588.84 870.90,590.30 872.00,598.00 C 873.10,605.70 871.90,613.28 873.00,619.00 C 874.10,624.72 875.02,622.46 877.00,624.00 C 878.98,625.54 870.78,624.02 882.00,626.00 C 893.22,627.98 906.22,631.02 928.00,633.00 C 949.78,634.98 958.78,635.44 981.00,635.00 C 1003.22,634.56 1012.72,632.98 1029.00,631.00 C 1045.28,629.02 1047.30,627.98 1055.00,626.00 C 1062.70,624.02 1061.58,623.54 1064.00,622.00 C 1066.42,620.46 1065.56,622.08 1066.00,619.00 C 1066.44,615.92 1066.66,613.72 1066.00,608.00 C 1065.34,602.28 1063.22,601.58 1063.00,593.00 C 1062.78,584.42 1062.36,580.22 1065.00,569.00 C 1067.64,557.78 1072.14,548.82 1075.00,542.00 C 1077.86,535.18 1072.72,549.22 1078.00,538.00 C 1083.28,526.78 1090.42,513.44 1099.00,491.00 C 1107.58,468.56 1107.98,458.22 1117.00,436.00 C 1126.02,413.78 1132.96,405.40 1140.00,390.00 C 1147.04,374.60 1145.26,380.08 1149.00,366.00 C 1152.74,351.92 1155.46,339.64 1157.00,326.00 C 1158.54,312.36 1156.88,311.26 1156.00,304.00 C 1155.12,296.74 1154.54,296.74 1153.00,293.00 C 1151.46,289.26 1152.30,289.64 1149.00,287.00 C 1145.70,284.36 1142.62,282.32 1138.00,281.00 C 1133.38,279.68 1132.18,279.90 1128.00,281.00 C 1123.82,282.10 1122.96,282.26 1119.00,286.00 C 1115.04,289.74 1113.52,291.84 1110.00,298.00 C 1106.48,304.16 1107.40,300.58 1103.00,314.00 C 1098.60,327.42 1094.18,346.24 1090.00,359.00 C 1085.82,371.76 1085.04,370.31 1084.00,372.00 C 1082.96,373.69 1080.05,380.45 1082.00,372.00 C 1083.95,363.55 1094.38,327.02 1099.00,307.00 C 1103.62,286.98 1101.90,293.10 1103.00,281.00 C 1104.10,268.90 1104.44,263.00 1104.00,252.00 C 1103.56,241.00 1102.54,237.60 1101.00,231.00 C 1099.46,224.40 1099.86,226.40 1097.00,222.00 C 1094.14,217.60 1091.96,214.30 1088.00,211.00 C 1084.04,207.70 1083.40,207.88 1079.00,207.00 C 1074.60,206.12 1072.18,206.12 1068.00,207.00 C 1063.82,207.88 1063.52,208.36 1060.00,211.00 C 1056.48,213.64 1055.08,214.60 1052.00,219.00 C 1048.92,223.40 1048.64,222.64 1046.00,231.00 C 1043.36,239.36 1043.08,238.74 1040.00,257.00 C 1036.92,275.26 1035.96,293.76 1032.00,314.00 C 1028.04,334.24 1024.64,340.64 1022.00,349.00 C 1019.36,357.36 1019.22,361.23 1020.00,352.00 C 1020.78,342.77 1025.80,300.88 1028.00,278.00 C 1030.20,255.12 1029.56,261.64 1030.00,248.00 C 1030.44,234.36 1030.44,227.44 1030.00,216.00 C 1029.56,204.56 1029.54,204.14 1028.00,196.00 C 1026.46,187.86 1024.98,184.28 1023.00,179.00 C 1021.02,173.72 1021.42,175.08 1019.00,172.00 C 1016.58,168.92 1015.08,167.20 1012.00,165.00 C 1008.92,162.80 1009.84,162.66 1005.00,162.00 Z';

const BASE_TIPS: readonly Omit<FingerTipSpec, 'finger'>[] = [
  { id: 'thumb-tip', cx: 774, cy: 398, rx: 28, ry: 46, rotate: -52, wedgeX: 744, wedgeY: 350, gradientId: 'grad-thumb', accentColor: '#E0A379' },
  { id: 'index-tip', cx: 902, cy: 255, rx: 40, ry: 84, rotate: -2, wedgeX: 904, wedgeY: 186, gradientId: 'grad-index', accentColor: THEME_PALETTE.index },
  { id: 'middle-tip', cx: 994, cy: 228, rx: 42, ry: 92, rotate: 3, wedgeX: 997, wedgeY: 156, gradientId: 'grad-middle', accentColor: THEME_PALETTE.middle },
  { id: 'ring-tip', cx: 1070, cy: 272, rx: 40, ry: 88, rotate: 9, wedgeX: 1073, wedgeY: 200, gradientId: 'grad-ring', accentColor: THEME_PALETTE.ring },
  { id: 'pinky-tip', cx: 1126, cy: 338, rx: 38, ry: 78, rotate: 14, wedgeX: 1130, wedgeY: 274, gradientId: 'grad-pinky', accentColor: THEME_PALETTE.pinky },
];

const LEFT_TIPS: readonly FingerTipSpec[] = [
  { ...BASE_TIPS[0], finger: 'left_thumb' },
  { ...BASE_TIPS[1], finger: 'left_index' },
  { ...BASE_TIPS[2], finger: 'left_middle' },
  { ...BASE_TIPS[3], finger: 'left_ring' },
  { ...BASE_TIPS[4], finger: 'left_pinky' },
];

const RIGHT_TIPS: readonly FingerTipSpec[] = [
  { ...BASE_TIPS[0], finger: 'right_thumb' },
  { ...BASE_TIPS[1], finger: 'right_index' },
  { ...BASE_TIPS[2], finger: 'right_middle' },
  { ...BASE_TIPS[3], finger: 'right_ring' },
  { ...BASE_TIPS[4], finger: 'right_pinky' },
];

const GRADIENT_COLORS: ReadonlyArray<{ id: string; hex: string }> = [
  { id: 'grad-thumb', hex: '#E0A379' },
  { id: 'grad-pinky', hex: THEME_PALETTE.pinky },
  { id: 'grad-ring', hex: THEME_PALETTE.ring },
  { id: 'grad-middle', hex: THEME_PALETTE.middle },
  { id: 'grad-index', hex: THEME_PALETTE.index },
];

const HAND_CENTER_X = 945;
const HAND_CENTER_Y = 398;
const HAND_SCALE = 0.65;
const HAND_TILT_DEG = 12;
const LEFT_TX = 294;
const RIGHT_TX = 1082;
const HAND_TY = 298;

function toWorldPoint(px: number, py: number, hand: 'left' | 'right') {
  const tx = hand === 'left' ? LEFT_TX : RIGHT_TX;
  const deg = hand === 'left' ? HAND_TILT_DEG : -HAND_TILT_DEG;
  const rad = (deg * Math.PI) / 180;
  const dx = (px - HAND_CENTER_X) * (hand === 'left' ? -HAND_SCALE : HAND_SCALE);
  const dy = (py - HAND_CENTER_Y) * HAND_SCALE;
  return {
    x: tx + dx * Math.cos(rad) - dy * Math.sin(rad),
    y: HAND_TY + dx * Math.sin(rad) + dy * Math.cos(rad),
  };
}

export interface HandsGuideProps {
  activeFinger?: FingerId;
  /** F/J 홈 체크인처럼 복수 손가락을 동시에 강조할 때 사용 */
  highlightFingers?: readonly FingerId[];
  /** 현재 글자에 쓰이는 손가락들(미리 밝힘) */
  preparedFingers?: readonly FingerId[];
  isErrorShake?: boolean;
  /** 다크 스테이지 배경일 때 손 일러스트 주변 림라이트 색상 */
  rimLightColor?: string;
  /** 다크 스테이지 배경일 때 손가락 쐐기(▼) 네온 림 색상 */
  wedgeAccentColor?: string;
}

export function HandsGuide({
  activeFinger,
  highlightFingers,
  preparedFingers = [],
  isErrorShake = false,
  rimLightColor,
  wedgeAccentColor,
}: HandsGuideProps) {
  const getFingerState = (finger: FingerId): 'active' | 'prepared' | 'idle' => {
    if (highlightFingers && highlightFingers.length > 0) {
      return highlightFingers.includes(finger) ? 'active' : 'idle';
    }
    if (activeFinger === finger) return 'active';
    if (preparedFingers.includes(finger)) return 'prepared';
    return 'idle';
  };

  const renderHand = (hand: 'left' | 'right') => {
    const tips = hand === 'left' ? LEFT_TIPS : RIGHT_TIPS;
    const hasActiveTip = tips.some((tip) => getFingerState(tip.finger) === 'active');
    const shakeHand = hasActiveTip && isErrorShake;

    const tx = hand === 'left' ? LEFT_TX : RIGHT_TX;
    const deg = hand === 'left' ? HAND_TILT_DEG : -HAND_TILT_DEG;
    const sx = hand === 'left' ? -HAND_SCALE : HAND_SCALE;
    const transform = `translate(${tx}, ${HAND_TY}) rotate(${deg}) scale(${sx}, ${HAND_SCALE}) translate(${-HAND_CENTER_X}, ${-HAND_CENTER_Y})`;

    return (
      <g id={`${hand}-hand-group`} transform={transform}>
        <g
          className={shakeHand ? 'animate-finger-shake' : undefined}
          mask="url(#hand-wrist-fade)"
        >
          {/* 0. 콤팩트 후광 (손 뒤 레이어: 테두리만 살짝 감싸고 쐐기 영역 제외) */}
          {tips.map((tip) => {
            const st = getFingerState(tip.finger);
            if (st === 'idle') return null;
            const isAct = st === 'active';
            return (
              <ellipse
                key={`${hand}-${tip.id}-halo`}
                cx={tip.cx}
                cy={tip.cy + 2}
                rx={isAct ? tip.rx * 0.88 : tip.rx * 0.72}
                ry={isAct ? tip.ry * 0.76 : tip.ry * 0.64}
                transform={`rotate(${tip.rotate} ${tip.cx} ${tip.cy})`}
                fill={tip.accentColor}
                opacity={isAct ? 0.65 : 0.35}
                filter="url(#finger-halo-blur)"
                className={isAct ? 'animate-halo-pulse' : undefined}
              />
            );
          })}

          {/* 1. right_hand.svg 살구색 그라데이션 채우기 */}
          <use href="#right-hand-shape" fill="url(#hand-fill)" />

          {/* 2. 손 외곽선 clipPath 내부 3단계 명암 대비 (미사용 0.06 / 준비 0.68 / 현재 1.0) */}
          <g clipPath="url(#right-hand-clip)">
            {tips.map((tip) => {
              const st = getFingerState(tip.finger);
              const opacity =
                st === 'active' ? 1.0 : st === 'prepared' ? 0.68 : 0.06;
              return (
                <g
                  key={`${hand}-${tip.id}`}
                  style={{
                    opacity,
                    transform: st === 'active' ? 'scale(1.06)' : 'scale(1)',
                    transformOrigin: `${tip.cx}px ${tip.cy}px`,
                    transition: 'opacity 160ms ease, transform 180ms ease',
                  }}
                >
                  <ellipse
                    id={`${hand}-${tip.id}`}
                    className="tip-ellipse"
                    cx={tip.cx}
                    cy={tip.cy}
                    rx={tip.rx}
                    ry={tip.ry}
                    transform={`rotate(${tip.rotate} ${tip.cx} ${tip.cy})`}
                    fill={`url(#${tip.gradientId})`}
                  />
                </g>
              );
            })}
          </g>

          {/* 3. 최상단 손 외곽선 스트로크 */}
          <use
            href="#right-hand-shape"
            fill="none"
            stroke="url(#hand-stroke)"
            strokeWidth={3.8}
            strokeLinejoin="round"
            strokeLinecap="round"
          />
        </g>
      </g>
    );
  };

  const renderVerticalWedges = (hand: 'left' | 'right') => {
    const tips = hand === 'left' ? LEFT_TIPS : RIGHT_TIPS;
    return tips.map((tip) => {
      if (getFingerState(tip.finger) !== 'active') return null;
      const { x, y } = toWorldPoint(tip.wedgeX, tip.wedgeY, hand);
      return (
        <g
          key={`${hand}-${tip.id}-wedge`}
          className="animate-wedge-bounce"
          style={
            wedgeAccentColor
              ? { filter: `drop-shadow(0 0 8px ${wedgeAccentColor})` }
              : undefined
          }
        >
          <polygon
            points={`${x - 9},${y - 14} ${x + 9},${y - 14} ${x},${y}`}
            fill={wedgeAccentColor ? '#FFFFFF' : '#1E293B'}
            stroke={wedgeAccentColor}
            strokeWidth={wedgeAccentColor ? 2.4 : undefined}
            strokeLinejoin={wedgeAccentColor ? 'round' : undefined}
          />
        </g>
      );
    });
  };

  return (
    <svg
      viewBox="0 0 1376 768"
      className="w-full h-full pointer-events-none select-none transition-[filter] duration-300"
      style={
        rimLightColor
          ? { filter: `brightness(0.9) drop-shadow(0 0 14px ${rimLightColor})` }
          : undefined
      }
      aria-hidden="true"
    >
      <defs>
        <path id="right-hand-shape" d={RIGHT_HAND_PATH} />
        <clipPath id="right-hand-clip">
          <use href="#right-hand-shape" />
        </clipPath>
        <filter
          id="finger-halo-blur"
          x="-30%"
          y="-30%"
          width="160%"
          height="160%"
        >
          <feGaussianBlur stdDeviation="9" />
        </filter>

        <linearGradient id="hand-fill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#fbd9bd" />
          <stop offset="48%" stopColor="#fbdcc5" />
          <stop offset="100%" stopColor="#ffdfc9" />
        </linearGradient>
        <linearGradient id="hand-stroke" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#e5b995" />
          <stop offset="100%" stopColor="#e4b894" />
        </linearGradient>

        {/* 손목 하단 20%를 부드럽게 페이드 아웃하여 외곽 절단감 제거 */}
        <linearGradient id="wrist-fade-grad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="1" />
          <stop offset="76%" stopColor="#ffffff" stopOpacity="1" />
          <stop offset="96%" stopColor="#ffffff" stopOpacity="0" />
        </linearGradient>
        <mask id="hand-wrist-fade">
          <rect x="700" y="140" width="500" height="520" fill="url(#wrist-fade-grad)" />
        </mask>

        {GRADIENT_COLORS.map(({ id, hex }) => {
          return (
            <radialGradient key={id} id={id} cx="50%" cy="22%" r="72%">
              <stop offset="0%" stopColor={hex} stopOpacity="0.96" />
              <stop offset="55%" stopColor={hex} stopOpacity="0.48" />
              <stop offset="100%" stopColor="#fbdcc5" stopOpacity="0" />
            </radialGradient>
          );
        })}
      </defs>

      {renderHand('left')}
      {renderHand('right')}

      {/* 손 방향과 무관하게 항상 수직 아래를 향하는 고대비 ▼ 쐐기 */}
      {renderVerticalWedges('left')}
      {renderVerticalWedges('right')}
    </svg>
  );
}
