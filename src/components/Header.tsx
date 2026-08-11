import React, { useState } from 'react';
import { MaterialSymbol } from './MaterialSymbol';
import { TabType } from '../types';

interface HeaderProps {
  currentTab: TabType;
  onSelectTab: (tab: TabType) => void;
  streakCount: number;
}

export const Header: React.FC<HeaderProps> = ({ currentTab, onSelectTab, streakCount }) => {
  const [showNotifications, setShowNotifications] = useState(false);
  const [notificationsRead, setNotificationsRead] = useState(false);

  return (
    <header className="flex justify-between items-center w-full px-margin-mobile md:px-margin-desktop py-sm bg-background z-50 sticky top-0 shadow-[6px_6px_12px_#d1d9e6,-6px_-6px_12px_#ffffff]">
      <div 
        className="flex items-center gap-md cursor-pointer hover:opacity-90 transition-opacity"
        onClick={() => onSelectTab('dashboard')}
      >
        <div className="w-10 h-10 rounded-full overflow-hidden neo-convex p-0.5 shrink-0">
          <img 
            alt="Profile Avatar" 
            className="w-full h-full object-cover rounded-full" 
            src="https://lh3.googleusercontent.com/aida-public/AB6AXuBD_0D0AlQr0w8C568Fb4ALnfV-SlLx3PVvxYKdAfBdqhFB584zc6m7hqezTq9Efn9DoLpU68npZzhtTjU-fkz5XLbm1srj8L7MCRwex0PhOE_J8B5v-uPCyBQYuMHzgVZ7LG4mL-uZvImZM0zzLb1hxOmDuKLE_aJsCs9jfNJIi4zmSjrN0BITGpU3TbRL4Sr_W10dj95myxIzYCvNAJC0Lp0_PzhyQFqr01bEha3KKnqSV17W0dUU" 
          />
        </div>
        <div>
          <p className="font-body-base text-body-base text-on-surface-variant text-xs">Welcome back,</p>
          <h1 className="font-headline-md text-headline-md font-black text-primary text-lg leading-tight">Fitness Freak</h1>
        </div>
      </div>

      <div className="flex items-center gap-3">
        {/* Scanner Quick Access */}
        <div
          onClick={() => onSelectTab('scanner')}
          className="neo-button-secondary px-3 py-1.5 rounded-full flex items-center gap-1.5 text-xs font-bold text-tertiary-container cursor-pointer hover:scale-105 transition-all"
        >
          <MaterialSymbol icon="camera_alt" fill className="text-amber-500 text-lg" />
          <span>Scan</span>
        </div>

        {/* Streak Quick Badge */}
        <div 
          onClick={() => onSelectTab('achievements')}
          className="neo-button-secondary px-3 py-1.5 rounded-full flex items-center gap-1.5 text-xs font-bold text-tertiary-container cursor-pointer hover:scale-105 transition-all"
        >
          <MaterialSymbol icon="local_fire_department" fill className="text-amber-500 text-lg" />
          <span>{streakCount} Days</span>
        </div>

        {/* Notification Bell */}
        <div className="relative">
          <button 
            onClick={() => setShowNotifications(!showNotifications)}
            aria-label="Notifications" 
            className="w-10 h-10 rounded-full flex items-center justify-center neo-button-secondary text-primary active:scale-95 transition-transform"
          >
            <MaterialSymbol icon="notifications" fill className="text-xl" />
            {!notificationsRead && (
              <span className="absolute top-2.5 right-2.5 w-2 h-2 bg-error rounded-full animate-ping"></span>
            )}
          </button>

          {/* Dropdown */}
          {showNotifications && (
            <div className="absolute right-0 mt-3 w-72 neo-convex rounded-2xl p-4 z-50 border border-white/60 shadow-2xl animate-in fade-in slide-in-from-top-2">
              <div className="flex justify-between items-center mb-2 pb-2 border-b border-surface-container-high">
                <h3 className="font-bold text-xs text-on-surface">Notifications</h3>
                <button 
                  onClick={() => setNotificationsRead(true)}
                  className="text-[11px] text-primary font-semibold hover:underline"
                >
                  Mark read
                </button>
              </div>
              <div className="space-y-2">
                <div className="neo-concave p-2.5 rounded-xl flex items-start gap-2 text-xs">
                  <MaterialSymbol icon="local_fire_department" fill className="text-amber-500 text-lg mt-0.5" />
                  <div>
                    <p className="font-bold text-on-surface text-[11px]">14-Day Streak Unlocked!</p>
                    <span className="text-[10px] text-outline">10 mins ago</span>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
