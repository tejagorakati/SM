
import React from 'react';
import { StatType } from '../types';

interface StatCardProps {
  label: StatType;
  value: number;
  icon: string;
}

const StatCard: React.FC<StatCardProps> = ({ label, value, icon }) => {
  return (
    <div className="bg-slate-900/50 border border-cyan-500/20 p-4 rounded-sm border-system">
      <div className="flex justify-between items-center mb-2">
        <span className="text-slate-400 text-xs font-system uppercase tracking-tighter">{label}</span>
        <span className="text-cyan-400 text-xl">{icon}</span>
      </div>
      <div className="flex items-baseline gap-2">
        <span className="text-2xl font-bold font-system text-white glow-cyan">{value}</span>
        <span className="text-slate-500 text-xs font-system">LVL</span>
      </div>
      <div className="mt-2 w-full bg-slate-800 h-1 rounded-full overflow-hidden">
        <div 
          className="bg-cyan-500 h-full transition-all duration-500" 
          style={{ width: `${Math.min(100, (value / 50) * 100)}%` }}
        />
      </div>
    </div>
  );
};

export default StatCard;
