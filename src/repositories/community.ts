import AsyncStorage from '@react-native-async-storage/async-storage';
import { localCommunity } from './localCommunity';

export type { CommunityRepository } from './localCommunity';
export const communityRepository = localCommunity(AsyncStorage);
