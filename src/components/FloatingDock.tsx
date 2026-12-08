import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { CalendarDays, LineChart, Settings, Users } from 'lucide-react';
import type { AppTab } from '../types/workout';

interface FloatingDockProps {
  activeTab: AppTab;
  onChangeTab: (tab: AppTab) => void;
  isCoach?: boolean;
}

export const FloatingDock: React.FC<FloatingDockProps> = ({
  activeTab,
  onChangeTab,
  isCoach = false,
}) => {
  const [shouldHide, setShouldHide] = useState(false);

  // Mobilde klavye açıldığında veya bir BottomSheet açıkken alt menüyü gizle
  useEffect(() => {
    const checkState = () => {
      const el = document.activeElement;
      const tag = el?.tagName;
      const inputFocused =
        tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';
      const dialogOpen = Boolean(document.querySelector('[role="dialog"]'));
      setShouldHide(inputFocused || dialogOpen);
    };

    const handleBlur = () => {
      window.setTimeout(checkState, 60);
    };

    const observer = new MutationObserver(checkState);
    observer.observe(document.body, { childList: true, subtree: true });

    document.addEventListener('focusin', checkState);
    document.addEventListener('focusout', handleBlur);
    checkState();

    return () => {
      observer.disconnect();
      document.removeEventListener('focusin', checkState);
      document.removeEventListener('focusout', handleBlur);
    };
  }, []);

  const tabs: {
    id: AppTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }[] = isCoach
    ? [
        { id: 'weekly', label: 'Haftalık', icon: CalendarDays },
        { id: 'students', label: 'Öğrenciler', icon: Users },
        { id: 'progress', label: 'İlerleme', icon: LineChart },
        { id: 'settings', label: 'Ayarlar', icon: Settings },
      ]
    : [
        { id: 'weekly', label: 'Haftalık', icon: CalendarDays },
        { id: 'progress', label: 'İlerleme', icon: LineChart },
        { id: 'settings', label: 'Ayarlar', icon: Settings },
      ];

  return (
    <div
      className={`fixed left-0 right-0 bottom-dock-safe z-30 flex justify-center px-3 pointer-events-none transition-all duration-200 ${
        shouldHide ? 'opacity-0 translate-y-6' : 'opacity-100 translate-y-0'
      }`}
    >
      <nav
        aria-label="Ana Navigasyon"
        className={`${
          shouldHide ? 'pointer-events-none' : 'pointer-events-auto'
        } flex items-center gap-0.5 p-1.5 rounded-full backdrop-blur-2xl bg-[#161522]/88 border border-white/12 shadow-[0_16px_42px_rgba(0,0,0,0.82),inset_0_1px_0_rgba(255,255,255,0.1)]`}
      >
        {tabs.map((tab) => {
          const isActive = activeTab === tab.id;
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onChangeTab(tab.id)}
              className={`relative flex items-center gap-1.5 ${
                isCoach ? 'px-3 py-2.5 text-[12px]' : 'px-4 py-2.5 text-[13px]'
              } rounded-full font-semibold transition-colors active:scale-[0.96] ${
                isActive ? 'text-white' : 'text-[#8E8E93] hover:text-white/85'
              }`}
            >
              {isActive && (
                <motion.div
                  layoutId="floating-dock-pill"
                  transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                  className="absolute inset-0 rounded-full bg-gradient-to-r from-[#7C5CFF] to-[#5B3DF5] shadow-[0_4px_18px_rgba(124,92,255,0.5),inset_0_1px_0_rgba(255,255,255,0.28)]"
                />
              )}
              <Icon className="relative z-10 w-4 h-4 shrink-0" />
              <span className="relative z-10 tracking-tight whitespace-nowrap">
                {tab.label}
              </span>
            </button>
          );
        })}
      </nav>
    </div>
  );
};
