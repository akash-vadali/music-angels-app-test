import { launchImageLibraryAsync } from 'expo-image-picker';
import { ImageManipulator, SaveFormat, type ImageRef } from 'expo-image-manipulator';

export async function pickPhoto() {
  const result = await launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.9 });
  if (result.canceled) return;
  const asset = result.assets[0];
  const context = ImageManipulator.manipulate(asset.uri);
  let image: ImageRef | undefined;
  try {
    if (Math.max(asset.width, asset.height) > 1080) {
      context.resize(asset.width >= asset.height ? { width: 1080 } : { height: 1080 });
    }
    image = await context.renderAsync();
    // Data URIs let a local backup include member photos without temporary picker paths.
    const output = await image.saveAsync({ format: SaveFormat.JPEG, compress: 0.7, base64: true });
    if (!output.base64) throw new Error('Could not read photo');
    return 'data:image/jpeg;base64,' + output.base64;
  } finally {
    image?.release();
    context.release();
  }
}
