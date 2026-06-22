import React, { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { 
  LayoutDashboard, 
  Ticket, 
  Cpu, 
  BarChart3, 
  Sun, 
  Moon, 
  Menu, 
  X, 
  Terminal,
  ShieldCheck,
  Clock as ClockIcon
} from 'lucide-react';

interface AppLayoutProps {
  children: React.ReactNode;
}

export default function AppLayout({ children }: AppLayoutProps) {
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    return localStorage.getItem('theme') === 'dark' || 
      (!localStorage.getItem('theme') && window.matchMedia('(prefers-color-scheme: dark)').matches);
  });
  
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [time, setTime] = useState(new Date());
  const location = useLocation();

  useEffect(() => {
    if (darkMode) {
      document.documentElement.classList.add('dark');
      localStorage.setItem('theme', 'dark');
    } else {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('theme', 'light');
    }
  }, [darkMode]);

  useEffect(() => {
    const timer = setInterval(() => setTime(new Date()), 60000); // update every minute
    return () => clearInterval(timer);
  }, []);

  const navItems = [
    { name: 'Dashboard', path: '/', icon: LayoutDashboard },
    { name: 'Tickets Directory', path: '/tickets', icon: Ticket },
    { name: 'ML Triage Sandbox', path: '/predictions', icon: Cpu },
    { name: 'Advanced Analytics', path: '/analytics', icon: BarChart3 },
  ];

  const getBreadcrumbs = () => {
    const paths = location.pathname.split('/').filter(Boolean);
    if (paths.length === 0) return [{ name: 'Dashboard', path: '/' }];
    
    return [
      { name: 'Home', path: '/' },
      ...paths.map((p, idx) => {
        const fullPath = '/' + paths.slice(0, idx + 1).join('/');
        let name = p.charAt(0).toUpperCase() + p.slice(1);
        if (p.startsWith('TKT-')) name = `Ticket: ${p}`;
        return { name, path: fullPath };
      })
    ];
  };

  return (
    <div className="min-h-screen flex bg-background transition-colors duration-300">
      {/* Mobile sidebar backdrop */}
      {sidebarOpen && (
        <div 
          className="fixed inset-0 z-20 bg-black/40 backdrop-blur-sm lg:hidden transition-opacity animate-fade-in"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside 
        className={`fixed inset-y-0 left-0 z-30 w-64 bg-card border-r border-border flex flex-col transform transition-transform duration-300 ease-[cubic-bezier(0.25,0.46,0.45,0.94)] lg:translate-x-0 lg:static lg:h-screen ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Logo Section */}
        <div className="h-16 flex items-center justify-between px-6 border-b border-border">
          <Link to="/" className="flex items-center gap-3 font-semibold text-foreground group">
            <div className="relative flex items-center justify-center w-8 h-8 rounded-lg bg-primary text-primary-foreground shadow-[0_0_15px_rgba(79,70,229,0.5)] dark:shadow-[0_0_20px_rgba(91,108,247,0.4)] transition-all group-hover:scale-105 group-hover:shadow-[0_0_25px_rgba(79,70,229,0.7)]">
              <ShieldCheck className="w-5 h-5 relative z-10" />
              <div className="absolute inset-0 rounded-lg bg-primary opacity-50 blur-sm animate-pulse"></div>
            </div>
            <div className="flex flex-col">
              <span className="text-sm font-bold tracking-tight leading-tight">SmartTriage</span>
              <span className="text-[10px] text-muted-foreground font-medium uppercase tracking-widest">Enterprise</span>
            </div>
          </Link>
          <button 
            className="lg:hidden p-1.5 rounded-lg text-muted-foreground hover:bg-muted transition-colors"
            onClick={() => setSidebarOpen(false)}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation Items */}
        <nav className="flex-1 px-3 py-6 space-y-1.5 overflow-y-auto">
          {navItems.map((item, idx) => {
            const isActive = location.pathname === item.path || 
              (item.path !== '/' && location.pathname.startsWith(item.path));
            const Icon = item.icon;
            
            return (
              <Link
                key={item.name}
                to={item.path}
                className={`group relative flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium overflow-hidden transition-all duration-300 animate-slide-up delay-${(idx + 1) * 100} ${
                  isActive 
                    ? 'text-primary bg-primary/10'
                    : 'text-muted-foreground hover:text-foreground hover:bg-muted/50'
                }`}
                onClick={() => {
                  if (window.innerWidth < 1024) setSidebarOpen(false);
                }}
              >
                {/* Active left border glow */}
                {isActive && (
                  <div className="absolute left-0 top-0 bottom-0 w-1 bg-primary shadow-[0_0_10px_rgba(91,108,247,0.8)] rounded-r-md"></div>
                )}
                
                {/* Hover background slide */}
                {!isActive && (
                  <div className="absolute inset-0 bg-muted/80 transform -translate-x-full group-hover:translate-x-0 transition-transform duration-300 ease-out z-0"></div>
                )}

                <Icon className={`w-5 h-5 relative z-10 transition-colors duration-300 ${isActive ? 'text-primary' : 'text-muted-foreground group-hover:text-foreground'}`} />
                <span className="relative z-10">{item.name}</span>
              </Link>
            );
          })}
        </nav>

        {/* System Health / Footer info */}
        <div className="p-4 border-t border-border bg-card/50">
          <div className="flex items-center justify-between gap-2 p-3 rounded-lg bg-background border border-border text-xs shadow-sm hover:shadow-md transition-shadow">
            <div className="flex items-center gap-2 text-muted-foreground">
              <Terminal className="w-4 h-4 text-emerald-500" />
              <span>API Status: <span className="font-semibold text-emerald-500">Live</span></span>
            </div>
            <div className="relative flex h-2.5 w-2.5">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500"></span>
            </div>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 h-screen overflow-hidden">
        {/* Header */}
        <header className="h-16 flex items-center justify-between px-6 bg-card/80 backdrop-blur-md border-b border-border shrink-0 z-10 transition-colors duration-300">
          <div className="flex items-center gap-3">
            <button
              className="lg:hidden p-2 rounded-lg text-muted-foreground hover:bg-muted transition-colors"
              onClick={() => setSidebarOpen(true)}
            >
              <Menu className="w-6 h-6" />
            </button>

            {/* Breadcrumbs */}
            <nav className="hidden sm:flex items-center gap-1.5 text-sm text-muted-foreground font-medium">
              {getBreadcrumbs().map((b, idx) => (
                <div key={b.path} className="flex items-center gap-1.5">
                  {idx > 0 && <span className="text-border">/</span>}
                  {idx === getBreadcrumbs().length - 1 ? (
                     <span className="font-semibold text-foreground">{b.name}</span>
                  ) : (
                    <Link to={b.path} className="hover:text-foreground transition-colors">
                      {b.name}
                    </Link>
                  )}
                </div>
              ))}
            </nav>
          </div>

          <div className="flex items-center gap-4">
            {/* Realtime Clock */}
            <div className="hidden md:flex items-center gap-1.5 text-xs font-mono text-muted-foreground mr-2">
              <ClockIcon className="w-3.5 h-3.5" />
              <span>{time.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
            </div>

            {/* Theme Toggle */}
            <button
              onClick={() => setDarkMode(!darkMode)}
              className="p-2 rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground transition-all duration-200 ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
              title={darkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            >
              <div className="relative w-5 h-5">
                <Sun className={`absolute inset-0 w-5 h-5 transition-transform duration-500 ${darkMode ? 'rotate-90 scale-0 opacity-0' : 'rotate-0 scale-100 opacity-100'}`} />
                <Moon className={`absolute inset-0 w-5 h-5 transition-transform duration-500 ${darkMode ? 'rotate-0 scale-100 opacity-100' : '-rotate-90 scale-0 opacity-0'}`} />
              </div>
            </button>
            
            {/* User Info */}
            <div className="flex items-center gap-3 border-l border-border pl-4">
              <div className="flex flex-col text-right hidden sm:flex">
                <span className="text-sm font-semibold text-foreground leading-none">Operations</span>
                <span className="text-[10px] text-muted-foreground uppercase tracking-widest mt-1">Triage Lead</span>
              </div>
              <div className="w-9 h-9 rounded-full bg-gradient-to-br from-primary to-indigo-400 text-white font-bold text-sm flex items-center justify-center shadow-md ring-2 ring-background">
                OP
              </div>
            </div>
          </div>
        </header>

        {/* Page Content Scroll Container */}
        <main className="flex-1 overflow-y-auto p-6 md:p-8 bg-background relative">
          <div className="animate-fade-in max-w-7xl mx-auto">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
