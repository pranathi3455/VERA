import React from 'react';
import { Menu } from 'lucide-react';

export default function Navbar({ onToggleSidebar }) {
  return (
    <header className="lg:hidden h-14 bg-white/70 dark:bg-[#0F172A]/90 backdrop-blur-md border-b border-[#E2E6F5] dark:border-[#1E293B] px-4 flex items-center justify-between sticky top-0 z-30 select-none shrink-0">
      {/* Mobile Sidebar Toggle */}
      <div className="flex items-center gap-3">
        <button
          onClick={onToggleSidebar}
          className="p-2 rounded-xl text-[#5E6882] dark:text-[#94A3B8] hover:text-[#17213D] dark:hover:text-[#F8FAFC] hover:bg-[#EEF0FD] dark:hover:bg-[#1E293B] transition-colors"
          aria-label="Toggle Navigation"
        >
          <Menu className="w-5 h-5" />
        </button>
      </div>
    </header>
  );
}
