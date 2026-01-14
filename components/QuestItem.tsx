
import React from 'react';
import { Quest } from '../types';

interface QuestItemProps {
  quest: Quest;
  isCompleted: boolean;
  onToggle: (id: string) => void;
}

const QuestItem: React.FC<QuestItemProps> = ({ quest, isCompleted, onToggle }) => {
  return (
    <div 
      className={`group relative overflow-hidden transition-all duration-300 border ${
        isCompleted 
          ? 'bg-cyan-900/20 border-cyan-500/50' 
          : 'bg-slate-900/40 border-slate-700/50 hover:border-cyan-500/30 shadow-inner'
      } p-4 mb-3 cursor-pointer`}
      onClick={() => onToggle(quest.id)}
    >
      <div className="flex justify-between items-start">
        <div className="flex-1">
          <div className="flex flex-wrap items-center gap-2 mb-2">
             <span className={`px-2 py-0.5 text-[9px] uppercase font-system border ${
               isCompleted ? 'border-cyan-400 text-cyan-400 bg-cyan-950' : 'border-slate-500 text-slate-400'
             }`}>
               {quest.category}
             </span>
             {quest.scheduledTime && (
               <span className="text-[9px] font-system text-cyan-500/60 bg-slate-950 px-2 py-0.5 border border-cyan-500/20">
                 SYNC: {quest.scheduledTime}
               </span>
             )}
             <h3 className={`font-system tracking-tight text-sm uppercase ${isCompleted ? 'text-cyan-300 italic line-through opacity-60' : 'text-slate-100'}`}>
               {quest.title}
             </h3>
          </div>
          <p className="text-[11px] text-slate-500 leading-relaxed max-w-md">
            {quest.description}
          </p>
          <div className="mt-3 flex gap-4 text-[9px] font-system uppercase">
            <span className="text-cyan-400">+{quest.xpReward} XP</span>
            <span className="text-slate-400">+{quest.statReward.value} {quest.statReward.type}</span>
          </div>
        </div>
        
        <div className={`w-6 h-6 border flex items-center justify-center transition-all mt-1 ${
          isCompleted 
            ? 'bg-cyan-500 border-cyan-500 scale-110' 
            : 'border-slate-600 group-hover:border-cyan-500 group-hover:bg-cyan-500/10'
        }`}>
          {isCompleted && (
            <svg className="w-4 h-4 text-slate-950" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M5 13l4 4L19 7" />
            </svg>
          )}
        </div>
      </div>
      
      {/* Dynamic Background Effect */}
      <div className={`absolute inset-0 pointer-events-none transition-opacity duration-1000 ${isCompleted ? 'opacity-5' : 'opacity-0'}`}>
         <div className="absolute top-0 left-0 w-full h-px bg-cyan-500 animate-pulse"></div>
         <div className="absolute bottom-0 left-0 w-full h-px bg-cyan-500 animate-pulse"></div>
      </div>

      <div className="absolute inset-0 pointer-events-none bg-gradient-to-r from-transparent via-cyan-500/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity translate-x-[-100%] animate-[scan_3s_infinite]" />
    </div>
  );
};

export default QuestItem;
