import { useEffect, useState } from 'react';
import { io, Socket } from 'socket.io-client';
import { useQueryClient } from '@tanstack/react-query';

export const useChatSocket = (userId: string | undefined) => {
  const queryClient = useQueryClient();
  const [onlineUsers, setOnlineUsers] = useState<string[]>([]);
  const [socketInstance, setSocketInstance] = useState<Socket | null>(null);

  useEffect(() => {
    if (!userId) return;

    const baseUrl = import.meta.env.VITE_API_URL 
      ? import.meta.env.VITE_API_URL.replace(/\/api\/?$/, '') 
      : import.meta.env.VITE_BACKEND || 'http://localhost:5000';

    // Connect to the socket server
    const newSocket = io(baseUrl, {
      query: { userId },
      withCredentials: true,
    });
    
    setSocketInstance(newSocket);

    newSocket.on('connect', () => {
      console.log('Connected to chat socket');
    });

    newSocket.on('online_users', (users: string[]) => {
      setOnlineUsers(users);
    });

    // Listen for incoming messages
    newSocket.on('new_message', (message) => {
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
    });

    return () => {
      newSocket.disconnect();
      setSocketInstance(null);
    };
  }, [userId, queryClient]);

  return { socket: socketInstance, onlineUsers };
};

