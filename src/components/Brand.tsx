import { Image } from 'react-native';

const logo = require('../../assets/logo.png');
const ratio = 591 / 355;

// The official Music Angels logo, shown whole. The artwork includes the name.
export function Brand({ compact }: { compact: boolean }) {
  const height = compact ? 60 : 68;
  return (
    <Image
      source={logo}
      accessibilityLabel="Music Angels Inc."
      resizeMode="contain"
      style={{ width: Math.round(height * ratio), height }}
    />
  );
}
