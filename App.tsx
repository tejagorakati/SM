
import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { PlayerStats, GameState, Quest, Reward, Skill, StatType, Title } from './types';
import { DEFAULT_QUESTS, DEFAULT_REWARDS, DEFAULT_SKILLS, INITIAL_PLAYER_STATS, WORKOUT_SCHEDULE, DEFAULT_TITLES } from './constants';
import StatCard from './components/StatCard';
import QuestItem from './components/QuestItem';
import SystemModal from './components/SystemModal';

const PROTEIN_GOAL = 100;

type SoundType = 'ALERT' | 'LEVEL_UP' | 'SUCCESS' | 'CLICK' | 'NOTIFICATION' | 'ERROR' | 'PENALTY';

const App: React.FC = () => {
  const [gameState, setGameState] = useState<GameState>(() => {
    const saved = localStorage.getItem('shadow_system_ultimate_v4');
    const today = new Date().toISOString().split('T')[0];
    
    if (saved) {
      const parsed: GameState = JSON.parse(saved);
      const lastCheck = parsed.stats.lastSystemCheck;

      // Migrate old saves if missing new fields
      if (parsed.stats.totalQuestsCompleted === undefined) parsed.stats.totalQuestsCompleted = 0;
      if (parsed.customTitles === undefined) parsed.customTitles = DEFAULT_TITLES;
      if (parsed.unlockedTitles === undefined) parsed.unlockedTitles = ['t1'];

      if (lastCheck && lastCheck !== today) {
        const lastDate = new Date(lastCheck);
        const diff = Math.floor((new Date(today).getTime() - lastDate.getTime()) / (1000 * 60 * 60 * 24));
        
        let newStats = { ...parsed.stats, proteinIntake: 0, lastSystemCheck: today };
        let penaltyReasons: string[] = [];

        if (parsed.completedQuestsToday.length < parsed.customQuests.length) {
          penaltyReasons.push("INCOMPLETE DIRECTIVES");
        }
        if (parsed.stats.proteinIntake < PROTEIN_GOAL) {
          penaltyReasons.push("NUTRITIONAL DEFICIENCY");
        }
        if (diff > 1) {
          penaltyReasons.push(`TEMPORAL GAP: ${diff} DAYS MISSING`);
        }

        if (penaltyReasons.length > 0) {
          newStats.streak = 0;
          newStats.strength = Math.max(1, newStats.strength - (penaltyReasons.length));
          newStats.discipline = Math.max(1, newStats.discipline - (penaltyReasons.length));
          newStats.xp = Math.max(0, newStats.xp - (50 * penaltyReasons.length));
          
          return { 
            ...parsed, 
            stats: newStats, 
            completedQuestsToday: [], 
            _penaltyTriggered: penaltyReasons 
          };
        }

        return { ...parsed, stats: newStats, completedQuestsToday: [] };
      }
      
      if (!lastCheck) parsed.stats.lastSystemCheck = today;
      return parsed;
    }

    return {
      stats: { ...INITIAL_PLAYER_STATS, lastSystemCheck: today },
      completedQuestsToday: [],
      customQuests: DEFAULT_QUESTS,
      customRewards: DEFAULT_REWARDS,
      customSkills: DEFAULT_SKILLS,
      customTitles: DEFAULT_TITLES,
      unlockedTitles: ['t1']
    };
  });

  const [currentTime, setCurrentTime] = useState(new Date());
  const [notifications, setNotifications] = useState<{msg: string, isError?: boolean}[]>([]);
  const [activeModal, setActiveModal] = useState<'profile' | 'quests' | 'rewards' | 'titles' | null>(null);
  const firedAlerts = useRef<Set<string>>(new Set());
  
  const [tempProfile, setTempProfile] = useState(gameState.stats);
  const [newQuest, setNewQuest] = useState<Partial<Quest>>({ 
    title: '', description: '', xpReward: 50, 
    statReward: { type: 'Strength', value: 1 }, 
    category: 'Physical', scheduledTime: '08:00', alertLeadTime: 10 
  });
  const [newReward, setNewReward] = useState<Partial<Reward>>({ 
    title: '', requirement: '', levelNeeded: 1, icon: '🎁' 
  });
  const [newTitle, setNewTitle] = useState<Partial<Title>>({
    name: '', description: '', requirementType: 'LEVEL', requirementValue: 1, icon: '🎖️'
  });

  const playSystemSound = useCallback((type: SoundType) => {
    try {
      const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const masterGain = audioCtx.createGain();
      masterGain.connect(audioCtx.destination);
      masterGain.gain.setValueAtTime(0.1, audioCtx.currentTime);

      const playTone = (freq: number, startTime: number, duration: number, volume: number = 0.1) => {
        const osc = audioCtx.createOscillator();
        const g = audioCtx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, startTime);
        g.gain.setValueAtTime(volume, startTime);
        g.gain.exponentialRampToValueAtTime(0.001, startTime + duration);
        osc.connect(g);
        g.connect(masterGain);
        osc.start(startTime);
        osc.stop(startTime + duration);
      };

      switch (type) {
        case 'NOTIFICATION': playTone(1200, audioCtx.currentTime, 0.2); break;
        case 'CLICK': playTone(800, audioCtx.currentTime, 0.05, 0.05); break;
        case 'ALERT':
          playTone(1000, audioCtx.currentTime, 0.1);
          playTone(1000, audioCtx.currentTime + 0.15, 0.3);
          break;
        case 'SUCCESS':
          playTone(600, audioCtx.currentTime, 0.1);
          playTone(900, audioCtx.currentTime + 0.1, 0.2);
          break;
        case 'LEVEL_UP':
          [440, 554, 659, 880].forEach((f, i) => {
            playTone(f, audioCtx.currentTime + (i * 0.1), 0.5, 0.1);
          });
          break;
        case 'ERROR':
        case 'PENALTY':
          playTone(150, audioCtx.currentTime, 0.2, 0.2);
          playTone(100, audioCtx.currentTime + 0.1, 0.4, 0.2);
          break;
      }
    } catch (e) { console.warn("Audio Context unavailable"); }
  }, []);

  useEffect(() => {
    if ('Notification' in window && Notification.permission === 'default') {
      Notification.requestPermission();
    }

    if ((gameState as any)._penaltyTriggered) {
      const reasons = (gameState as any)._penaltyTriggered as string[];
      reasons.forEach(reason => addNotification(`PROTOCOL VIOLATION: ${reason}`, 'PENALTY', true));
      addNotification("PENALTY QUEST COMMENCING: STATS ERODED.", 'PENALTY', true);
      const cleaned = { ...gameState };
      delete (cleaned as any)._penaltyTriggered;
      setGameState(cleaned);
    }
  }, []);

  // Title unlock check
  useEffect(() => {
    const toUnlock: string[] = [];
    gameState.customTitles.forEach(title => {
      if (gameState.unlockedTitles.includes(title.id)) return;
      
      let eligible = false;
      switch (title.requirementType) {
        case 'LEVEL': eligible = gameState.stats.level >= title.requirementValue; break;
        case 'STREAK': eligible = gameState.stats.streak >= title.requirementValue; break;
        case 'TOTAL_QUESTS': eligible = gameState.stats.totalQuestsCompleted >= title.requirementValue; break;
        case 'STAT':
          if (title.statTarget) {
            const statVal = gameState.stats[title.statTarget.toLowerCase() as keyof PlayerStats] as number;
            eligible = statVal >= title.requirementValue;
          }
          break;
      }

      if (eligible) toUnlock.push(title.id);
    });

    if (toUnlock.length > 0) {
      setGameState(prev => ({
        ...prev,
        unlockedTitles: [...prev.unlockedTitles, ...toUnlock]
      }));
      toUnlock.forEach(id => {
        const t = gameState.customTitles.find(title => title.id === id);
        addNotification(`NEW TITLE ACQUIRED: ${t?.name.toUpperCase()}`, 'SUCCESS');
      });
    }
  }, [gameState.stats]);

  useEffect(() => {
    const timer = setInterval(() => {
      const now = new Date();
      setCurrentTime(now);
      checkAlerts(now);
    }, 1000);
    return () => clearInterval(timer);
  }, [gameState.customQuests]);

  const checkAlerts = (now: Date) => {
    const hours = now.getHours();
    const minutes = now.getMinutes();
    const today = now.toISOString().split('T')[0];

    gameState.customQuests.forEach(quest => {
      if (!quest.scheduledTime) return;
      const [qH, qM] = quest.scheduledTime.split(':').map(Number);
      const questTotalMins = qH * 60 + qM;
      const nowTotalMins = hours * 60 + minutes;
      const leadTime = quest.alertLeadTime || 0;
      const alertId = `${quest.id}-${today}-${leadTime}`;

      if (nowTotalMins === (questTotalMins - leadTime) && !firedAlerts.current.has(alertId)) {
        triggerSystemAlert(quest, leadTime);
        firedAlerts.current.add(alertId);
      }
    });
  };

  const triggerSystemAlert = (quest: Quest, lead: number) => {
    const msg = lead === 0 
      ? `SYSTEM DIRECTIVE: ${quest.title} STARTING NOW.` 
      : `NOTIFICATION: ${quest.title} COMMENCING IN ${lead} MINUTES.`;
    addNotification(msg, 'ALERT');

    if ('Notification' in window && Notification.permission === 'granted') {
      new Notification("Shadow Monarch System", {
        body: msg,
        icon: `https://api.dicebear.com/7.x/bottts-neutral/svg?seed=${gameState.stats.name}`
      });
    }
  };

  useEffect(() => {
    localStorage.setItem('shadow_system_ultimate_v4', JSON.stringify(gameState));
  }, [gameState]);

  const addNotification = (msg: string, type: SoundType = 'NOTIFICATION', isError: boolean = false) => {
    setNotifications(prev => [...prev, { msg, isError }]);
    playSystemSound(type);
    setTimeout(() => setNotifications(prev => prev.slice(1)), 6000);
  };

  const activeTitle = useMemo(() => {
    return gameState.customTitles.find(t => t.id === gameState.stats.activeTitleId) || gameState.customTitles[0];
  }, [gameState.stats.activeTitleId, gameState.customTitles]);

  const getWorkoutForToday = useMemo(() => {
    const day = currentTime.getDay(); 
    return WORKOUT_SCHEDULE[day] || WORKOUT_SCHEDULE[0];
  }, [currentTime]);

  const displayQuests = useMemo(() => {
    return gameState.customQuests.map(q => {
      if (q.isDynamic) {
        return { ...q, title: getWorkoutForToday.title, description: getWorkoutForToday.desc };
      }
      return q;
    });
  }, [gameState.customQuests, getWorkoutForToday]);

  const handleQuestToggle = useCallback((questId: string) => {
    const isCompleting = !gameState.completedQuestsToday.includes(questId);
    const quest = gameState.customQuests.find(q => q.id === questId);
    if (!quest) return;

    setGameState(prev => {
      let newXp = prev.stats.xp + (isCompleting ? quest.xpReward : -quest.xpReward);
      let newLevel = prev.stats.level;
      let newXpToNext = prev.stats.xpToNext;
      let newTotalQuests = prev.stats.totalQuestsCompleted + (isCompleting ? 1 : -1);

      if (newXp >= newXpToNext) {
        newLevel += 1; newXp -= newXpToNext; newXpToNext = newLevel * 100;
        addNotification(`RANK UP! YOU HAVE REACHED LEVEL ${newLevel}.`, 'LEVEL_UP');
      } else if (isCompleting) {
        playSystemSound('SUCCESS');
      } else {
        playSystemSound('CLICK');
      }

      const today = new Date().toISOString().split('T')[0];
      return {
        ...prev,
        completedQuestsToday: isCompleting ? [...prev.completedQuestsToday, questId] : prev.completedQuestsToday.filter(id => id !== questId),
        stats: {
          ...prev.stats,
          xp: Math.max(0, newXp),
          level: newLevel,
          xpToNext: newXpToNext,
          lastCompletedDate: today,
          totalQuestsCompleted: Math.max(0, newTotalQuests),
          [quest.statReward.type.toLowerCase()]: (prev.stats[quest.statReward.type.toLowerCase() as keyof PlayerStats] as number) + (isCompleting ? quest.statReward.value : -quest.statReward.value)
        }
      };
    });
  }, [gameState, playSystemSound]);

  const addProtein = (amt: number) => {
    playSystemSound('CLICK');
    setGameState(prev => {
      const newVal = Math.min(300, prev.stats.proteinIntake + amt);
      if (newVal >= PROTEIN_GOAL && prev.stats.proteinIntake < PROTEIN_GOAL) {
        addNotification("PROTEIN TARGET ACHIEVED. RECOVERY OPTIMIZED.", 'SUCCESS');
      }
      return { ...prev, stats: { ...prev.stats, proteinIntake: newVal } };
    });
  };

  const addNewQuest = () => {
    if (!newQuest.title) return;
    const q: Quest = { ...newQuest as Quest, id: 'q-' + Date.now() };
    setGameState(prev => ({ ...prev, customQuests: [...prev.customQuests, q] }));
    addNotification(`NEW OBJECTIVE INJECTED: ${q.title.toUpperCase()}`, 'SUCCESS');
    setNewQuest({ title: '', description: '', xpReward: 50, statReward: { type: 'Strength', value: 1 }, category: 'Physical', scheduledTime: '08:00', alertLeadTime: 10 });
  };

  const addNewReward = () => {
    if (!newReward.title) return;
    const r: Reward = { ...newReward as Reward, id: 'r-' + Date.now() };
    setGameState(prev => ({ ...prev, customRewards: [...prev.customRewards, r] }));
    addNotification(`REWARD REGISTERED: ${r.title.toUpperCase()}`, 'SUCCESS');
    setNewReward({ title: '', requirement: '', levelNeeded: 1, icon: '🎁' });
  };

  const addNewTitle = () => {
    if (!newTitle.name) return;
    const t: Title = { ...newTitle as Title, id: 't-' + Date.now() };
    setGameState(prev => ({ ...prev, customTitles: [...prev.customTitles, t] }));
    addNotification(`LEGENDARY TITLE CREATED: ${t.name.toUpperCase()}`, 'SUCCESS');
    setNewTitle({ name: '', description: '', requirementType: 'LEVEL', requirementValue: 1, icon: '🎖️' });
  };

  const equipTitle = (id: string) => {
    if (!gameState.unlockedTitles.includes(id)) return;
    setGameState(prev => ({ ...prev, stats: { ...prev.stats, activeTitleId: id } }));
    addNotification("TITLE EQUIPPED.", 'CLICK');
  };

  const removeReward = (id: string) => {
    setGameState(prev => ({ ...prev, customRewards: prev.customRewards.filter(r => r.id !== id) }));
    addNotification("REWARD DATA PURGED.", 'CLICK');
  };

  const levelProgress = Math.min(100, (gameState.stats.xp / gameState.stats.xpToNext) * 100);

  return (
    <div className="min-h-screen p-4 md:p-8 flex flex-col items-center max-w-7xl mx-auto pb-24">
      {/* Notifications */}
      <div className="fixed top-8 right-8 z-[200] space-y-3 pointer-events-none w-full max-w-xs md:max-w-md">
        {notifications.map((note, i) => (
          <div key={i} className={`px-6 py-4 font-system text-[10px] uppercase font-bold border-l-4 shadow-[0_0_40px_rgba(0,0,0,0.4)] animate-slide-in backdrop-blur-md transition-all ${
            note.isError ? 'bg-red-950/90 text-red-500 border-red-500 shadow-red-500/20' : 'bg-slate-950/90 text-cyan-400 border-cyan-500 shadow-cyan-500/20'
          }`}>
             <span className="mr-2 text-white">{note.isError ? 'PENALTY ERROR:' : 'SYSTEM MSG:'}</span> {note.msg}
          </div>
        ))}
      </div>

      <header className="w-full mb-12 flex flex-col md:flex-row justify-between items-end gap-6 bg-slate-900/40 p-6 border-b border-cyan-500/30">
        <div className="flex flex-col">
          <div className="flex items-center gap-4 mb-2">
            <div className="bg-cyan-500 text-slate-950 font-black p-2 skew-x-[-12deg] text-xl font-system">SY</div>
            <h1 className="text-4xl md:text-5xl font-system font-black tracking-tighter italic uppercase glow-cyan">
              Shadow <span className="text-cyan-400">Monarch</span>
            </h1>
          </div>
          <div className="flex items-center gap-3 ml-2">
             <span className="text-3xl font-system font-bold text-cyan-500">
               {currentTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
             </span>
             <span className="text-[9px] font-system text-slate-500 uppercase tracking-widest border-l border-slate-700 pl-3">
               {currentTime.toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric' })}
             </span>
          </div>
        </div>
        <div className="flex gap-4 items-center">
           <button onClick={() => { playSystemSound('CLICK'); setTempProfile(gameState.stats); setActiveModal('profile'); }} className="text-[10px] font-system text-cyan-400 border border-cyan-500/20 px-4 py-2 hover:bg-cyan-500 hover:text-slate-950 transition-all uppercase">Identity</button>
           <div className="text-right">
              <div className="text-[9px] font-system text-slate-500 uppercase">Streak</div>
              <div className={`text-3xl font-system font-bold transition-colors ${gameState.stats.streak === 0 ? 'text-red-500' : 'text-cyan-400'}`}>{gameState.stats.streak}D</div>
           </div>
        </div>
      </header>

      <main className="w-full grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-4 space-y-8">
          <section className="bg-slate-950 p-6 border-system relative overflow-hidden">
             <div className="flex items-center gap-5 mb-8">
                <div className="w-20 h-20 bg-slate-900 border-2 border-cyan-500/50 relative p-1">
                   <img src={`https://api.dicebear.com/7.x/bottts-neutral/svg?seed=${gameState.stats.name}`} className="w-full h-full opacity-90" />
                </div>
                <div className="flex-1 min-w-0">
                   <h2 className="text-2xl font-system font-bold text-white uppercase tracking-tight leading-none truncate">{gameState.stats.name}</h2>
                   <div className="mt-2 flex flex-wrap gap-2">
                      <span className="text-[9px] font-system text-cyan-400 px-2 py-0.5 border border-cyan-500/50 uppercase">RANK {gameState.stats.rank}</span>
                      <span className="text-[9px] font-system text-slate-500 px-2 py-0.5 border border-slate-800 uppercase">LVL {gameState.stats.level}</span>
                   </div>
                   {activeTitle && (
                     <div className="mt-3 flex items-center gap-2 text-[10px] text-cyan-500/80 font-system uppercase tracking-wider">
                        <span className="p-1 bg-slate-900 border border-cyan-500/20">{activeTitle.icon}</span>
                        {activeTitle.name}
                     </div>
                   )}
                </div>
             </div>

             <div className="mb-10">
                <div className="flex justify-between text-[9px] font-system text-slate-400 mb-2 uppercase tracking-widest">
                   <span>XP: {gameState.stats.xp} / {gameState.stats.xpToNext}</span>
                   <span>{Math.round(levelProgress)}%</span>
                </div>
                <div className="w-full bg-slate-900 h-1.5 rounded-full overflow-hidden p-[1px] border border-slate-800">
                   <div className="bg-gradient-to-r from-cyan-600 via-cyan-400 to-white h-full transition-all duration-1000" style={{ width: `${levelProgress}%` }} />
                </div>
             </div>

             <div className="grid grid-cols-2 gap-4">
                <StatCard label="Strength" value={gameState.stats.strength} icon="💪" />
                <StatCard label="Knowledge" value={gameState.stats.knowledge} icon="🧠" />
                <StatCard label="Discipline" value={gameState.stats.discipline} icon="⚖️" />
                <StatCard label="Consistency" value={gameState.stats.consistency} icon="🔄" />
             </div>
          </section>

          <section className="bg-slate-900/40 p-6 border border-slate-800 rounded-sm">
             <div className="flex justify-between items-center mb-6">
                <h3 className="text-[10px] font-system text-white uppercase tracking-widest flex items-center gap-2">
                  <span className="text-cyan-500 animate-pulse">●</span> Biometric Protein
                </h3>
                <span className={`text-[10px] font-system ${gameState.stats.proteinIntake < PROTEIN_GOAL ? 'text-red-400' : 'text-cyan-400'}`}>{gameState.stats.proteinIntake} / {PROTEIN_GOAL}G</span>
             </div>
             <div className="w-full bg-slate-950 h-2 rounded-full overflow-hidden mb-8 border border-slate-800">
                <div className={`h-full transition-all duration-700 ${gameState.stats.proteinIntake < PROTEIN_GOAL ? 'bg-red-500 shadow-[0_0_10px_rgba(239,68,68,0.5)]' : 'bg-cyan-500'}`} style={{ width: `${Math.min(100, (gameState.stats.proteinIntake/PROTEIN_GOAL)*100)}%` }} />
             </div>
             <div className="grid grid-cols-3 gap-3">
                {[10, 25, 50].map(v => (
                  <button key={v} onClick={() => addProtein(v)} className="bg-slate-800/50 border border-slate-700 py-2 text-[9px] font-system text-white hover:border-cyan-500 transition-all uppercase">
                    +{v}G
                  </button>
                ))}
             </div>
          </section>

          {/* Titles & Trophies Section */}
          <section className="bg-slate-950 p-6 border border-slate-800">
             <div className="flex justify-between items-center mb-6">
                <h3 className="text-[10px] font-system text-white uppercase tracking-widest">Hall of Titles</h3>
                <button onClick={() => setActiveModal('titles')} className="text-[8px] text-cyan-500 hover:underline uppercase">Manage</button>
             </div>
             <div className="grid grid-cols-4 gap-2">
                {gameState.customTitles.map(t => {
                  const isUnlocked = gameState.unlockedTitles.includes(t.id);
                  const isActive = gameState.stats.activeTitleId === t.id;
                  return (
                    <div 
                      key={t.id} 
                      title={t.name + ': ' + t.description}
                      onClick={() => isUnlocked && equipTitle(t.id)}
                      className={`aspect-square flex items-center justify-center text-xl cursor-pointer transition-all border ${
                        isActive ? 'border-cyan-500 bg-cyan-500/10' : 
                        isUnlocked ? 'border-slate-800 bg-slate-900 hover:border-cyan-500/50' : 
                        'border-slate-900 opacity-20 cursor-not-allowed'
                      }`}
                    >
                      {t.icon}
                    </div>
                  );
                })}
             </div>
          </section>
        </div>

        <div className="lg:col-span-8 space-y-8">
           <section className="bg-slate-950 p-8 border border-slate-800 min-h-[600px] relative overflow-hidden">
              <div className="flex justify-between items-end mb-10 pb-6 border-b border-slate-800/50">
                 <div>
                    <h2 className="text-3xl font-system font-bold text-white uppercase italic tracking-tighter flex items-center gap-3">
                      Objective <span className="text-cyan-500">Timeline</span>
                      <div className="w-1 h-6 bg-cyan-500 skew-x-12"></div>
                    </h2>
                    <p className="text-[9px] text-slate-600 font-system uppercase mt-2 tracking-widest">Total Quests: {gameState.stats.totalQuestsCompleted}</p>
                 </div>
                 <button onClick={() => { playSystemSound('CLICK'); setActiveModal('quests'); }} className="text-[9px] font-system bg-cyan-500/10 border border-cyan-500/30 px-5 py-2 text-cyan-400 hover:bg-cyan-500 hover:text-slate-950 transition-all uppercase">Add Objective</button>
              </div>

              <div className="space-y-4">
                 {displayQuests.map(q => (
                    <QuestItem 
                       key={q.id} 
                       quest={q} 
                       isCompleted={gameState.completedQuestsToday.includes(q.id)} 
                       onToggle={handleQuestToggle} 
                    />
                 ))}
                 {displayQuests.length === 0 && (
                   <div className="text-center py-20 border-2 border-dashed border-slate-900">
                     <p className="text-[10px] font-system text-slate-600 uppercase">No active directives. System idling.</p>
                   </div>
                 )}
              </div>
           </section>

           <section className="bg-slate-900/10 p-8 border border-slate-800">
              <div className="flex justify-between items-center mb-8">
                 <h3 className="text-[11px] font-system text-white uppercase tracking-[0.2em] italic">Progression <span className="text-cyan-500">Rewards</span></h3>
                 <button onClick={() => { playSystemSound('CLICK'); setActiveModal('rewards'); }} className="text-[9px] font-system text-cyan-400 bg-slate-950 px-4 py-2 border border-slate-800 hover:border-cyan-500 transition-all uppercase">Customize</button>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                 {gameState.customRewards.map(r => {
                    const achieved = gameState.stats.level >= r.levelNeeded;
                    return (
                      <div key={r.id} className={`p-5 border transition-all ${achieved ? 'border-cyan-500/50 bg-cyan-950/30 shadow-[0_0_20px_rgba(6,182,212,0.1)]' : 'border-slate-800 opacity-30 grayscale'}`}>
                         <div className="flex items-center gap-4">
                            <span className="text-3xl p-3 bg-slate-900 border border-slate-800">{r.icon}</span>
                            <div>
                               <div className="text-[11px] font-system text-white uppercase tracking-tight">{r.title}</div>
                               <div className="text-[9px] text-slate-500 mt-1">{r.requirement}</div>
                               <div className="text-[8px] font-system text-cyan-500 mt-2 uppercase">Unlock LVL: {r.levelNeeded}</div>
                            </div>
                         </div>
                      </div>
                    );
                 })}
              </div>
           </section>
        </div>
      </main>

      {/* Modals */}
      <SystemModal title="Synchronize Identity" isOpen={activeModal === 'profile'} onClose={() => { playSystemSound('CLICK'); setActiveModal(null); }}>
         <div className="space-y-6 p-2">
            <div>
               <label className="text-[9px] font-system text-slate-500 uppercase mb-2 block">Player Identity</label>
               <input value={tempProfile.name} onChange={e => setTempProfile({...tempProfile, name: e.target.value})} className="w-full bg-slate-950 border border-slate-800 p-3 text-cyan-400 font-system text-sm outline-none focus:border-cyan-500 transition-all" />
            </div>
            <div>
               <label className="text-[9px] font-system text-slate-500 uppercase mb-2 block">Rank Classification</label>
               <select value={tempProfile.rank} onChange={e => setTempProfile({...tempProfile, rank: e.target.value})} className="w-full bg-slate-950 border border-slate-800 p-3 text-cyan-400 font-system text-sm outline-none appearance-none focus:border-cyan-500">
                  {['E', 'D', 'C', 'B', 'A', 'S', 'National'].map(r => <option key={r} value={r}>{r}-Rank Awakened</option>)}
               </select>
            </div>
            <button onClick={() => { setGameState(prev => ({...prev, stats: {...prev.stats, name: tempProfile.name, rank: tempProfile.rank}})); setActiveModal(null); addNotification("IDENTITY SYNCHRONIZED.", 'SUCCESS'); }} className="w-full bg-cyan-600 text-white py-4 font-system font-bold text-[10px] uppercase tracking-widest hover:bg-cyan-500">Commit Changes</button>
         </div>
      </SystemModal>

      <SystemModal title="Objective Management" isOpen={activeModal === 'quests'} onClose={() => { playSystemSound('CLICK'); setActiveModal(null); }}>
        <div className="space-y-8 p-2">
           <div className="bg-slate-950 p-5 border border-cyan-500/20 shadow-inner">
              <h4 className="text-[10px] font-system text-cyan-500 mb-5 uppercase tracking-widest">Inject Directive</h4>
              <div className="space-y-4">
                 <input placeholder="Objective Name" value={newQuest.title} onChange={e => setNewQuest({...newQuest, title: e.target.value})} className="w-full bg-slate-900 border border-slate-800 p-3 text-white text-[11px] font-system" />
                 <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                       <label className="text-[8px] font-system text-slate-500 uppercase">Sync Time (24H)</label>
                       <input type="time" value={newQuest.scheduledTime} onChange={e => setNewQuest({...newQuest, scheduledTime: e.target.value})} className="w-full bg-slate-900 border border-slate-800 p-2 text-cyan-400 text-xs font-system" />
                    </div>
                    <div className="space-y-2">
                       <label className="text-[8px] font-system text-slate-500 uppercase">Lead Time (Min)</label>
                       <input type="number" value={newQuest.alertLeadTime} onChange={e => setNewQuest({...newQuest, alertLeadTime: parseInt(e.target.value)})} className="w-full bg-slate-900 border border-slate-800 p-2 text-cyan-400 text-xs font-system" />
                    </div>
                 </div>
                 <textarea placeholder="Instructions..." value={newQuest.description} onChange={e => setNewQuest({...newQuest, description: e.target.value})} className="w-full bg-slate-900 border border-slate-800 p-3 text-white text-[10px] font-system h-20" />
                 <div className="grid grid-cols-3 gap-4">
                    <input type="number" placeholder="XP" value={newQuest.xpReward} onChange={e => setNewQuest({...newQuest, xpReward: parseInt(e.target.value)})} className="bg-slate-900 border border-slate-800 p-2 text-cyan-400 text-xs font-system" />
                    <select value={newQuest.statReward?.type} onChange={e => setNewQuest({...newQuest, statReward: { type: e.target.value as StatType, value: 1 }})} className="bg-slate-900 border border-slate-800 p-2 text-cyan-400 text-[9px] font-system">
                       {['Strength', 'Knowledge', 'Discipline', 'Consistency'].map(s => <option key={s} value={s}>{s}</option>)}
                    </select>
                    <select value={newQuest.category} onChange={e => setNewQuest({...newQuest, category: e.target.value})} className="bg-slate-900 border border-slate-800 p-2 text-cyan-400 text-[9px] font-system">
                       {['Physical', 'Mental', 'Lifestyle', 'Work'].map(c => <option key={c} value={c}>{c}</option>)}
                    </select>
                 </div>
                 <button onClick={addNewQuest} className="w-full bg-cyan-600 py-3 font-system text-[10px] uppercase text-white hover:bg-cyan-500 transition-all">Synchronize</button>
              </div>
           </div>
           <div className="space-y-2 max-h-40 overflow-y-auto pr-2 custom-scrollbar">
              {gameState.customQuests.map(q => !q.isDynamic && (
                 <div key={q.id} className="flex justify-between items-center p-3 bg-slate-900 border border-slate-800 group">
                    <span className="text-[10px] font-system text-white uppercase truncate">{q.title}</span>
                    <button onClick={() => { playSystemSound('CLICK'); setGameState(prev => ({...prev, customQuests: prev.customQuests.filter(i => i.id !== q.id)})); }} className="text-red-500 opacity-0 group-hover:opacity-100 text-[8px] font-system">PURGE</button>
                 </div>
              ))}
           </div>
        </div>
      </SystemModal>

      <SystemModal title="Progression Management" isOpen={activeModal === 'rewards'} onClose={() => { playSystemSound('CLICK'); setActiveModal(null); }}>
         <div className="space-y-8 p-2">
            <div className="bg-slate-950 p-5 border border-cyan-500/20">
               <div className="space-y-4">
                  <div className="grid grid-cols-3 gap-4">
                     <input value={newReward.title} onChange={e => setNewReward({...newReward, title: e.target.value})} placeholder="Name" className="col-span-2 bg-slate-900 border border-slate-800 p-3 text-white text-[10px] font-system" />
                     <input value={newReward.icon} onChange={e => setNewReward({...newReward, icon: e.target.value})} placeholder="Emoji" className="bg-slate-900 border border-slate-800 p-3 text-center text-xl" />
                  </div>
                  <input value={newReward.requirement} onChange={e => setNewReward({...newReward, requirement: e.target.value})} placeholder="Requirement Text" className="w-full bg-slate-900 border border-slate-800 p-3 text-white text-[10px] font-system" />
                  <input type="number" value={newReward.levelNeeded} onChange={e => setNewReward({...newReward, levelNeeded: parseInt(e.target.value)})} placeholder="Unlock Level" className="w-full bg-slate-900 border border-slate-800 p-3 text-cyan-400 text-xs font-system" />
                  <button onClick={addNewReward} className="w-full bg-cyan-600 py-3 font-system uppercase text-[10px] text-white">Register Reward</button>
               </div>
            </div>
            <div className="space-y-2 max-h-40 overflow-y-auto pr-2 custom-scrollbar">
               {gameState.customRewards.map(r => (
                  <div key={r.id} className="flex justify-between items-center p-3 bg-slate-900 border border-slate-800 group">
                     <span className="text-[9px] font-system text-white uppercase">{r.title} (LVL {r.levelNeeded})</span>
                     <button onClick={() => removeReward(r.id)} className="text-red-500 opacity-0 group-hover:opacity-100 text-[8px]">DELETE</button>
                  </div>
               ))}
            </div>
         </div>
      </SystemModal>

      <SystemModal title="Legendary Titles" isOpen={activeModal === 'titles'} onClose={() => { playSystemSound('CLICK'); setActiveModal(null); }}>
         <div className="space-y-8 p-2">
            <div className="bg-slate-950 p-5 border border-cyan-500/20">
               <h4 className="text-[10px] font-system text-cyan-500 mb-4 uppercase tracking-widest">Forge Achievement</h4>
               <div className="space-y-4">
                  <div className="grid grid-cols-3 gap-4">
                     <input value={newTitle.name} onChange={e => setNewTitle({...newTitle, name: e.target.value})} placeholder="Title Name" className="col-span-2 bg-slate-900 border border-slate-800 p-3 text-white text-[10px] font-system" />
                     <input value={newTitle.icon} onChange={e => setNewTitle({...newTitle, icon: e.target.value})} placeholder="Icon" className="bg-slate-900 border border-slate-800 p-3 text-center text-xl" />
                  </div>
                  <textarea value={newTitle.description} onChange={e => setNewTitle({...newTitle, description: e.target.value})} placeholder="Description..." className="w-full bg-slate-900 border border-slate-800 p-3 text-white text-[10px] font-system h-16" />
                  <div className="grid grid-cols-2 gap-4">
                     <select value={newTitle.requirementType} onChange={e => setNewTitle({...newTitle, requirementType: e.target.value as any})} className="bg-slate-900 border border-slate-800 p-3 text-cyan-400 text-[9px] font-system">
                        <option value="LEVEL">Reach Level</option>
                        <option value="STREAK">Streak Days</option>
                        <option value="STAT">Stat Threshold</option>
                        <option value="TOTAL_QUESTS">Total Quests</option>
                     </select>
                     <input type="number" value={newTitle.requirementValue} onChange={e => setNewTitle({...newTitle, requirementValue: parseInt(e.target.value)})} placeholder="Value" className="bg-slate-900 border border-slate-800 p-3 text-white text-xs font-system" />
                  </div>
                  {newTitle.requirementType === 'STAT' && (
                    <select value={newTitle.statTarget} onChange={e => setNewTitle({...newTitle, statTarget: e.target.value as StatType})} className="w-full bg-slate-900 border border-slate-800 p-3 text-cyan-400 text-[9px] font-system">
                       <option value="Strength">Strength</option>
                       <option value="Knowledge">Knowledge</option>
                       <option value="Discipline">Discipline</option>
                       <option value="Consistency">Consistency</option>
                    </select>
                  )}
                  <button onClick={addNewTitle} className="w-full bg-cyan-600 py-3 font-system uppercase text-[10px] text-white">Engrave Achievement</button>
               </div>
            </div>
            <div className="space-y-2 max-h-40 overflow-y-auto pr-2 custom-scrollbar">
               {gameState.customTitles.map(t => (
                  <div key={t.id} className={`flex justify-between items-center p-3 bg-slate-900 border group ${gameState.unlockedTitles.includes(t.id) ? 'border-cyan-500/30' : 'border-slate-800 opacity-50'}`}>
                     <div className="flex items-center gap-3">
                        <span>{t.icon}</span>
                        <span className="text-[9px] font-system text-white uppercase">{t.name}</span>
                     </div>
                     {!['t1', 't2', 't3', 't4', 't5'].includes(t.id) && (
                        <button onClick={() => setGameState(prev => ({...prev, customTitles: prev.customTitles.filter(i => i.id !== t.id)}))} className="text-red-500 opacity-0 group-hover:opacity-100 text-[8px]">FORGET</button>
                     )}
                  </div>
               ))}
            </div>
         </div>
      </SystemModal>

      <footer className="fixed bottom-0 left-0 right-0 bg-slate-950/90 border-t border-slate-800/50 p-4 z-50 backdrop-blur-md">
         <div className="max-w-7xl mx-auto flex justify-between text-[7px] font-system text-slate-600 uppercase tracking-[0.4em]">
            <div>Temporal System: v7.0.0-PROGRESSION // Legendary Titles Enabled</div>
            <div className="flex gap-10">
               <span>Objectives: {gameState.stats.totalQuestsCompleted}</span>
               <span>Integrity: 100%</span>
            </div>
         </div>
      </footer>
    </div>
  );
};

export default App;
