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
import { decryptMessage } from '../../utils/crypto';

interface ViewOnceMessageProps {
  message: {
    id: string;
    content: string;
    isViewed: boolean;
    senderId: string;
    receiverId: string;
    isViewOnce?: boolean;
  };
  privateKey: CryptoKey | null;
  currentUserId: string;
  onRead: (id: string) => void;
}

export const ViewOnceMessage: React.FC<ViewOnceMessageProps> = ({
  message,
  privateKey,
  currentUserId,
  onRead,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [decryptedText, setDecryptedText] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);

  const isOwnMessage = message.senderId === currentUserId;

  const handleOpen = async () => {
    if (isOwnMessage) {
      return; // Cannot view own view-once messages
    }
    if (!privateKey) {
      setError("No private key found. Cannot decrypt message.");
      setIsOpen(true);
      return;
    }

    setIsProcessing(true);
    try {
      // Assuming message.content is the base64 encrypted string
      const text = await decryptMessage(message.content, privateKey);
      setDecryptedText(text);
      setIsOpen(true);
      
      // Notify backend to permanently delete
      onRead(message.id);
    } catch (err) {
      setError("Failed to decrypt message.");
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
    return (
      <div className="flex items-center gap-2 p-3 text-sm text-gray-500 bg-gray-100 rounded-lg italic">
        <Eye className="w-4 h-4" />
        Viewed once message
      </div>
    );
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
        if (!open) {
          setIsOpen(false);
          setDecryptedText(null); // Clear text when closed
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

          <div className="p-4 bg-gray-50 rounded-md min-h-[100px] border border-gray-200 break-words whitespace-pre-wrap">
            {error ? (
              <span className="text-red-500">{error}</span>
            ) : decryptedText ? (
              <span className="text-gray-800 font-medium">{decryptedText}</span>
            ) : (
              <span className="text-gray-400 italic">Decrypting...</span>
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
