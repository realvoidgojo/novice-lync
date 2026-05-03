import React, { createContext, useContext, useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { useQuery, useQueryClient } from '@tanstack/react-query';

interface User {
  id: string;
  email: string;
  fullName?: string;
  name?: string;
  role: string;
  avatar?: string;
  location?: string;
  department?: string;
  year?: string;
  bio?: string;
  primaryRole?: string;
  interestedDomain?: string;
  primarySkill?: string;
  secondarySkills?: string[];
  githubInstallationId?: string;
  githubUsername?: string;
  designation?: string;
  linkedinUrl?: string;
  expertise?: string[];
  publicKey?: string;
}

interface AuthContextType {
  user: User | null;
  isLoading: boolean;
  login: (token: string, user: User) => void;
  logout: () => void;
  updateUser: (updatedUser: Partial<User>) => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [token, setToken] = useState<string | null>(localStorage.getItem('token'));
  const queryClient = useQueryClient();

  const { data: user, isLoading, isError } = useQuery<User>({
    queryKey: ['auth', 'me'],
    queryFn: () => api.get('/users/me'),
    enabled: !!token,
    retry: 1,
  });

  useEffect(() => {
    if (isError) {
      setToken(null);
      localStorage.removeItem('token');
    }
  }, [isError]);

  // Ensure E2E keys are generated and synced whenever the user session is active
  useEffect(() => {
    if (user && token) {
      const syncKeys = async () => {
        try {
          const { getOrGenerateIdentityKey } = await import('@/utils/crypto');
          const publicKey = await getOrGenerateIdentityKey();
          // Only update if the user doesn't have this public key already to avoid redundant writes
          if (user.publicKey !== publicKey) {
            await api.patch('/users/public-key', { publicKey });
          }
        } catch (err) {
          console.error('Auto-key sync failed:', err);
        }
      };
      syncKeys();
    }
  }, [user, token]);

  const login = async (newToken: string, newUser: User) => {
    localStorage.setItem('token', newToken);
    setToken(newToken);
    queryClient.setQueryData(['auth', 'me'], newUser);

    try {
      const { getOrGenerateIdentityKey } = await import('@/utils/crypto');
      const publicKey = await getOrGenerateIdentityKey();
      await api.patch('/users/public-key', { publicKey });
    } catch (err) {
      console.error('Failed to generate/upload key pair:', err);
    }
  };

  const logout = () => {
    localStorage.removeItem('token');
    setToken(null);
    queryClient.setQueryData(['auth', 'me'], null);
    queryClient.clear();
  };

  const updateUser = (updated: Partial<User>) => {
    queryClient.setQueryData(['auth', 'me'], (prev: User | null) => 
      prev ? { ...prev, ...updated } : null
    );
  };

  return (
    <AuthContext.Provider value={{ 
      user: user || null, 
      isLoading: isLoading && !!token, 
      login, 
      logout,
      updateUser
    }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
