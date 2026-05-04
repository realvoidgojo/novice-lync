import React, { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Shield, Key, AlertCircle } from 'lucide-react';

interface E2EPassphraseModalProps {
  isOpen: boolean;
  mode: 'setup' | 'restore';
  onSubmit: (passphrase: string) => Promise<void>;
  onClose: () => void;
}

export const E2EPassphraseModal: React.FC<E2EPassphraseModalProps> = ({ isOpen, mode, onSubmit, onClose }) => {
  const [passphrase, setPassphrase] = useState('');
  const [confirmPassphrase, setConfirmPassphrase] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (mode === 'setup' && passphrase !== confirmPassphrase) {
      setError('Passphrases do not match');
      return;
    }

    if (passphrase.length < 8) {
      setError('Passphrase must be at least 8 characters');
      return;
    }

    setIsSubmitting(true);
    try {
      await onSubmit(passphrase);
    } catch (err: any) {
      setError(err.message || 'Failed to process passphrase');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-md bg-zinc-900 border-zinc-800 text-zinc-100">
        <DialogHeader>
          <div className="mx-auto w-12 h-12 bg-indigo-500/10 rounded-full flex items-center justify-center mb-4">
            {mode === 'setup' ? <Shield className="w-6 h-6 text-indigo-400" /> : <Key className="w-6 h-6 text-indigo-400" />}
          </div>
          <DialogTitle className="text-2xl font-bold text-center">
            {mode === 'setup' ? 'Secure Your Messages' : 'Restore Your Keys'}
          </DialogTitle>
          <DialogDescription className="text-zinc-400 text-center">
            {mode === 'setup' 
              ? 'Create a passphrase to backup your end-to-end encryption keys. You will need this to access your messages on other devices.'
              : 'Enter your recovery passphrase to restore your end-to-end encryption keys and read your old messages.'}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 py-4">
          <div className="space-y-2">
            <Label htmlFor="passphrase">Passphrase</Label>
            <Input
              id="passphrase"
              type="password"
              placeholder="Enter secure passphrase"
              value={passphrase}
              onChange={(e) => setPassphrase(e.target.value)}
              className="bg-zinc-800 border-zinc-700 text-zinc-100 focus:ring-indigo-500"
              required
            />
          </div>

          {mode === 'setup' && (
            <div className="space-y-2">
              <Label htmlFor="confirmPassphrase">Confirm Passphrase</Label>
              <Input
                id="confirmPassphrase"
                type="password"
                placeholder="Confirm your passphrase"
                value={confirmPassphrase}
                onChange={(e) => setConfirmPassphrase(e.target.value)}
                className="bg-zinc-800 border-zinc-700 text-zinc-100 focus:ring-indigo-500"
                required
              />
            </div>
          )}

          {error && (
            <div className="flex items-center gap-2 p-3 bg-red-500/10 border border-red-500/20 rounded-lg text-red-400 text-sm">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <p>{error}</p>
            </div>
          )}

          <DialogFooter className="pt-4">
            <Button
              type="submit"
              disabled={isSubmitting}
              className="w-full bg-indigo-600 hover:bg-indigo-700 text-white transition-all duration-200"
            >
              {isSubmitting ? (
                <div className="flex items-center gap-2">
                  <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  Processing...
                </div>
              ) : (
                mode === 'setup' ? 'Enable Backup' : 'Restore Keys'
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};
