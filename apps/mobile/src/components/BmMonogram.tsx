import Svg, { Rect, Text as SvgText } from 'react-native-svg';
import { COLORS } from '@/lib/theme';

export function BmMonogram({ size = 48, light = false }: { size?: number; light?: boolean }) {
  const stroke = light ? COLORS.ivory : COLORS.champagne;
  const fill = light ? COLORS.ivory : COLORS.charcoal;

  return (
    <Svg width={size} height={size} viewBox="0 0 40 40" fill="none">
      <Rect x="1.5" y="1.5" width="37" height="37" rx="2" stroke={stroke} strokeWidth="1.4" />
      <SvgText
        x="20"
        y="25"
        textAnchor="middle"
        fill={fill}
        fontSize="15"
        fontFamily="serif"
        letterSpacing="1.5"
      >
        BM
      </SvgText>
    </Svg>
  );
}
