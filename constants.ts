
import { Quest, Reward, Skill, PlayerStats, WorkoutSchedule, Title } from './types';

export const WORKOUT_SCHEDULE: WorkoutSchedule = {
  0: { title: "Recovery Phase", desc: "Rest day. Light stretching or 20min meditation recommended." },
  1: { title: "Chest & Tricep Split", desc: "Push day. Focus: Bench Press, Overhead Extensions, Dips." },
  2: { title: "Back & Bicep + Forearms", desc: "Pull day. Focus: Deadlifts, Rows, Curls, Wrist Curls." },
  3: { title: "Shoulders & Legs", desc: "Foundation day. Focus: Squats, Military Press, Lunges." },
  4: { title: "Chest & Tricep Split", desc: "Push day. Focus: Bench Press, Overhead Extensions, Dips." },
  5: { title: "Back & Bicep Split", desc: "Pull day. Focus: Lat Pulldowns, Hammer Curls, Face Pulls." },
  6: { title: "Shoulders & Legs", desc: "Foundation day. Focus: Squats, Military Press, Lunges." }
};

export const DEFAULT_QUESTS: Quest[] = [
  { 
    id: 'q-workout', 
    title: 'Daily Workout', 
    description: 'Dynamic based on day of week', 
    xpReward: 100, 
    statReward: { type: 'Strength', value: 2 }, 
    category: 'Physical',
    isDynamic: true 
  },
  { id: 'q2', title: 'Mental Fortress', description: 'Deep study or coding for 2 hours.', xpReward: 60, statReward: { type: 'Knowledge', value: 1 }, category: 'Mental' },
  { id: 'q3', title: 'Shadow Focus', description: 'No phone/social media for 4 hours.', xpReward: 40, statReward: { type: 'Discipline', value: 1 }, category: 'Mental' },
];

export const DEFAULT_REWARDS: Reward[] = [
  { id: 'r1', title: 'Cheat Meal Voucher', requirement: 'Reach Level 5', levelNeeded: 5, icon: '🍕' },
  { id: 'r2', title: 'New Tech Purchase', requirement: 'Reach Level 15', levelNeeded: 15, icon: '💻' },
];

export const DEFAULT_TITLES: Title[] = [
  { id: 't1', name: 'The Newcomer', description: 'Just started the journey.', requirementType: 'LEVEL', requirementValue: 1, icon: '🐣' },
  { id: 't2', name: 'Shadow Soldier', description: 'Reach Level 10.', requirementType: 'LEVEL', requirementValue: 10, icon: '👤' },
  { id: 't3', name: 'One Who Overcomes', description: 'Maintain a 7-day streak.', requirementType: 'STREAK', requirementValue: 7, icon: '🔥' },
  { id: 't4', name: 'Iron Body', description: 'Reach Strength Level 20.', requirementType: 'STAT', statTarget: 'Strength', requirementValue: 20, icon: '🛡️' },
  { id: 't5', name: 'Architect', description: 'Complete 50 total quests.', requirementType: 'TOTAL_QUESTS', requirementValue: 50, icon: '🏗️' },
];

export const DEFAULT_SKILLS: Skill[] = [
  { id: 's1', title: 'Sprint', description: 'Double XP for physical quests.', levelNeeded: 3, icon: '⚡' },
  { id: 's2', title: 'Iron Mind', description: 'Resistant to discipline penalties.', levelNeeded: 7, icon: '🛡️' },
  { id: 's3', title: 'Extraction', description: 'Automate quest tracking.', levelNeeded: 15, icon: '🌑' },
];

export const INITIAL_PLAYER_STATS: PlayerStats = {
  name: "Jin-Woo",
  rank: "E",
  level: 1,
  xp: 0,
  xpToNext: 100,
  strength: 1,
  knowledge: 1,
  discipline: 1,
  consistency: 1,
  streak: 0,
  proteinIntake: 0,
  lastCompletedDate: null,
  lastSystemCheck: null,
  activeTitleId: 't1',
  totalQuestsCompleted: 0
};
