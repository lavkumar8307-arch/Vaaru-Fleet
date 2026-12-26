import type { CSSProperties } from 'react';

export interface LiquidDragItem {
  title: string;
  image: string;
  background?: string;
  color?: string;
  imageScale?: number;
  fullBleed?: boolean;
  alt?: string;
}

export interface LiquidDragProps {
  items?: LiquidDragItem[];
  initialIndex?: number;
  draggable?: boolean;
  rotateImages?: boolean;
  keyboard?: boolean;
  showArrows?: boolean;
  loop?: boolean;
  duration?: number;
  dragSensitivity?: number;
  distortion?: number;
  dispersion?: number;
  shine?: number;
  titleSize?: number;
  imageSize?: number;
  fontFamily?: string;
  fontWeight?: number;
  maxDpr?: number;
  onIndexChange?: (index: number) => void;
  ariaLabel?: string;
  className?: string;
  style?: CSSProperties;
}

declare const LiquidDrag: (props: LiquidDragProps) => JSX.Element | null;
export default LiquidDrag;
