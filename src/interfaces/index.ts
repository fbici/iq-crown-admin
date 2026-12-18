export interface IUser {
  id: string;
  username: string;
  email: string;
  country?: string;
  countryCode?: string;
  level: number;
  totalXp: number;
  coins: number;
  league: string;
  gamesPlayed: number;
  gamesWon: number;
  bestScore: number;
  accuracy: number;
  averageAccuracy?: number;
  averageTime: number;
  averageResponseTime?: number;
  status: string;
  createdAt?: string;
  lastActiveAt?: string;
}

export interface IQuestion {
  id: string;
  text: string;
  options: string[];
  correctIndex: number;
  category: string;
  difficulty: number;
  timeLimitSeconds: number;
  explanation?: string;
  continentId?: string;
  countryId?: string;
  imageUrl?: string | null;
  timesPlayed?: number;
  timesCorrect?: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface ICategory {
  id: string;
  name: string;
  description: string;
  iconCodePoint: number;
  color: number;
  questionCount: number;
  isLocked: boolean;
}

export interface IEvent {
  id: string;
  title: string;
  description: string;
  image?: string;
  startDate: string;
  endDate: string;
  bonusXp: number;
  bonusCoins: number;
  enabled: boolean;
}

export interface IAnnouncement {
  id: string;
  title: string;
  message: string;
  image?: string;
  priority: number;
  startDate: string;
  endDate: string;
  enabled: boolean;
}

export interface IGameConfig {
  maintenance: boolean;
  adsEnabled: boolean;
  quizEnabled: boolean;
  millionaireEnabled: boolean;
  dailyChallengeEnabled: boolean;
  dailyRewardXp: number;
  dailyRewardCoins: number;
  minimumVersion: string;
  latestVersion: string;
  forceUpdate: boolean;
}

// ─── AdMob Config ─────────────────────────────────

export interface IAdsConfig {
  adsEnabled: boolean;
  rewardedEnabled: boolean;
  interstitialEnabled: boolean;
  bannerEnabled: boolean;
  rewardMultiplier: number;
  interstitialFrequency: number;
  rewardedCooldown: number;
  bannerRefresh: number;
  maxRewardPerDay: number;
}

export interface IAdRewards {
  coinsBonus: number;
  xpBonus: number;
  timeBonusSeconds: number;
  jokersBonus: number;
  chestRewardEnabled: boolean;
  chestRewardCoins: number;
  dailyChallengeReroll: boolean;
}

export interface IAdRewardLog {
  id: string;
  uid: string;
  username: string;
  adType: 'rewarded' | 'interstitial' | 'banner';
  rewardType: 'coins' | 'xp' | 'time' | 'joker' | 'chest' | 'reroll';
  rewardAmount: number;
  timestamp: string;
}

export interface IAdStats {
  rewardedViewsToday: number;
  interstitialViewsToday: number;
  bannerImpressionsToday: number;
  uniqueViewersToday: number;
  totalRewardsGiven: number;
  totalCoinsDistributed: number;
  totalXpDistributed: number;
  completionRate: number;
}

// ─── Continental Management ────────────────────────

export interface IContinent {
  id: string;
  name: string;
  emoji: string;
  color: number;
  description: string;
  order: number;
  enabled: boolean;
  countryCount: number;
  questionCount: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface ICountry {
  id: string;
  name: string;
  continentId: string;
  flagEmoji: string;
  color: number;
  enabled: boolean;
  description: string;
  capital: string;
  population?: string;
  categoryIds: string[];
  questionCount: number;
  avgDifficulty: number;
  playerCount: number;
  gamesPlayed: number;
  avgTime: number;
  avgAccuracy: number;
  xpDistributed: number;
  coinsDistributed: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface IContinentalCategory {
  id: string;
  name: string;
  icon: string;
  color: number;
  description: string;
  order: number;
  enabled: boolean;
  countryIds: string[];
  questionCount: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface IContinentStats {
  continentId: string;
  questionsByContinent: { name: string; value: number }[];
  topCountries: { name: string; questions: number; players: number }[];
  avgDifficulty: number;
  totalPlayers: number;
  totalGames: number;
  avgTime: number;
  avgAccuracy: number;
}

export interface IAuditLog {
  id: string;
  admin: string;
  action: string;
  entity: string;
  entityId: string;
  oldValue?: any;
  newValue?: any;
  timestamp: string;
}

// ─── Tournaments ──────────────────────────────────

export interface ISeason {
  id: string;
  name: string;
  number: number;
  startDate: string;
  endDate: string;
  status: 'upcoming' | 'active' | 'ended';
  description: string;
  tournamentsCount: number;
  participantsCount: number;
  createdAt?: string;
}

export interface ITournament {
  id: string;
  name: string;
  description: string;
  image?: string;
  color: string;
  icon: string;
  startDate: string;
  endDate: string;
  seasonId?: string;
  gameMode: 'quiz' | 'millionaire' | 'daily' | 'continental' | 'mixed';
  categories: string[];
  leagues: string[];
  languages: string[];
  maxParticipants: number;
  currentParticipants: number;
  status: 'draft' | 'published' | 'active' | 'ended' | 'cancelled';
  rewardsConfig: ITournamentRewards;
  questionsCount: number;
  gamesPlayed: number;
  xpDistributed: number;
  coinsDistributed: number;
  adRevenue: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface ITournamentRewards {
  first: { coins: number; xp: number; badge?: string; title?: string; frame?: string; avatar?: string };
  second: { coins: number; xp: number; badge?: string; title?: string };
  third: { coins: number; xp: number; badge?: string; title?: string };
  top10: { coins: number; xp: number; badge?: string };
  allParticipants: { coins: number; xp: number; badge?: string };
}

export interface ITournamentParticipant {
  id: string;
  tournamentId: string;
  uid: string;
  username: string;
  email: string;
  score: number;
  gamesPlayed: number;
  correctAnswers: number;
  totalQuestions: number;
  avgResponseTime: number;
  rank: number;
  rewardsEarned: { coins: number; xp: number; badges: string[] };
  status: 'active' | 'excluded' | 'banned';
  joinedAt: string;
  lastPlayedAt: string;
}

export interface ITournamentRanking {
  uid: string;
  username: string;
  score: number;
  rank: number;
  gamesPlayed: number;
  accuracy: number;
  country?: string;
  league?: string;
  level?: number;
}

export interface ITournamentActivity {
  id: string;
  tournamentId: string;
  action: 'create' | 'update' | 'publish' | 'activate' | 'end' | 'cancel' | 'join' | 'leave' | 'reward' | 'exclude' | 'ban';
  admin?: string;
  uid?: string;
  username?: string;
  details: string;
  timestamp: string;
}
