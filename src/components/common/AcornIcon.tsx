import acornIconImg from '../../assets/themes/acorn_icon.png';

export interface AcornIconProps {
  className?: string;
}

export function AcornIcon({ className = 'w-4 h-4' }: AcornIconProps) {
  return (
    <img
      src={acornIconImg}
      alt=""
      aria-hidden="true"
      className={`inline-block object-contain align-middle shrink-0 select-none ${className}`}
    />
  );
}
