import React, { useState } from 'react';
import { Lock, Eye, Copy, Check } from 'lucide-react';
import { Button } from '../ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '../ui/dialog';

interface ViewOnceMessageProps {
  message: {
    id: string;
    content: string;
    isViewed: boolean;
    senderId: string;
    receiverId: string;
    isViewOnce?: boolean;
    senderPublicKey?: string;
    senderPublicKeyAtSend?: string;
    receiverPublicKeyAtSend?: string;
    encryptionVersion?: number;
  };
  currentUserId: string;
  onRead: (id: string) => void;
  friendPublicKey?: string;
}

export const ViewOnceMessage: React.FC<ViewOnceMessageProps> = ({
  message,
  currentUserId,
  onRead,
  friendPublicKey,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [decryptedText, setDecryptedText] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);

  const isOwnMessage = message.senderId === currentUserId;

  const handleOpen = async () => {
    if (isOwnMessage) {
      return;
    }
    
    setIsProcessing(true);
    setError(null);
    try {
      const { getIdentityPrivateKey, importExternalPublicKey, deriveAESKey, decryptE2E } = await import('../../utils/crypto');
      
      const privKey = await getIdentityPrivateKey(currentUserId);
      if (!privKey) throw new Error("No identity key found");

      const isMe = message.senderId === currentUserId;
      // Mirror the logic from ConnectPage MessageContent
      const pubKeyStr = isMe 
        ? (message.receiverPublicKeyAtSend || friendPublicKey) 
        : (message.senderPublicKeyAtSend || message.senderPublicKey);
      
      if (!pubKeyStr) {
        throw new Error("Counterparty public key missing for decryption");
      }

      const pubKey = await importExternalPublicKey(pubKeyStr);
      const aesKey = await deriveAESKey(privKey, pubKey);
      
      const text = await decryptE2E(message.content, aesKey);
      setDecryptedText(text);
      setIsOpen(true);
    } catch (err) {
      console.error(err);
      setError("Failed to decrypt message. Ensure your E2E identity is synced.");
      setIsOpen(true);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleCopy = () => {
    if (decryptedText) {
      navigator.clipboard.writeText(decryptedText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  if (message.isViewed || message.content === '[Deleted]') {
    return null;
  }

  return (
    <>
      <Button
        variant="outline"
        className={`flex items-center gap-2 ${
          isOwnMessage ? 'opacity-70 cursor-not-allowed' : 'hover:bg-blue-50'
        }`}
        onClick={handleOpen}
        disabled={isOwnMessage || isProcessing}
      >
        <Lock className="w-4 h-4 text-blue-500" />
        {isOwnMessage ? 'View Once Message Sent' : 'Click to view sensitive message'}
      </Button>

      <Dialog open={isOpen} onOpenChange={(open) => {
        setIsOpen(open);
        if (!open && decryptedText) {
          // Trigger permanent deletion ONLY when the user closes the window after viewing
          onRead(message.id);
          setDecryptedText(null);
        }
      }}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Eye className="w-5 h-5 text-red-500" />
              View Once Message
            </DialogTitle>
            <DialogDescription>
              This message will be permanently deleted from the server once you close this window.
            </DialogDescription>
          </DialogHeader>

          <div className="p-4 bg-muted/30 rounded-xl border border-border/50 break-words whitespace-pre-wrap overflow-wrap-anywhere max-h-[60vh] overflow-y-auto scrollbar-hide">
            {error ? (
              <span className="text-destructive font-medium">{error}</span>
            ) : decryptedText ? (
              <span className="text-foreground font-medium leading-relaxed">{decryptedText}</span>
            ) : (
              <span className="text-muted-foreground italic flex items-center gap-2">
                <Lock className="h-3 w-3 animate-pulse" /> Decrypting sensitive content...
              </span>
            )}
          </div>

          <div className="flex justify-between items-center mt-4">
            <span className="text-xs text-gray-500">
              <Lock className="w-3 h-3 inline mr-1" />
              End-to-End Encrypted
            </span>
            {decryptedText && (
              <Button size="sm" variant="secondary" onClick={handleCopy}>
                {copied ? <Check className="w-4 h-4 mr-1" /> : <Copy className="w-4 h-4 mr-1" />}
                {copied ? 'Copied' : 'Copy Text'}
              </Button>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
};
