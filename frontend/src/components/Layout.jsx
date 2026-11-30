import { NavLink, Outlet, useLocation, Link } from "react-router-dom";
import { useState, useEffect, useCallback, useRef } from "react";
import { LayoutDashboard, Globe, Settings, LogOut, Activity, FolderKanban, Plus, PanelLeftClose, PanelLeftOpen } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { useProjects } from "@/context/ProjectsContext";
import { IMAGES, api } from "@/lib/api";

const NAV_ALL = [
  { to: "/", label: "Dashboard", icon: LayoutDashboard, id: "nav-dashboard" },
  { to: "/projetos", label: "Projetos", icon: FolderKanban, id: "nav-projects" },
  { to: "/dominios", label: "Domínios", icon: Globe, id: "nav-domains", masterOnly: true },
  { to: "/configuracoes", label: "Configurações", icon: Settings, id: "nav-settings" },
];

const Sidebar = ({ collapsed, onToggle, notifications, onClearNotification }) => {
  const { user, logout } = useAuth();
  const { projects } = useProjects();
  const NAV = NAV_ALL.filter((n) => !n.masterOnly || user?.role === "master");
  return (
    <aside data-testid="sidebar" className={`hidden md:flex ${collapsed ? "w-[72px]" : "w-64"} shrink-0 flex-col border-r border-[#1D212E] bg-[#0B0C11] h-screen sticky top-0 transition-[width] duration-300 ease-in-out`}>
      <div className={`flex items-center ${collapsed ? "justify-center px-2" : "justify-between px-5"} pt-6 pb-7`}>
        {!collapsed && (
          <div>
            <img src={IMAGES.logo} alt="Donnas" data-testid="sidebar-logo" className="h-20 w-auto object-contain -ml-3 -my-2" />
            <p className="font-mono text-[9px] tracking-[0.22em] text-[#A855F7] mt-1">API PANEL CONNECTED</p>
          </div>
        )}
        <button onClick={onToggle} data-testid="sidebar-toggle" title={collapsed ? "Expandir menu" : "Recolher menu"}
          className="p-2 rounded-lg text-[#64748B] hover:text-white hover:bg-[#161922] transition-colors shrink-0">
          {collapsed ? <PanelLeftOpen className="h-5 w-5" /> : <PanelLeftClose className="h-5 w-5" />}
        </button>
      </div>
      <div className="flex-1 overflow-y-auto overflow-x-hidden">
        <nav className={`${collapsed ? "px-2" : "px-3"} space-y-1`}>
          {NAV.map(({ to, label, icon: Icon, id }) => (
            <NavLink key={to} to={to} end data-testid={id} title={collapsed ? label : undefined}
              className={({ isActive }) => `relative flex items-center gap-3 ${collapsed ? "justify-center px-0 py-3" : "px-4 py-2.5"} rounded-lg text-sm transition-colors ${isActive ? "bg-[#9333EA]/12 text-white" : "text-[#94A3B8] hover:text-white hover:bg-[#161922]"}`}>
              {({ isActive }) => (<>
                {isActive && !collapsed && <span className="absolute left-0 top-2 bottom-2 w-[3px] rounded-r mask-stripe" />}
                <Icon className={`h-4 w-4 shrink-0 ${isActive ? "text-[#A855F7]" : ""}`} />{!collapsed && label}
              </>)}
            </NavLink>
          ))}
        </nav>
        <div className={`${collapsed ? "px-2" : "px-3"} mt-8`} data-testid="sidebar-projects">
          {!collapsed && (
            <div className="flex items-center justify-between px-4 mb-2">
              <p className="font-mono text-[9px] tracking-[0.25em] text-[#475569]">MEUS PROJETOS</p>
              {user?.role === "master" && (
                <Link to="/projetos?novo=1" data-testid="sidebar-new-project" title="Novo projeto" className="p-1 rounded text-[#64748B] hover:text-white hover:bg-[#161922]"><Plus className="h-3.5 w-3.5" /></Link>
              )}
            </div>
          )}
          <div className="space-y-0.5">
            {projects.map((p) => {
              const count = notifications[p.id] || 0;
              return (
                <NavLink key={p.id} to={`/projetos/${p.slug}`} data-testid={`sidebar-project-${p.slug}`} title={collapsed ? p.name : undefined}
                  onClick={() => count > 0 && onClearNotification(p.slug)}
                  className={({ isActive }) => `flex items-center gap-3 ${collapsed ? "justify-center px-0 py-2.5" : "px-4 py-2"} rounded-lg text-sm transition-colors ${isActive ? "bg-[#161922] text-white" : "text-[#94A3B8] hover:text-white hover:bg-[#161922]"}`}>
                  <span className="relative shrink-0">
                    <span className="block h-2 w-2 rounded-full" style={{ background: p.color, boxShadow: `0 0 10px ${p.color}` }} />
                    {count > 0 && (
                      <span className="absolute -top-1.5 -right-2.5 flex items-center justify-center min-w-[16px] h-[16px] px-1 rounded-full bg-[#EF4444] text-[9px] font-bold text-white shadow-lg shadow-red-500/30 animate-pulse">
                        {count > 9 ? "9+" : count}
                      </span>
                    )}
                  </span>
                  {!collapsed && <span className={`truncate ${count > 0 ? "text-white font-medium" : ""}`}>{p.name}</span>}
                  {!collapsed && count > 0 && (
                    <span className="ml-auto flex items-center gap-1 text-[10px] text-[#EF4444] font-mono">
                      <span className="h-1.5 w-1.5 rounded-full bg-[#EF4444] animate-pulse" />
                      {count}
                    </span>
                  )}
                </NavLink>
              );
            })}
            {projects.length === 0 && !collapsed && <p className="px-4 py-2 text-xs text-[#475569]">Nenhum projeto liberado.</p>}
          </div>
        </div>
      </div>
      <div className={collapsed ? "m-2" : "m-3"}>
        <div className={`${collapsed ? "p-2 flex-col gap-2" : "p-4"} rounded-xl border border-[#1D212E] bg-[#0F1117] flex items-center gap-3`}>
          <div className="h-9 w-9 rounded-full bg-[#9333EA]/20 grid place-items-center font-display font-bold text-[#C4B5FD] shrink-0">{user?.name?.[0]}</div>
          {!collapsed && (
            <div className="min-w-0 flex-1">
              <p data-testid="sidebar-user-name" className="text-sm text-white truncate">{user?.name}</p>
              <p className="font-mono text-[10px] tracking-widest text-[#10B981] uppercase">{user?.role}</p>
            </div>
          )}
          <button onClick={logout} data-testid="logout-button" title="Sair" className="p-2 rounded-lg text-[#64748B] hover:text-[#EF4444] hover:bg-[#161922] transition-colors">
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </div>
    </aside>
  );
};

