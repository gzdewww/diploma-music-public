import { useState } from 'react';
import { Outlet } from 'react-router-dom';
import { AppHeader } from '@/widgets/app-shell/ui/AppHeader';
import { AppSidebar } from '@/widgets/app-shell/ui/AppSidebar';
import { MiniPlayer } from '@/widgets/app-shell/ui/MiniPlayer';

export const AppShell = () => {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  return (
    <div className='app-layout'>
      <AppHeader onMenuToggle={() => setIsSidebarOpen((prev) => !prev)} />
      <AppSidebar isOpen={isSidebarOpen} onClose={() => setIsSidebarOpen(false)} />
      <Outlet />
      <MiniPlayer />
    </div>
  );
};
