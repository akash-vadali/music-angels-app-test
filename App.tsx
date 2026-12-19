import { useEffect, useState } from 'react';
import {
  BackHandler,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { Brand } from './src/components/Brand';
import { Icon, IconButton, Sheet, type IconName } from './src/components/controls';
import { Avatar } from './src/components/layout';
import { CommunityProvider, useCommunity } from './src/data/CommunityProvider';
import { memberRole } from './src/domain/access';
import type { Translate } from './src/domain/models';
import { NavigationContext, tabs, type Route, type Tab } from './src/navigation';
import { Attendance } from './src/screens/Attendance';
import { EventDetail } from './src/screens/EventDetail';
import { EventForm, EventManager } from './src/screens/EventManager';
import { Events } from './src/screens/Events';
import { Comments, Feed, PostForm } from './src/screens/Feed';
import { GroupDetail, GroupForm, Groups } from './src/screens/Groups';
import { MemberDetail, Members, NewPair, PairDetail } from './src/screens/Members';
import { AccessEditor, PermissionMatrix, ProfileEditor, Settings } from './src/screens/Settings';
import { About, Giving } from './src/screens/Support';
import { color, gutter, pressedStyle, ui } from './src/theme';
import { roleLabel } from './src/utils/labels';

const roots = { events: Events, feed: Feed, groups: Groups, members: Members, settings: Settings };
const icons: Record<Tab, IconName> = {
  events: 'calendar',
  feed: 'book-open',
  groups: 'users',
  members: 'user',
  settings: 'settings',
};

function routeTitle(route: Route, t: Translate) {
  switch (route.screen) {
    case 'manager':
      return t('Event manager', 'Gestionar eventos');
    case 'eventForm':
      return route.id ? t('Edit event', 'Editar evento') : t('Create event', 'Crear evento');
    case 'event':
      return t('Event details', 'Detalles del evento');
    case 'attendance':
      return t('Attendance', 'Asistencia');
    case 'postForm':
      return route.id ? t('Edit post', 'Editar publicación') : t('New post', 'Nueva publicación');
    case 'comments':
      return t('Discussion', 'Comentarios');
    case 'group':
      return t('Group details', 'Detalles del grupo');
    case 'groupForm':
      return route.id ? t('Edit group', 'Editar grupo') : t('New group', 'Crear grupo');
    case 'member':
      return t('Member profile', 'Perfil de miembro');
    case 'newPair':
      return t('New pairing', 'Nueva pareja');
    case 'pair':
      return t('Mentorship', 'Mentoría');
    case 'profile':
      return t('Edit profile', 'Editar perfil');
    case 'matrix':
      return t('Roles & permissions', 'Roles y permisos');
    case 'access':
      return t('Member access', 'Acceso');
    case 'donate':
      return t('Donate & Gifting', 'Donaciones');
    case 'market':
      return t('Marketplace', 'Tienda');
    case 'about':
      return t('About', 'Información');
  }
}

function Detail({ route }: { route: Route }) {
  switch (route.screen) {
    case 'manager':
      return <EventManager />;
    case 'eventForm':
      return <EventForm id={route.id} />;
    case 'event':
      return <EventDetail id={route.id} />;
    case 'attendance':
      return <Attendance id={route.id} />;
    case 'postForm':
      return <PostForm id={route.id} />;
    case 'comments':
      return <Comments id={route.id} />;
    case 'group':
      return <GroupDetail id={route.id} />;
    case 'groupForm':
      return <GroupForm id={route.id} />;
    case 'member':
      return <MemberDetail id={route.id} />;
    case 'newPair':
      return <NewPair />;
    case 'pair':
      return <PairDetail id={route.id} />;
    case 'profile':
      return <ProfileEditor />;
    case 'matrix':
      return <PermissionMatrix />;
    case 'access':
      return <AccessEditor id={route.id} />;
    case 'donate':
      return <Giving market={false} />;
    case 'market':
      return <Giving market />;
    case 'about':
      return <About />;
  }
}

function ViewAs({ onChange, small }: { onChange: () => void; small: boolean }) {
  const { t, me, data, send } = useCommunity();
  const [open, setOpen] = useState(false);
  const role = roleLabel(memberRole(me), t);
  const shortRole =
    me.role === 'Member'
      ? me.status === 'Student'
        ? t('Student', 'Estudiante')
        : t('Adult', 'Adulto')
      : me.role === 'Approved Contributor'
        ? t('Contributor', 'Colaborador')
        : role;
  const first = ['Admin', 'Co-Admin', 'Approved Contributor', 'Student Member', 'Adult Member'].flatMap(
    type => data.members.filter(m => memberRole(m) === type).slice(0, 1),
  );
  const people = [...first, ...data.members.filter(m => !first.includes(m))];
  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('View as', 'Ver como') + ' · ' + role}
        onPress={() => setOpen(true)}
        style={state => [ui.row, { minHeight: 44, gap: 7 }, pressedStyle(state)]}>
        {!small && <Avatar member={me} size={32} />}
        <View style={{ gap: 1 }}>
          <Text style={{ color: color.muted, fontSize: 11.5, lineHeight: 14 }}>
            {t('View as', 'Ver como')}
          </Text>
          <Text style={ui.link}>{shortRole}</Text>
        </View>
        <Icon name="chevron-down" size={15} />
      </Pressable>
      <Sheet visible={open} onClose={() => setOpen(false)} title={t('View as', 'Ver como')}>
        {people.map((m, index) => (
          <View key={m.id}>
            {index === first.length && (
              <Text style={[ui.eyebrow, { paddingVertical: 14 }]}>
                {t('Other members', 'Otros miembros')}
              </Text>
            )}
            <Pressable
              accessibilityRole="radio"
              aria-checked={me.id === m.id}
              onPress={() => {
                setOpen(false);
                if (me.id !== m.id) {
                  onChange();
                  send({ type: 'view', id: m.id });
                }
              }}
              style={state => [ui.row, ui.line, { paddingVertical: 11 }, pressedStyle(state)]}>
              <Avatar member={m} size={39} />
              <View style={ui.flex}>
                <Text style={ui.label}>{roleLabel(memberRole(m), t)}</Text>
                <Text style={ui.small}>{m.name}</Text>
              </View>
              {me.id === m.id && <Icon name="check" />}
            </Pressable>
          </View>
        ))}
      </Sheet>
    </>
  );
}

