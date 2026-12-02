import { type WaveFingerLabel } from '../components/keyboard/VirtualKeyboard';
import { type StageKind } from './curriculum';
import { type FingerId, KEYBOARD_SSOT } from './keyboardLayout';

export const WAVE_ACTIVE_MS = 850;
export const WAVE_GAP_MS = 240;
export const CONVERGE_REST_MS = 500;

export const WAVE_FINGER_ORDER: readonly FingerId[] = [
  'left_index',
  'left_middle',
  'left_ring',
  'left_pinky',
  'right_index',
  'right_middle',
  'right_ring',
  'right_pinky',
];

export const WAVE_FINGER_LABEL_META: Partial<
  Record<FingerId, { text: string; color: string }>
> = {
  left_index: { text: '왼손 검지', color: '#E85D3F' },
  left_middle: { text: '왼손 중지', color: '#C98A00' },
  left_ring: { text: '왼손 약지', color: '#2E9E63' },
  left_pinky: { text: '왼손 새끼', color: '#2B82E0' },
  right_index: { text: '오른손 검지', color: '#E85D3F' },
  right_middle: { text: '오른손 중지', color: '#C98A00' },
  right_ring: { text: '오른손 약지', color: '#2E9E63' },
  right_pinky: { text: '오른손 새끼', color: '#2B82E0' },
};

export interface WaveStep {
  fingers: FingerId[];
  keyCodes: string[];
  labelKeyCodes?: string[];
  extraLabels?: readonly WaveFingerLabel[];
  shiftPromotedKeyCodes?: string[];
  labelText: string;
  labelColor: string;
  cardMessage?: string;
  durationMs?: number;
  soundType?: 'finger' | 'shiftHold' | 'shiftCombo';
}

export function buildLegacyWaveSteps(
  allowedCodes: ReadonlySet<string>,
): WaveStep[] {
  const byFinger = new Map<FingerId, string[]>();
  for (const code of allowedCodes) {
    if (
      code === 'Backspace' ||
      code === 'Enter' ||
      code === 'Space' ||
      code === 'ShiftLeft' ||
      code === 'ShiftRight'
    ) {
      continue;
    }
    const cfg = KEYBOARD_SSOT[code];
    if (!cfg) continue;
    const list = byFinger.get(cfg.finger) ?? [];
    list.push(code);
    byFinger.set(cfg.finger, list);
  }

  const steps: WaveStep[] = [];
  for (const finger of WAVE_FINGER_ORDER) {
    const keyCodes = byFinger.get(finger);
    const meta = WAVE_FINGER_LABEL_META[finger];
    if (keyCodes && keyCodes.length > 0 && meta) {
      steps.push({
        fingers: [finger],
        keyCodes,
        labelText: meta.text,
        labelColor: meta.color,
      });
    }
  }
  return steps;
}

export function buildStageWaveSteps(
  stageId: string,
  kind: StageKind,
  allowedCodes: ReadonlySet<string>,
): WaveStep[] {
  if (kind === 'integration') {
    if (stageId === '18') {
      return [
        {
          fingers: ['right_middle'],
          keyCodes: ['Comma'],
          labelKeyCodes: ['Comma'],
          labelText: '오른손 중지 ( , 쉼표 )',
          labelColor: '#C98A00',
          durationMs: 850,
          soundType: 'finger',
        },
        {
          fingers: ['right_ring'],
          keyCodes: ['Period'],
          labelKeyCodes: ['Period'],
          labelText: '오른손 약지 ( . 마침표 )',
          labelColor: '#2E9E63',
          durationMs: 850,
          soundType: 'finger',
        },
      ];
    }

    if (stageId === '19') {
      return [
        {
          fingers: ['right_pinky'],
          keyCodes: ['Quote'],
          labelKeyCodes: ['Quote'],
          labelText: "오른손 새끼 ( ' )",
          labelColor: '#2B82E0',
          durationMs: 850,
          soundType: 'finger',
        },
        {
          fingers: ['right_pinky'],
          keyCodes: ['ShiftRight'],
          labelKeyCodes: ['ShiftRight'],
          shiftPromotedKeyCodes: ['Digit1'],
          labelText: '① 오른손 시프트 꾹!',
          labelColor: '#2B82E0',
          cardMessage: '오른손 시프트를 누르면 위쪽 기호(!)가 켜져요!',
          durationMs: 750,
          soundType: 'shiftHold',
        },
        {
          fingers: ['right_pinky', 'left_pinky'],
          keyCodes: ['ShiftRight', 'Digit1'],
          labelKeyCodes: ['Digit1'],
          extraLabels: [
            {
              text: '① 오른손 시프트 유지!',
              color: '#2B82E0',
              keyCodes: ['ShiftRight'],
            },
          ],
          shiftPromotedKeyCodes: ['Digit1'],
          labelText: '② 왼손 새끼로 ! 누르기',
          labelColor: '#2B82E0',
          cardMessage: '시프트를 누른 채로 왼손 새끼를 함께 눌러요!',
          durationMs: 1650,
          soundType: 'shiftCombo',
        },
        {
          fingers: ['left_pinky'],
          keyCodes: ['ShiftLeft'],
          labelKeyCodes: ['ShiftLeft'],
          shiftPromotedKeyCodes: ['Semicolon', 'Quote', 'Slash'],
          labelText: '① 왼손 시프트 꾹!',
          labelColor: '#2B82E0',
          cardMessage: '왼손 시프트를 누르면 위쪽 기호(: " ?)가 켜져요!',
          durationMs: 750,
          soundType: 'shiftHold',
        },
        {
          fingers: ['left_pinky', 'right_pinky'],
          keyCodes: ['ShiftLeft', 'Semicolon', 'Quote', 'Slash'],
          labelKeyCodes: ['Semicolon', 'Quote', 'Slash'],
          extraLabels: [
            {
              text: '① 왼손 시프트 유지!',
              color: '#2B82E0',
              keyCodes: ['ShiftLeft'],
            },
          ],
          shiftPromotedKeyCodes: ['Semicolon', 'Quote', 'Slash'],
          labelText: '② 오른손 새끼로 : " ? 누르기',
          labelColor: '#2B82E0',
          cardMessage: '시프트를 누른 채로 오른손 새끼를 함께 눌러요!',
          durationMs: 1750,
          soundType: 'shiftCombo',
        },
      ];
    }

    // 6, 12, 16, 17, 20단계: 8손가락 웨이브 생략
    return [];
  }

  return buildLegacyWaveSteps(allowedCodes);
}
