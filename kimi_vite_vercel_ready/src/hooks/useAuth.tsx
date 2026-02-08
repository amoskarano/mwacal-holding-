import React, { createContext, useContext, useState, useEffect, type ReactNode } from 'react';
import type { User, UserRole } from '@/types';
import { 
  getCurrentUser, 
  setCurrentUser, 
  getUserByUsername,
  addAuditLog 
} from '@/services/database';

interface AuthContextType {
  user: User | null;
  login: (username: string, password: string) => Promise<boolean>;
  logout: () => void;
  isAuthenticated: boolean;
  isAdmin: boolean;
  hasRole: (role: UserRole) => boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  useEffect(() => {
    const currentUser = getCurrentUser();
    if (currentUser) {
      setUser(currentUser);
      setIsAuthenticated(true);
    }
  }, []);

  const login = async (username: string, password: string): Promise<boolean> => {
    const foundUser = getUserByUsername(username);
    
    if (foundUser && foundUser.password === password) {
      setUser(foundUser);
      setIsAuthenticated(true);
      setCurrentUser(foundUser);
      
      // Log login action
      addAuditLog({
        id: `log-${Date.now()}`,
        action: 'LOGIN',
        entityType: 'user',
        entityId: foundUser.id,
        userId: foundUser.id,
        username: foundUser.username,
        timestamp: new Date().toISOString(),
        details: `User ${foundUser.username} logged in`
      });
      
      return true;
    }
    
    return false;
  };

  const logout = () => {
    if (user) {
      // Log logout action
      addAuditLog({
        id: `log-${Date.now()}`,
        action: 'LOGOUT',
        entityType: 'user',
        entityId: user.id,
        userId: user.id,
        username: user.username,
        timestamp: new Date().toISOString(),
        details: `User ${user.username} logged out`
      });
    }
    
    setUser(null);
    setIsAuthenticated(false);
    setCurrentUser(null);
  };

  const isAdmin = user?.role === 'admin';

  const hasRole = (role: UserRole): boolean => {
    return user?.role === role;
  };

  return (
    <AuthContext.Provider value={{ 
      user, 
      login, 
      logout, 
      isAuthenticated, 
      isAdmin,
      hasRole 
    }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
