
import React from 'react';
import { User } from '../types';

interface HeaderProps {
  user: User;
  onLogout: () => void;
  onGoHome: () => void;
}

const Header: React.FC<HeaderProps> = ({ user, onLogout, onGoHome }) => {
  return (
    <header className="bg-white border-b border-slate-200 sticky top-0 z-30 shadow-sm">
      <div className="container mx-auto px-4 py-4 max-w-6xl flex justify-between items-center">
        <div 
          className="flex flex-col cursor-pointer group"
          onClick={onGoHome}
        >
          <span className="text-2xl font-black tracking-tighter text-slate-800 leading-none group-hover:text-slate-900 transition-colors">
            UNIFARCO
          </span>
          <div className="flex items-center gap-2 mt-1">
            <div className="h-[2px] w-full bg-[#00A4A6]"></div>
            <span className="text-[9px] font-medium text-[#00A4A6] uppercase tracking-[0.2em] whitespace-nowrap">
              we care for care
            </span>
            <div className="h-[2px] w-full bg-[#00A4A6]"></div>
          </div>
        </div>

        <div className="flex items-center space-x-4">
          <div className="hidden md:block text-right">
            <p className="text-sm font-bold text-slate-900 leading-none">{user.displayName}</p>
            <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">{user.role === 'RESPONSABLE' ? 'Logística Central' : 'Agente Transporte'}</p>
          </div>
          <div className="h-9 w-9 rounded-xl bg-slate-900 flex items-center justify-center text-white text-xs font-bold shadow-lg">
            {user.displayName.charAt(0)}
          </div>
          <button 
            onClick={onLogout}
            className="text-slate-300 hover:text-red-500 transition-colors p-2"
            title="Cerrar sesión"
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
            </svg>
          </button>
        </div>
      </div>
    </header>
  );
};

export default Header;
