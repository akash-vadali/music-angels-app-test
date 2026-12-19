import { Text, View } from 'react-native';
import Svg, { Ellipse, G, Path } from 'react-native-svg';
import { color, serif, ui } from '../theme';

// The winged note is the publication mark. All controls use Feather glyphs.
export function Brand({ compact }: { compact: boolean }) {
  return (
    <View accessibilityLabel="Music Angels Inc." accessible style={[ui.row, { gap: 7, flexShrink: 1 }]}>
      <Svg width={compact ? 37 : 45} height={40} viewBox="0 0 56 48" aria-hidden>
        <Ellipse
          cx="29.5"
          cy="5.5"
          rx="9.4"
          ry="3.1"
          stroke={color.brass}
          strokeWidth={2}
          fill="none"
          transform="rotate(-9 29.5 5.5)"
        />
        <G fill={color.brass}>
          <Path d="M24 28C18 16 10 17 1 11C3 21 13 19 24 28Z M22 31C15 24 9 25 4 21C6 29 14 27 22 31Z M18 34C13 31 11 33 7 29C9 35 14 35 18 34Z" />
          <Path d="M34 28C40 16 47 17 55 11C53 21 44 19 34 28Z M34 31C41 24 47 25 52 21C50 29 42 27 34 31Z M34 35C39 31 45 33 49 29C47 35 40 35 34 35Z" />
        </G>
        <Path
          fill={color.navy}
          d="M28 11C30 16 40 15 36 23C35 20 32 20 31 19V36C31 42 25 46 20 45C12 43 18 32 28 35Z"
        />
      </Svg>
      <Text
        numberOfLines={1}
        adjustsFontSizeToFit
        style={{
          fontFamily: serif,
          fontSize: compact ? 20 : 24,
          letterSpacing: -0.85,
          color: color.navy,
          flexShrink: 1,
        }}>
        Music Angels
      </Text>
    </View>
  );
}
