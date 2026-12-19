import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useReducer,
  useState,
  type ReactNode,
} from 'react';
import { ActivityIndicator, AppState, Linking, Platform, Pressable, Text, View } from 'react-native';
import type { Community, Member, Translate } from '../domain/models';
import { viewer } from '../domain/access';
import { type Command, reduceCommunity } from '../domain/reducer';
import { communityRepository, type CommunityRepository } from '../repositories/community';
import { saveFile } from '../repositories/files';
import type { Download } from '../utils/exports';
import { validLink } from '../utils/labels';
import { color, ui } from '../theme';

interface Store {
  data: Community;
  me: Member;
  now: number;
  lang: Community['language'];
  t: Translate;
  send: (action: Command) => void;
  reset: () => void;
  notify: (message: string) => void;
  download: (file: Download) => Promise<void>;
  openLink: (url: string) => Promise<void>;
}

const Context = createContext<Store | null>(null);
export function useCommunity() {
  const value = useContext(Context);
  if (!value) throw new Error('CommunityProvider is missing');
  return value;
}

type Update = { initial: Community } | { command: Command; at: number };
function reducer(previous: Community | undefined, update: Update) {
  if ('initial' in update) return update.initial;
  return previous && reduceCommunity(previous, update.command, update.at);
}

export function CommunityProvider({
  children,
  repository = communityRepository,
}: {
  children: ReactNode;
  repository?: CommunityRepository;
}) {
  const [data, dispatch] = useReducer(reducer, undefined);
  const [loadError, setLoadError] = useState(false);
  const [saveError, setSaveError] = useState(false);
  const [attempt, retry] = useReducer((v: number) => v + 1, 0);
  const [now, setNow] = useState(Date.now);
  const [toast, setToast] = useState('');
  const send = useCallback((command: Command) => dispatch({ command, at: Date.now() }), []);
  useEffect(() => {
    if (data) return;
    let live = true;
    repository
      .read()
      .then(initial => {
        if (live) dispatch({ initial });
      })
      .catch(() => {
        if (live) setLoadError(true);
      });
    return () => {
      live = false;
    };
  }, [data, attempt, repository]);

  useEffect(() => {
    // Read failures must never trigger a write of sample data over a saved copy.
    if (!data || loadError) return;
    let live = true;
    repository
      .write(data)
      .then(() => {
        if (live) setSaveError(false);
      })
      .catch(() => {
        if (live) setSaveError(true);
      });
    return () => {
      live = false;
    };
  }, [data, attempt, repository, loadError]);

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 30000);
    const sub = AppState.addEventListener('change', state => {
      if (state === 'active') setNow(Date.now());
    });
    return () => {
      clearInterval(timer);
      sub.remove();
    };
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(''), 2800);
    return () => clearTimeout(timer);
  }, [toast]);

  const lang = data?.language || 'en';
  useEffect(() => {
    if (Platform.OS === 'web') document.documentElement.lang = lang;
  }, [lang]);
  const t = useCallback<Translate>((en, es) => (lang === 'es' ? es : en), [lang]);
  if (!data)
    return (
      <View style={[ui.flex, ui.paper, { justifyContent: 'center', alignItems: 'center' }]}>
        {loadError ? (
          <>
            <Text style={ui.subheading}>Music Angels</Text>
            <Text style={ui.note}>
              We couldn’t open the data on this device. Your saved copy has been left in place.
            </Text>
            <Pressable
              accessibilityRole="button"
              onPress={() => {
                setLoadError(false);
                retry();
              }}
              style={{ minHeight: 44, justifyContent: 'center' }}>
              <Text style={ui.link}>Try again</Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              onPress={() => dispatch({ initial: repository.demo() })}
              style={{ minHeight: 44, justifyContent: 'center' }}>
              <Text style={ui.link}>Try a temporary demo without saving</Text>
            </Pressable>
          </>
        ) : (
          <ActivityIndicator color={color.navy} />
        )}
      </View>
    );

  async function download(file: Download) {
    try {
      await saveFile(file);
    } catch {
      setToast(
        t(
          'Unable to export this file. Please try again.',
          'No se pudo exportar el archivo. Inténtalo de nuevo.',
        ),
      );
    }
  }
  async function openLink(url: string) {
    try {
      if (!validLink(url)) throw new Error();
      await Linking.openURL(url);
    } catch {
      setToast(t('This link could not be opened.', 'No se pudo abrir el enlace.'));
    }
  }
  return (
    <Context.Provider
      value={{
        data,
        me: viewer(data),
        now,
        lang,
        t,
        send,
        notify: setToast,
        download,
        openLink,
        reset: () => send({ type: 'reset', fresh: repository.demo() }),
      }}>
      {loadError && (
        <View style={{ padding: 12, backgroundColor: color.paleAmber }}>
          <Text style={[ui.note, { color: color.amber }]}>
            {t(
              'Temporary demo · Changes are not saved on this device.',
              'Demostración temporal · Los cambios no se guardarán en este dispositivo.',
            )}
          </Text>
        </View>
      )}
      {saveError && (
        <Pressable
          accessibilityRole="button"
          onPress={retry}
          style={{ padding: 14, backgroundColor: color.paleBrick }}>
          <Text style={ui.error}>
            {t(
              'Changes could not be saved. Check device storage and tap to retry.',
              'No se guardaron los cambios. Revisa el espacio disponible y toca para reintentar.',
            )}
          </Text>
        </Pressable>
      )}
      {children}
      {!!toast && (
        <View
          pointerEvents="none"
          style={{
            position: 'absolute',
            bottom: 84,
            alignSelf: 'center',
            backgroundColor: color.navy,
            paddingHorizontal: 18,
            paddingVertical: 12,
            maxWidth: '92%',
            borderRadius: 8,
          }}>
          <Text
            accessibilityRole="alert"
            accessibilityLiveRegion="polite"
            style={[ui.note, { color: color.white, textAlign: 'center' }]}>
            {toast}
          </Text>
        </View>
      )}
    </Context.Provider>
  );
}
