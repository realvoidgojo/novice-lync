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

  const [e2eModal, setE2eModal] = useState<{ open: boolean; mode: 'setup' | 'restore'; backupData?: any }>({
    open: false,
    mode: 'setup',
  });

  // Ensure E2E keys are generated and synced whenever the user session is active
  useEffect(() => {
    if (user && token) {
      const syncKeys = async () => {
        try {
          const { getOrGenerateIdentityKey, getIdentityPrivateKey, getDeviceId } = await import('@/utils/crypto');
          const deviceId = getDeviceId();
          const privateKey = await getIdentityPrivateKey();

          if (!privateKey) {
            // No local key, check for backup on server
            try {
              const backup = await api.get('/e2e/backup');
              setE2eModal({ open: true, mode: 'restore', backupData: backup });
            } catch (err: any) {
              if (err.response?.status === 404) {
                // No backup exists, must setup a new one
                setE2eModal({ open: true, mode: 'setup' });
              } else {
                console.error('Failed to fetch backup:', err);
              }
            }
          } else {
            // Local key exists, ensure this device is registered with the server
            const publicKey = await getOrGenerateIdentityKey();
            await api.post('/e2e/device/register', { deviceId, publicKey });
            
            // Legacy fallback: keep the main profile publicKey updated for backward compatibility
            if (user.publicKey !== publicKey) {
              await api.patch('/users/public-key', { publicKey });
            }
          }
        } catch (err) {
          console.error('Auto-key sync failed:', err);
        }
      };
      syncKeys();
    }
  }, [user, token]);

  const handleE2ESubmit = async (passphrase: string) => {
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
      if (e2eModal.mode === 'setup') {
        // Generate new keys and upload backup
        const publicKeyStr = await getOrGenerateIdentityKey();
        const privKey = await getIdentityPrivateKey();
        if (!privKey) throw new Error('Key generation failed');
        
        const pkcs8 = await exportPrivateKey(privKey);
        const backup = await encryptBackup(pkcs8, passphrase);
        
        await api.post('/e2e/backup', {
          encryptedPrivateKey: backup.ciphertext,
          kdfSalt: backup.salt,
          kdfIv: backup.iv,
          kdfIterations: backup.iterations
        });
        
        await api.post('/e2e/device/register', { deviceId, publicKey: publicKeyStr });
        toast.success('Secure backup enabled successfully');
      } else {
        // Restore from backup
        const backup = e2eModal.backupData;
        const pkcs8 = await decryptBackup({
          ciphertext: backup.encryptedPrivateKey,
          salt: backup.kdfSalt,
          iv: backup.kdfIv,
          iterations: backup.kdfIterations
        }, passphrase);

        const privateKey = await importPrivateKey(pkcs8);
        // We need to re-import the public key from the profile or generate it from private
        // Simplest: generate a fresh pair or just import the private and derive public
        // In Web Crypto, we can't easily get public from private directly without exporting/importing
        // but we can generate a temporary pair and replace the private key? No.
        // Actually, we can just use the public key from the user object if available, or generate it.
        // For ECDH, the public key can be derived from private. 
        // Here we'll just generate a new one and register it as a new device key, 
        // but using the restored identity.
        
        // Wait, IDENTITY_KEY_NAME stores {publicKey, privateKey}.
        // Let's import the public key too.
        if (!user?.publicKey) throw new Error("No public key found in profile to match backup");
        
        const { importExternalPublicKey } = await import('@/utils/crypto');
        const publicKey = await importExternalPublicKey(user.publicKey);
        
        await storeKeyPair(publicKey, privateKey);
        
        const publicKeyStr = user.publicKey;
        await api.post('/e2e/device/register', { deviceId, publicKey: publicKeyStr });
        toast.success('Encryption keys restored successfully');
      }
      setE2eModal({ ...e2eModal, open: false });
    } catch (err: any) {
      console.error('E2E Submit Error:', err);
      throw new Error(err.message || 'Action failed');
    }
  };

  const login = async (newToken: string, newUser: User) => {
    localStorage.setItem('token', newToken);
    setToken(newToken);
    queryClient.setQueryData(['auth', 'me'], newUser);
    // Keys will be handled by the useEffect above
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
      <E2EPassphraseModal
        isOpen={e2eModal.open}
        mode={e2eModal.mode}
        onSubmit={handleE2ESubmit}
        onClose={() => {
          if (e2eModal.mode === 'restore') {
            // If they cancel restore, they won't be able to read old messages,
            // but we might want to let them in anyway? 
            // The prompt says "if exists, prompt passphrase and restore key".
            // We'll just close it for now, but they'll be prompted again on next sync.
            setE2eModal({ ...e2eModal, open: false });
          } else {
            setE2eModal({ ...e2eModal, open: false });
          }
        }}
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
