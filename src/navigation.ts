import { createContext, useContext } from 'react';

export const tabs = ['events', 'feed', 'groups', 'members', 'settings'] as const;
export type Tab = (typeof tabs)[number];

export type Route =
  | { screen: 'event' | 'attendance' | 'comments' | 'group' | 'member' | 'pair' | 'access'; id: string }
  | { screen: 'eventForm' | 'postForm' | 'groupForm'; id?: string }
  | { screen: 'manager' | 'donate' | 'market' | 'matrix' | 'profile' | 'newPair' | 'about' };

interface Navigation {
  push: (route: Route) => void;
  back: () => void;
  home: (tab: Tab) => void;
}
export const NavigationContext = createContext<Navigation | null>(null);
export function useNav() {
  const nav = useContext(NavigationContext);
  if (!nav) throw new Error('NavigationContext is missing');
  return nav;
}
