import React, { createContext, useContext, useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { E2EPassphraseModal } from '@/components/auth/E2EPassphraseModal';
import { toast } from 'sonner';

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
  login: (token: string, user: User, password?: string) => void;
  logout: () => void;
  updateUser: (updatedUser: Partial<User>) => void;
  migrateE2EBackup: (newPassword: string) => Promise<void>;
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

  const [e2eModal, setE2eModal] = useState<{ open: boolean; mode: 'setup' | 'restore'; backupData?: any }>({
    open: false,
    mode: 'setup',
  });

  // Ensure E2E keys are generated and synced whenever the user session is active
  useEffect(() => {
    if (user && token) {
      const autoSync = async () => {
        const storedPassword = sessionStorage.getItem('temp_auth_pwd');
        
        try {
          const { getOrGenerateIdentityKey, getIdentityPrivateKey, getDeviceId } = await import('@/utils/crypto');
          const deviceId = getDeviceId();
          const privateKey = await getIdentityPrivateKey(user.id);

          if (!privateKey) {
            if (storedPassword) {
              // We have the password from a recent login, try to restore or setup automatically
              const { status, data: backup } = await api.raw.get('/e2e/backup');
              if (status === 200) {
                await handleE2ESubmit(storedPassword, 'restore', backup);
              } else if (status === 404) {
                await handleE2ESubmit(storedPassword, 'setup');
              }
            } else {
              // No local key and no password in session (e.g. new tab). 
              // Check if a backup exists to determine which modal to show.
              const { status, data: backup } = await api.raw.get('/e2e/backup');
              if (status === 200) {
                setE2eModal({ open: true, mode: 'restore', backupData: backup });
              } else if (status === 404) {
                setE2eModal({ open: true, mode: 'setup' });
              }
            }
          } else {
            // Local key exists, ensure this device is registered
            const publicKey = await getOrGenerateIdentityKey(user.id);
            await api.post('/e2e/device/register', { deviceId, publicKey });
            if (user.publicKey !== publicKey) {
              await api.patch('/users/public-key', { publicKey });
            }
          }
        } catch (err) {
          console.error('Seamless E2E sync failed:', err);
        }
      };
      autoSync();
    }
  }, [user, token]);

  const handleE2ESubmit = async (passphrase: string, mode: 'setup' | 'restore', backupData?: any) => {
    const { 
      getOrGenerateIdentityKey, 
      getIdentityPrivateKey, 
      exportPrivateKey, 
      encryptBackup, 
      decryptBackup, 
      importPrivateKey, 
      storeKeyPair, 
      getDeviceId 
    } = await import('@/utils/crypto');
    
    const deviceId = getDeviceId();

    try {
      if (mode === 'setup') {
        const publicKeyStr = await getOrGenerateIdentityKey(user!.id);
        const privKey = await getIdentityPrivateKey(user!.id);
        if (!privKey) throw new Error('Key generation failed');
        
        const pkcs8 = await exportPrivateKey(privKey);
        const backup = await encryptBackup(pkcs8, passphrase);
        
        await api.post('/e2e/backup', {
          publicKey: publicKeyStr,
          encryptedPrivateKey: backup.ciphertext,
          kdfSalt: backup.salt,
          kdfIv: backup.iv,
          kdfIterations: backup.iterations
        });
        
        await api.post('/e2e/device/register', { deviceId, publicKey: publicKeyStr });
      } else {
        const backup = backupData;
        const pkcs8 = await decryptBackup({
          ciphertext: backup.encryptedPrivateKey,
          salt: backup.kdfSalt,
          iv: backup.kdfIv,
          iterations: backup.kdfIterations
        }, passphrase);

        const privateKey = await importPrivateKey(pkcs8);
        const { importExternalPublicKey } = await import('@/utils/crypto');
        const publicKey = await importExternalPublicKey(backup.publicKey);
        await storeKeyPair(user!.id, publicKey, privateKey);
        
        const publicKeyStr = backup.publicKey;
        await api.post('/e2e/device/register', { deviceId, publicKey: publicKeyStr });
        
        if (user?.publicKey !== publicKeyStr) {
          await api.patch('/users/public-key', { publicKey: publicKeyStr });
        }
      }
      
      // Clear sensitive temporary password once E2E is established
      sessionStorage.removeItem('temp_auth_pwd');
    } catch (err: any) {
      console.error('Seamless E2E Action failed:', err);
      if (mode === 'restore') {
        toast.error("Incorrect password. Cannot restore messages.");
      }
      throw err;
    }
  };

  const migrateE2EBackup = async (newPassword: string) => {
    if (!user) return;
    try {
      const { getIdentityPrivateKey, exportPrivateKey, encryptBackup, getOrGenerateIdentityKey } = await import('@/utils/crypto');
      const privKey = await getIdentityPrivateKey(user.id);
      if (!privKey) return; // No key to migrate

      const pkcs8 = await exportPrivateKey(privKey);
      const backup = await encryptBackup(pkcs8, newPassword);
      const publicKeyStr = await getOrGenerateIdentityKey(user.id);

      await api.post('/e2e/backup', {
        publicKey: publicKeyStr,
        encryptedPrivateKey: backup.ciphertext,
        kdfSalt: backup.salt,
        kdfIv: backup.iv,
        kdfIterations: backup.iterations
      });
      
      // Update the temporary session password as well
      sessionStorage.setItem('temp_auth_pwd', newPassword);
    } catch (err) {
      console.error('Failed to migrate E2E backup during password change:', err);
      toast.error("Failed to update E2E backup password. Your messages may not sync to new devices.");
      throw err;
    }
  };

  const login = async (newToken: string, newUser: User, password?: string) => {
    if (password) {
      sessionStorage.setItem('temp_auth_pwd', password);
    }
    localStorage.setItem('token', newToken);
    setToken(newToken);
    queryClient.setQueryData(['auth', 'me'], newUser);
  };

  const logout = () => {
    sessionStorage.removeItem('temp_auth_pwd');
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
      updateUser,
      migrateE2EBackup
    }}>
      {children}
      <E2EPassphraseModal 
        isOpen={e2eModal.open} 
        mode={e2eModal.mode} 
        onSubmit={async (passphrase) => {
          await handleE2ESubmit(passphrase, e2eModal.mode, e2eModal.backupData);
          setE2eModal(prev => ({ ...prev, open: false }));
        }} 
        onClose={() => setE2eModal(prev => ({ ...prev, open: false }))} 
      />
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
