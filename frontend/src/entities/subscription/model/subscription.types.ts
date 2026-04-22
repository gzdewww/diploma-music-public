export type ProducerFollowSource =
  | 'DISCOVERY'
  | 'PRODUCERS_PAGE'
  | 'PROFILE_PAGE'
  | 'TRACK_PAGE'
  | 'SYSTEM';

export interface FollowedProducerEntry {
  key: string;
  displayName: string;
  profileUserId: string | null;
  followedAt: string;
  source: ProducerFollowSource;
}

export interface ProducerFollowEvent {
  id: string;
  createdAt: string;
  type: 'FOLLOWED' | 'UNFOLLOWED';
  producerKey: string;
  producerDisplayName: string;
  source: ProducerFollowSource;
}

export interface ToggleProducerFollowPayload {
  producerName: string;
  profileUserId?: string | null;
  source?: ProducerFollowSource;
}

export interface SubscriptionState {
  followedProducerNames: string[];
  followedProducers: FollowedProducerEntry[];
  followEvents: ProducerFollowEvent[];
}

export const normalizeProducerFollowKey = (value: string) => value.trim().toLowerCase();
