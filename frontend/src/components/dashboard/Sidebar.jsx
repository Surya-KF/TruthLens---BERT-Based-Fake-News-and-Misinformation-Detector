import { motion, AnimatePresence } from 'framer-motion';
import {
  LogOut,
  User,
  ChevronLeft,
  ChevronRight,
  X,
  MessageSquarePlus,
  History as HistoryIcon,
  Sun,
  Moon,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { Link } from 'react-router-dom';
import Logo from '../Logo';

const Sidebar = ({ isCollapsed, toggleCollapse, isMobileOpen, closeMobile, activeTab, setActiveTab }) => {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const isDark = theme === 'dark';

  const menuItems = [
    { id: 'analysis', label: 'Check news', icon: MessageSquarePlus },
    { id: 'history', label: 'History', icon: HistoryIcon },
  ];

  return (
    <motion.aside
      initial={false}
      animate={{
        width: isCollapsed ? 76 : 256,
        x: isMobileOpen ? 0 : (typeof window !== 'undefined' && window.innerWidth < 1024 ? -256 : 0),
      }}
      transition={{ type: 'spring', damping: 28, stiffness: 260 }}
      className={`fixed inset-y-0 left-0 z-50 bg-pro-surface border-r border-pro-border flex flex-col p-3.5 ${
        isMobileOpen ? 'visible' : 'invisible lg:visible'
      }`}
    >
      {/* Mobile Close */}
      <button
        type="button"
        onClick={closeMobile}
        aria-label="Close navigation menu"
        className="lg:hidden absolute top-3.5 right-3.5 min-w-[44px] min-h-[44px] flex items-center justify-center rounded-lg text-pro-sub hover:text-pro-text hover:bg-pro-surface transition-colors"
      >
        <X className="w-5 h-5" />
      </button>

      {/* Brand Section */}
      <div className="mb-6 flex items-center justify-between px-2 py-1.5">
        <Link to="/" className="overflow-hidden">
          <Logo showWordmark={!isCollapsed} size="md" />
        </Link>
      </div>

      {/* Navigation */}
      <nav className="flex-1 space-y-1" aria-label="Dashboard navigation">
        {menuItems.map((item) => {
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              aria-label={item.label}
              title={isCollapsed ? item.label : undefined}
              onClick={() => {
                setActiveTab(item.id);
                if (typeof window !== 'undefined' && window.innerWidth < 1024) closeMobile();
              }}
              className={`w-full min-h-[44px] flex items-center gap-3 px-3 py-2 rounded-xl transition-colors cursor-pointer text-sm font-semibold ${isActive
                ? 'bg-pro-blue text-white shadow-sm'
                : 'text-pro-sub hover:text-pro-text hover:bg-pro-card'
                } ${isCollapsed ? 'justify-center px-0' : ''}`}
            >
              <item.icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-white' : ''}`} />
              {!isCollapsed && <span className="truncate">{item.label}</span>}
            </button>
          );
        })}
      </nav>

      {/* Collapse Toggle - Desktop Only */}
      <button
        type="button"
        onClick={toggleCollapse}
        className="hidden lg:flex items-center gap-3 min-h-[44px] px-3 py-2 rounded-xl text-pro-sub hover:text-pro-text hover:bg-pro-card mb-2 transition-colors cursor-pointer text-xs font-semibold"
        aria-label={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
      >
        {isCollapsed ? (
          <ChevronRight className="w-4 h-4 mx-auto" />
        ) : (
          <>
            <ChevronLeft className="w-4 h-4 shrink-0" />
            <span>Collapse</span>
          </>
        )}
      </button>

      {/* Theme Toggle & User Section */}
      <div className="mt-auto space-y-1.5 pt-3 border-t border-pro-border">
        <button
          type="button"
          onClick={toggleTheme}
          aria-label={`Switch to ${isDark ? 'light' : 'dark'} mode`}
          title={isCollapsed ? `Appearance (${isDark ? 'Dark' : 'Light'})` : undefined}
          className={`w-full min-h-[44px] flex items-center gap-3 px-3 py-2 rounded-xl transition-colors text-pro-sub hover:text-pro-text hover:bg-pro-card cursor-pointer text-sm font-semibold ${isCollapsed ? 'justify-center px-0' : ''
            }`}
        >
          <div className="w-4 h-4 flex items-center justify-center shrink-0">
            <AnimatePresence mode="wait">
              {isDark ? (
                <motion.div
                  key="moon"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.12 }}
                >
                  <Moon className="w-4 h-4" />
                </motion.div>
              ) : (
                <motion.div
                  key="sun"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.12 }}
                >
                  <Sun className="w-4 h-4" />
                </motion.div>
              )}
            </AnimatePresence>
          </div>
          {!isCollapsed && (
            <span className="flex-1 text-left">{isDark ? 'Dark mode' : 'Light mode'}</span>
          )}
        </button>

        <div
          className={`px-3 py-2.5 rounded-lg flex items-center gap-3 ${isCollapsed ? 'justify-center px-0' : ''
            }`}
        >
          <div className="w-7 h-7 rounded-full bg-pro-blue/15 text-pro-blue flex items-center justify-center shrink-0">
            <User className="w-3.5 h-3.5" />
          </div>
          {!isCollapsed && (
            <span className="text-sm font-medium text-pro-text truncate">
              {user?.username || 'Reader'}
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={logout}
          aria-label="Sign Out"
          title={isCollapsed ? 'Sign Out' : undefined}
          className={`w-full min-h-[44px] flex items-center gap-3 px-3 py-2 rounded-xl text-pro-sub hover:text-tech-rose hover:bg-tech-rose/10 transition-colors font-semibold text-sm cursor-pointer ${isCollapsed ? 'justify-center px-0' : ''
            }`}
        >
          <LogOut className="w-4 h-4 shrink-0" />
          {!isCollapsed && <span>Sign out</span>}
        </button>
      </div>
    </motion.aside>
  );
};

export default Sidebar;
