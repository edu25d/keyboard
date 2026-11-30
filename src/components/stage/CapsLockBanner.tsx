export interface CapsLockBannerProps {
  visible: boolean;
}

export function CapsLockBanner({ visible }: CapsLockBannerProps) {
  if (!visible) return null;

  return (
    <div
      role="alert"
      className="mx-auto px-4 py-2 rounded-xl bg-amber-100 border-2 border-amber-400 text-amber-900 text-xs sm:text-sm font-bold shadow-md flex items-center gap-2"
    >
      <span aria-hidden="true">⚠️</span>
      <span>
        Caps Lock이 켜져 있어요! 키보드 왼쪽의 Caps Lock 키를 한 번 눌러 꺼주세요.
      </span>
    </div>
  );
}
