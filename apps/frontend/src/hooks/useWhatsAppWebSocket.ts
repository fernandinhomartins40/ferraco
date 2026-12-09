/**
 * useWhatsAppWebSocket - Hook para WebSocket real-time do WhatsApp
 */

import { useEffect, useRef } from 'react';
import { io, Socket } from 'socket.io-client';
import { getToken } from '@/lib/apiClient';

const BACKEND_URL = import.meta.env.VITE_API_URL || window.location.origin;

interface Message {
  id: string;
  conversationId: string;
  type: string;
  content: string;
  fromMe: boolean;
  status: string;
  timestamp: string;
}

interface WebSocketEvents {
  onNewMessage?: (message: Message) => void;
  onMessageStatus?: (data: { messageIds: string[]; status: string }) => void;
  onConversationUpdate?: (conversationId: string) => void;
  onReaction?: (data: { messageId: string; emoji: string; timestamp: Date }) => void;
  onMessageRevoked?: (data: { messageId: string; from: string; to: string }) => void;
}

export const useWhatsAppWebSocket = (events: WebSocketEvents) => {
  const socketRef = useRef<Socket | null>(null);
  const eventsRef = useRef(events);
  const roomsRef = useRef(new Set<string>());

  useEffect(() => {
    eventsRef.current = events;
  }, [events]);

  useEffect(() => {
    // T-02: o servidor exige JWT no handshake. Sem token não há conexão.
    const token = getToken();
    if (!token) {
      console.warn('🔒 WebSocket: sem token de autenticação — conexão não iniciada');
      return;
    }

    const socket = io(BACKEND_URL, {
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionDelay: 1000,
      reconnectionAttempts: 5,
      auth: { token }, // T-02
    });

    socketRef.current = socket;

    socket.on('connect', () => {
      console.log('🔌 WebSocket conectado:', socket.id);
      // Uma conexão nova não herda as salas da anterior.
      roomsRef.current.forEach((id) => socket.emit('subscribe:conversation', id));
    });

    socket.on('disconnect', () => {
      console.log('🔌 WebSocket desconectado');
    });

    socket.on('connect_error', (error) => {
      console.error('❌ Erro de conexão WebSocket:', error);

      // T-02: relê o token a cada tentativa para não reconectar em laço
      // com um access token já expirado (~15 min de vida).
      const freshToken = getToken();
      if (freshToken) {
        socket.auth = { token: freshToken };
      } else {
        console.warn('🔒 WebSocket: sem token válido — interrompendo reconexão');
        socket.disconnect();
      }
    });

    // Nomes e formatos abaixo são os que o backend emite (whatsappListeners.ts).
    // Mensagens novas, inclusive as enviadas por nós (bot, automações, celular).
    socket.on('whatsapp:message_create', (m) => {
      const chatId = m.fromMe ? (m.to || m.from) : m.from;
      eventsRef.current.onNewMessage?.({
        ...m,
        content: m.body || '',
        conversationId: chatId,
        status: m.fromMe ? 'PENDING' : 'DELIVERED',
      });
    });

    socket.on('whatsapp:message_ack', (data) => {
      eventsRef.current.onMessageStatus?.({ messageIds: [data.messageId], status: data.status });
    });

    socket.on('conversation:update', (conversationId) => {
      eventsRef.current.onConversationUpdate?.(conversationId);
    });

    socket.on('whatsapp:message_reaction', (data) => {
      eventsRef.current.onReaction?.({ messageId: data.messageId, emoji: data.reaction, timestamp: new Date(data.timestamp) });
    });

    socket.on('whatsapp:message_revoked', (data) => {
      eventsRef.current.onMessageRevoked?.({ messageId: data.messageId, from: data.chatId, to: '' });
    });

    return () => {
      socket.disconnect();
      socketRef.current = null;
    };
  }, []);

  const subscribeToConversation = (conversationId: string) => {
    roomsRef.current.add(conversationId);
    if (socketRef.current) {
      socketRef.current.emit('subscribe:conversation', conversationId);
    }
  };

  const unsubscribeFromConversation = (conversationId: string) => {
    roomsRef.current.delete(conversationId);
    if (socketRef.current) {
      socketRef.current.emit('unsubscribe:conversation', conversationId);
    }
  };

  return {
    socket: socketRef.current,
    subscribeToConversation,
    unsubscribeFromConversation,
  };
};
