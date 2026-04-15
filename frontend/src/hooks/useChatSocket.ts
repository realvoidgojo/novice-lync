import { useEffect } from 'react';
import { io, Socket } from 'socket.io-client';
import { useQueryClient } from '@tanstack/react-query';

let socket: Socket | null = null;

export const useChatSocket = (userId: string | undefined) => {
  const queryClient = useQueryClient();

  useEffect(() => {
    if (!userId) return;

    // Connect to the socket server
    socket = io(import.meta.env.VITE_API_URL || 'http://localhost:5000', {
      query: { userId },
      withCredentials: true,
    });

    socket.on('connect', () => {
      console.log('Connected to chat socket');
    });

    // Listen for incoming messages
    socket.on('new_message', (message) => {
      // Find the chat query key
      // The message involves either the sender or receiver
      const friendId = message.senderId === userId ? message.receiverId : message.senderId;
      
      // Update the cache directly
      queryClient.setQueryData(['chatMessages', friendId], (oldData: any) => {
        if (!oldData) return [message];
        // Ensure no duplicates
        if (oldData.find((m: any) => m.id === message.id)) return oldData;
        return [...oldData, message];
      });

      // Also invalidate to make sure we are fully synced if needed, but updating cache is usually enough
      // queryClient.invalidateQueries({ queryKey: ['chatMessages', friendId] });
    });

    return () => {
      if (socket) {
        socket.disconnect();
        socket = null;
      }
    };
  }, [userId, queryClient]);

  // Function to emit a message optimistically if we want, but HTTP is handled by useMutation.
  // We can just rely on the existing HTTP route for sending, 
  // or we could add socket.emit('send_message', ...). Here we stick to HTTP for sending.
  
  return { socket };
};
