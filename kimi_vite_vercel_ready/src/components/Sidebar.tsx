import React from 'react';
import { useAuth } from '@/hooks/useAuth';
import { 
  LayoutDashboard, 
  ShoppingCart, 
  Receipt, 
  Package, 
  Tag, 
  FileText, 
  Users, 
  LogOut,
  Flame,
  ChevronLeft,
  ChevronRight
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';

type Page = 'dashboard' | 'sales' | 'expenses' | 'stock' | 'prices' | 'reports' | 'users';

interface SidebarProps {
  currentPage: Page;
  onPageChange: (page: Page) => void;
  isOpen: boolean;
  onToggle: () => void;
}

const Sidebar: React.FC<SidebarProps> = ({ currentPage, onPageChange, isOpen, onToggle }) => {
  const { user, logout, isAdmin } = useAuth();

  const handleLogout = () => {
    logout();
    toast.success('Logged out successfully');
  };

  const menuItems = [
    { id: 'dashboard' as Page, label: 'Dashboard', icon: LayoutDashboard },
    { id: 'sales' as Page, label: 'Sales Entry', icon: ShoppingCart },
    { id: 'expenses' as Page, label: 'Expenses', icon: Receipt },
    { id: 'stock' as Page, label: 'Stock Management', icon: Package },
    { id: 'reports' as Page, label: 'Reports', icon: FileText },
  ];

  const adminItems = [
    { id: 'prices' as Page, label: 'Price Config', icon: Tag },
    { id: 'users' as Page, label: 'Users', icon: Users },
  ];

  const NavItem: React.FC<{
    item: { id: Page; label: string; icon: React.ElementType };
  }> = ({ item }) => {
    const Icon = item.icon;
    const isActive = currentPage === item.id;

    return (
      <button
        onClick={() => onPageChange(item.id)}
        className={cn(
          'w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-all duration-200',
          'hover:bg-white/10',
          isActive 
            ? 'bg-white/20 text-white font-medium' 
            : 'text-blue-100 hover:text-white'
        )}
      >
        <Icon className="w-5 h-5 flex-shrink-0" />
        <span className={cn('transition-opacity duration-200', isOpen ? 'opacity-100' : 'opacity-0 hidden md:block md:opacity-0 md:w-0')}>{item.label}</span>
      </button>
    );
  };

  return (
    <>
      {/* Desktop Sidebar */}
      <aside 
        className={cn(
          'fixed left-0 top-0 h-full bg-gradient-to-b from-blue-900 to-blue-950 z-30 transition-all duration-300 hidden md:flex flex-col',
          isOpen ? 'w-64' : 'w-20'
        )}
      >
        {/* Logo */}
        <div className="p-4 flex items-center justify-between">
          <div className={cn('flex items-center gap-3 transition-all duration-300', !isOpen && 'justify-center w-full')}>
            <div className="w-10 h-10 bg-gradient-to-br from-orange-500 to-red-600 rounded-lg flex items-center justify-center flex-shrink-0">
              <Flame className="w-5 h-5 text-white" />
            </div>
            {isOpen && (
              <div className="overflow-hidden">
                <h1 className="text-white font-bold text-sm leading-tight">MWACAL</h1>
                <p className="text-blue-300 text-xs">HOLDING LTD</p>
              </div>
            )}
          </div>
          <button 
            onClick={onToggle}
            className="text-blue-300 hover:text-white transition-colors"
          >
            {isOpen ? <ChevronLeft className="w-5 h-5" /> : <ChevronRight className="w-5 h-5" />}
          </button>
        </div>

        {/* Navigation */}
        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
          {menuItems.map(item => (
            <NavItem key={item.id} item={item} />
          ))}

          {isAdmin && (
            <>
              <div className={cn('pt-4 pb-2', isOpen && 'px-4')}>
                <p className="text-xs font-semibold text-blue-400 uppercase tracking-wider">
                  {isOpen ? 'Admin' : '•••'}
                </p>
              </div>
              {adminItems.map(item => (
                <NavItem key={item.id} item={item} />
              ))}
            </>
          )}
        </nav>

        {/* User Info & Logout */}
        <div className="p-4 border-t border-blue-800">
          <div className={cn('flex items-center gap-3 mb-3', !isOpen && 'justify-center')}>
            <div className="w-10 h-10 bg-blue-700 rounded-full flex items-center justify-center flex-shrink-0">
              <span className="text-white font-semibold text-sm">
                {user?.name?.charAt(0).toUpperCase()}
              </span>
            </div>
            {isOpen && (
              <div className="overflow-hidden">
                <p className="text-white font-medium text-sm truncate">{user?.name}</p>
                <p className="text-blue-300 text-xs capitalize">{user?.role}</p>
              </div>
            )}
          </div>
          <button
            onClick={handleLogout}
            className={cn(
              'w-full flex items-center gap-3 px-4 py-2 rounded-lg text-red-300 hover:bg-red-500/20 hover:text-red-200 transition-all duration-200',
              !isOpen && 'justify-center px-2'
            )}
          >
            <LogOut className="w-5 h-5 flex-shrink-0" />
            {isOpen && <span>Logout</span>}
          </button>
        </div>
      </aside>

      {/* Mobile Sidebar */}
      <aside 
        className={cn(
          'fixed left-0 top-0 h-full bg-gradient-to-b from-blue-900 to-blue-950 z-30 transition-transform duration-300 md:hidden flex flex-col w-64',
          isOpen ? 'translate-x-0' : '-translate-x-full'
        )}
      >
        {/* Logo */}
        <div className="p-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-gradient-to-br from-orange-500 to-red-600 rounded-lg flex items-center justify-center">
              <Flame className="w-5 h-5 text-white" />
            </div>
            <div>
              <h1 className="text-white font-bold text-sm">MWACAL</h1>
              <p className="text-blue-300 text-xs">HOLDING LTD</p>
            </div>
          </div>
        </div>

        {/* Navigation */}
        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
          {menuItems.map(item => (
            <NavItem key={item.id} item={item} />
          ))}

          {isAdmin && (
            <>
              <div className="pt-4 pb-2 px-4">
                <p className="text-xs font-semibold text-blue-400 uppercase tracking-wider">
                  Admin
                </p>
              </div>
              {adminItems.map(item => (
                <NavItem key={item.id} item={item} />
              ))}
            </>
          )}
        </nav>

        {/* User Info & Logout */}
        <div className="p-4 border-t border-blue-800">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-10 h-10 bg-blue-700 rounded-full flex items-center justify-center">
              <span className="text-white font-semibold text-sm">
                {user?.name?.charAt(0).toUpperCase()}
              </span>
            </div>
            <div>
              <p className="text-white font-medium text-sm">{user?.name}</p>
              <p className="text-blue-300 text-xs capitalize">{user?.role}</p>
            </div>
          </div>
          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-3 px-4 py-2 rounded-lg text-red-300 hover:bg-red-500/20 hover:text-red-200 transition-all duration-200"
          >
            <LogOut className="w-5 h-5" />
            <span>Logout</span>
          </button>
        </div>
      </aside>
    </>
  );
};

export default Sidebar;
