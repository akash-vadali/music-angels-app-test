import { Platform } from 'react-native';
import type { Download } from '../utils/exports';

const types = {
  ics: { mimeType: 'text/calendar', UTI: 'com.apple.ical.ics' },
  csv: { mimeType: 'text/csv', UTI: 'public.comma-separated-values-text' },
  json: { mimeType: 'application/json', UTI: 'public.json' },
};

export async function saveFile({ content, filename, format }: Download) {
  const options = types[format];
  if (Platform.OS === 'web') {
    const url = URL.createObjectURL(new Blob([content], { type: options.mimeType + ';charset=utf-8' }));
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = filename;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
    return;
  }
  const { File, Paths } = await import('expo-file-system');
  const Sharing = await import('expo-sharing');
  if (!(await Sharing.isAvailableAsync())) throw new Error('Sharing is unavailable');
  const file = new File(Paths.cache, filename);
  file.create({ overwrite: true });
  file.write(content);
  await Sharing.shareAsync(file.uri, { ...options, dialogTitle: filename });
}