const MobileNav = () => {
  const { user, logout } = useAuth();
  const navItems = NAV_ALL.filter((n) => !n.masterOnly || user?.role === "master");
  return (
    <nav className="md:hidden flex gap-1 p-2 border-b border-[#1D212E] bg-[#0B0C11] overflow-x-auto">
      {navItems.map(({ to, label, id }) => (
        <NavLink key={to} to={to} end={to === "/"} data-testid={`m-${id}`} className={({ isActive }) => `px-3 py-2 rounded-lg text-sm whitespace-nowrap ${isActive ? "bg-[#9333EA]/20 text-white" : "text-[#94A3B8]"}`}>{label}</NavLink>
      ))}
      <button onClick={logout} data-testid="m-logout-button" className="ml-auto px-3 py-2 text-[#94A3B8] hover:text-[#EF4444]"><LogOut className="h-4 w-4" /></button>
    </nav>
  );
};

export const Layout = () => {
  const { pathname } = useLocation();
  const { projects } = useProjects();
  const [collapsed, setCollapsed] = useState(() => localStorage.getItem("donas_sidebar_collapsed") === "1");
  const toggle = () => setCollapsed((c) => { const n = !c; localStorage.setItem("donas_sidebar_collapsed", n ? "1" : "0"); return n; });

  // Notification badges polling
  const [notifications, setNotifications] = useState({});
  const prevNotificationsRef = useRef({});

  const fetchNotifications = useCallback(() => {
    api.get("/projects/notifications").then((r) => {
      const newNotifs = r.data || {};
      const prev = prevNotificationsRef.current;
      // Check if any project got NEW notifications
      for (const [pid, count] of Object.entries(newNotifs)) {
        if (count > 0 && (!prev[pid] || count > prev[pid])) {
          // Play notification sound for new logins
          try {
            const audio = new Audio("/notification.mp3");
            audio.volume = 0.5;
            audio.play().catch(() => {});
          } catch (e) { /* ignore */ }
          break;
        }
      }
      prevNotificationsRef.current = newNotifs;
      setNotifications(newNotifs);
    }).catch(() => {});
  }, []);

  useEffect(() => {
    fetchNotifications();
    const interval = setInterval(fetchNotifications, 5000);
    return () => clearInterval(interval);
  }, [fetchNotifications]);

  // Clear notification when opening a project
  const clearNotification = useCallback((slug) => {
    api.post(`/projects/notifications/clear/${slug}`).then(() => {
      fetchNotifications();
    }).catch(() => {});
  }, [fetchNotifications]);

  // Auto-clear when navigating to a project
  useEffect(() => {
    if (pathname.startsWith("/projetos/")) {
      const slug = decodeURIComponent(pathname.split("/")[2] || "");
      if (slug) {
        const proj = projects.find((p) => p.slug === slug);
        if (proj && notifications[proj.id] > 0) {
          clearNotification(slug);
        }
      }
    }
  }, [pathname, projects, notifications, clearNotification]);

  let crumbs = [NAV_ALL.find((n) => n.to === pathname)?.label || "Dashboard"];
  if (pathname.startsWith("/projetos/")) {
    const slug = decodeURIComponent(pathname.split("/")[2] || "");
    crumbs = ["Projetos", projects.find((p) => p.slug === slug)?.name || slug];
  }
  return (
    <div className="flex min-h-screen bg-[#08090D] text-[#F8FAFC]">
      <Sidebar collapsed={collapsed} onToggle={toggle} notifications={notifications} onClearNotification={clearNotification} />
      <div className="flex-1 min-w-0">
        <MobileNav />
        <header className="sticky top-0 z-20 flex items-center justify-between gap-4 px-6 lg:px-10 h-16 border-b border-[#1D212E] bg-[#08090D]/80 backdrop-blur-xl">
          <p className="font-mono text-[11px] tracking-[0.25em] text-[#64748B] truncate">
            DONAS / {crumbs.slice(0, -1).map((c) => <span key={c}>{c.toUpperCase()} / </span>)}
            <span className="text-[#F8FAFC]" data-testid="breadcrumb-current">{crumbs[crumbs.length - 1].toUpperCase()}</span>
          </p>
          <div data-testid="system-status" className="hidden sm:flex items-center gap-2 rounded-full border border-[#10B981]/30 bg-[#10B981]/10 px-3 py-1.5 shrink-0">
            <span className="live-dot h-2 w-2 rounded-full bg-[#10B981]" />
            <span className="text-xs text-[#6EE7B7]">Sistemas conectados</span>
            <Activity className="h-3.5 w-3.5 text-[#10B981]" />
          </div>
        </header>
        <main className="px-6 lg:px-10 py-8 w-full"><Outlet /></main>
      </div>
    </div>
  );
};