function Shell() {
  const { t, me } = useCommunity();
  const { width } = useWindowDimensions();
  const [tab, setTab] = useState<Tab>('events');
  const [stack, setStack] = useState<Route[]>([]);
  const current = stack[stack.length - 1];
  const home = (key: Tab) => {
    setStack([]);
    setTab(key);
  };
  const push = (route: Route) => setStack(old => [...old, route]);
  const back = () => setStack(old => old.slice(0, -1));
  const Root = roots[tab];
  const labels = {
    events: t('Events', 'Eventos'),
    feed: t('Feed', 'Muro'),
    groups: t('Groups', 'Grupos'),
    members: t('Members', 'Miembros'),
    settings: t('Settings', 'Ajustes'),
  };
  useEffect(() => {
    if (!current) return;
    const handler = BackHandler.addEventListener('hardwareBackPress', () => {
      back();
      return true;
    });
    return () => handler.remove();
  }, [current]);
  return (
    <NavigationContext.Provider value={{ push, back, home }}>
      <View style={[styles.header, ui.line, current && { paddingLeft: 7 }]}>
        {current ? (
          <View style={[ui.row, ui.flex, { gap: 4 }]}>
            <IconButton icon="arrow-left" label={t('Back', 'Volver')} onPress={back} size={22} />
            <Text accessibilityRole="header" style={[ui.label, ui.flex, { color: color.navy, fontSize: 16 }]}>
              {routeTitle(current, t)}
            </Text>
          </View>
        ) : (
          <Brand compact={width < 380} />
        )}
        <ViewAs small={!!current || width < 360} onChange={() => setStack([])} />
      </View>
      <View style={ui.flex} key={me.id}>
        <View style={[ui.flex, !!current && styles.hidden]}>
          <Root />
        </View>
        {stack.map((route, i) => (
          <View key={i + route.screen} style={[ui.flex, i < stack.length - 1 && styles.hidden]}>
            <Detail route={route} />
          </View>
        ))}
      </View>
      <View accessibilityRole="tablist" style={[styles.bar, ui.topLine]}>
        {tabs.map(key => {
          const selected = tab === key;
          const tint = selected ? color.navy : color.muted;
          return (
            <Pressable
              key={key}
              accessibilityRole="tab"
              accessibilityLabel={labels[key]}
              aria-selected={selected}
              onPress={() => home(key)}
              style={state => [styles.navItem, pressedStyle(state)]}>
              {selected && <View style={styles.activeLine} />}
              <Icon name={icons[key]} size={22} tint={tint} />
              <Text style={[styles.navText, { color: tint, fontWeight: selected ? '700' : '500' }]}>
                {labels[key]}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </NavigationContext.Provider>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <StatusBar style="dark" />
      <View style={styles.desktop}>
        <SafeAreaView style={styles.frame}>
          <KeyboardAvoidingView
            style={[ui.flex, { backgroundColor: color.paper }]}
            behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
            <CommunityProvider>
              <Shell />
            </CommunityProvider>
          </KeyboardAvoidingView>
        </SafeAreaView>
      </View>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  desktop: { flex: 1, alignItems: 'center', backgroundColor: color.outer },
  frame: { width: '100%', maxWidth: 430, backgroundColor: color.white, flex: 1, overflow: 'hidden' },
  hidden: { display: 'none' },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: gutter,
    paddingVertical: 11,
    minHeight: 68,
    backgroundColor: color.white,
  },
  bar: { flexDirection: 'row', backgroundColor: color.white },
  navItem: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    minHeight: 70,
    flex: 1,
    paddingTop: 10,
    paddingBottom: 9,
  },
  navText: { fontSize: 12, lineHeight: 16, textAlign: 'center' },
  activeLine: { position: 'absolute', top: -1, width: 35, height: 3, backgroundColor: color.brass },
});
