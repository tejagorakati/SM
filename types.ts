
export type StatType = 'Strength' | 'Knowledge' | 'Discipline' | 'Consistency';

export interface WorkoutDay {
  title: string;
  desc: string;
}

export type WorkoutSchedule = Record<number, WorkoutDay>;

export interface Quest {
  id: string;
  title: string;
  description: string;
  xpReward: number;
  statReward: {
    type: StatType;
    value: number;
  };
  category: string;
  isDynamic?: boolean;
  scheduledTime?: string; // e.g., "08:00"
  alertLeadTime?: number; // Minutes before
}

export interface Reward {
  id: string;
  title: string;
  requirement: string;
  levelNeeded: number;
  icon: string;
}

export interface Title {
  id: string;
  name: string;
  description: string;
  requirementType: 'LEVEL' | 'STREAK' | 'STAT' | 'TOTAL_QUESTS';
  requirementValue: number;
  statTarget?: StatType;
  icon: string;
}

export interface Skill {
  id: string;
  title: string;
  description: string;
  levelNeeded: number;
  icon: string;
}

export interface PlayerStats {
  name: string;
  rank: string;
  level: number;
  xp: number;
  xpToNext: number;
  strength: number;
  knowledge: number;
  discipline: number;
  consistency: number;
  streak: number;
  proteinIntake: number;
  lastCompletedDate: string | null;
  lastSystemCheck: string | null;
  activeTitleId: string | null;
  totalQuestsCompleted: number;
}

export interface GameState {
  stats: PlayerStats;
  completedQuestsToday: string[];
  customQuests: Quest[];
  customRewards: Reward[];
  customSkills: Skill[];
  customTitles: Title[];
  unlockedTitles: string[];
}
