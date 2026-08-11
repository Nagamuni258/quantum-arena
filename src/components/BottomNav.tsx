import React from 'react';
import { MaterialSymbol } from './MaterialSymbol';
import { TabType } from '../types';

interface BottomNavProps {
  currentTab: TabType;
  onSelectTab: (tab: TabType) => void;
  cartCount: number;
}

export const BottomNav: React.FC<BottomNavProps> = ({ currentTab, onSelectTab, cartCount }) => {
  const navItems: { id: TabType; label: string; icon: string; fill?: boolean; badge?: number }[] = [
    { id: 'workout', label: 'Workout', icon: 'fitness_center', fill: true },
    { id: 'nutrition', label: 'Nutrition', icon: 'nutrition' },
    { id: 'recipes', label: 'Recipes', icon: 'restaurant_menu' },
    { id: 'scanner', label: 'Scan', icon: 'camera_alt', fill: true },
    { id: 'store', label: 'Shop', icon: 'shopping_cart', badge: cartCount },
    { id: 'achievements', label: 'Rewards', icon: 'military_tech' },
    { id: 'cheat-meal', label: 'Cheat', icon: 'restaurant' },
  ];

  return (
    <nav className="fixed bottom-0 left-0 w-full z-50 bg-background pb-safe border-t-0 shadow-[0_-6px_12px_#d1d9e6,0_-6px_12px_#ffffff] rounded-t-2xl">
      <div className="flex justify-between items-center px-1.5 py-2 max-w-md mx-auto">
        {navItems.map((item) => {
          const isActive = currentTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => onSelectTab(item.id)}
              className={`flex-1 flex flex-col items-center justify-center py-1.5 px-0.5 rounded-xl transition-all duration-150 cursor-pointer active:scale-90 relative ${
                isActive
                  ? 'text-primary shadow-[inset_4px_4px_8px_#d1d9e6,inset_-4px_-4px_8px_#ffffff] bg-background'
                  : 'text-on-surface-variant hover:text-primary'
              }`}
            >
              <MaterialSymbol 
                icon={item.icon} 
                fill={isActive || item.fill} 
                className="text-lg"
              />
              <span className="font-label-caps text-[9px] mt-1 tracking-wider uppercase font-bold whitespace-nowrap">
                {item.label}
              </span>

              {item.badge !== undefined && item.badge > 0 && (
                <span className="absolute top-1 right-1.5 bg-primary text-white text-[8px] w-3.5 h-3.5 rounded-full flex items-center justify-center font-bold">
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </nav>
  );
};
