import { createContext, useContext, useState, useCallback } from 'react';
import { v4 as uuidv4 } from 'uuid';
import api from '../services/api';

const ChatContext = createContext(null);

const STORAGE_KEY = 'flowchat_chats';

function loadChatsFromStorage() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function saveChatsToStorage(chats) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(chats));
  } catch (e) {
    console.warn('Storage quota exceeded. Saving chats without large chart data...');
    try {
      // Create a leaner version of chats by omitting heavy chart data 
      // and keeping only the last 20 chats
      const leanChats = chats.slice(0, 20).map(chat => ({
        ...chat,
        messages: chat.messages.map(msg => ({
          ...msg,
          charts: msg.charts ? msg.charts.map(c => ({...c, data: []})) : []
        }))
      }));
      localStorage.setItem(STORAGE_KEY, JSON.stringify(leanChats));
    } catch (err) {
      console.error('Failed to save even lean chats to local storage', err);
    }
  }
}

export function ChatProvider({ children }) {
  const [chatHistory, setChatHistory] = useState(() => loadChatsFromStorage());
  const [currentChat, setCurrentChat] = useState(null);
  const [selectedDataset, setSelectedDataset] = useState('amazon_analytics');
  const [isLoading, setIsLoading] = useState(false);

  const createChat = useCallback(() => {
    const newChat = {
      id: uuidv4(),
      title: 'New Chat',
      dataset: selectedDataset,
      messages: [],
      created_at: new Date().toISOString(),
    };
    setCurrentChat(newChat);
    return newChat;
  }, [selectedDataset]);

  const saveChat = useCallback(async (chat) => {
    // Update local state
    setChatHistory((prev) => {
      const exists = prev.find((c) => c.id === chat.id);
      const updated = exists
        ? prev.map((c) => (c.id === chat.id ? chat : c))
        : [chat, ...prev];
      saveChatsToStorage(updated);
      return updated;
    });

    // Persist to backend (best-effort)
    try {
      await api.post('/chat/save', {
        chat_id: chat.id,
        title: chat.title,
        dataset: chat.dataset,
        messages: chat.messages,
      });
    } catch (e) {
      // Non-fatal; local storage is the source of truth for now
      console.warn('Could not sync chat to backend:', e.message);
    }
  }, []);

  const sendMessage = useCallback(async (query, chat) => {
    const timestamp = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

    const userMsg = { role: 'user', content: query, timestamp };
    const updatedMessages = [...chat.messages, userMsg];
    const updatedTitle = chat.messages.length === 0 ? query.slice(0, 50) : chat.title;

    const updatedChat = {
      ...chat,
      messages: updatedMessages,
      title: updatedTitle,
      dataset: selectedDataset,
    };

    setCurrentChat(updatedChat);
    setIsLoading(true);

    try {
      const res = await api.post('/chat/query', {
        dataset: selectedDataset,
        query,
      });

      const assistantMsg = {
        role: 'assistant',
        content: res.data.response || 'No response received.',
        charts: res.data.charts || [],
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };

      const finalChat = {
        ...updatedChat,
        messages: [...updatedMessages, assistantMsg],
      };

      setCurrentChat(finalChat);
      await saveChat(finalChat);
      return finalChat;
    } catch (err) {
      const errorMsg = {
        role: 'assistant',
        content: `Error: ${err.response?.data?.detail || err.message || 'Something went wrong.'}`,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };
      const errorChat = { ...updatedChat, messages: [...updatedMessages, errorMsg] };
      setCurrentChat(errorChat);
      await saveChat(errorChat);
      return errorChat;
    } finally {
      setIsLoading(false);
    }
  }, [saveChat, selectedDataset]);

  const loadChat = useCallback((chatId) => {
    const found = chatHistory.find((c) => c.id === chatId);
    if (found) setCurrentChat(found);
  }, [chatHistory]);

  const deleteChat = useCallback((chatId) => {
    setChatHistory((prev) => {
      const updated = prev.filter((c) => c.id !== chatId);
      saveChatsToStorage(updated);
      return updated;
    });
    setCurrentChat((prev) => (prev?.id === chatId ? null : prev));
  }, []);

  return (
    <ChatContext.Provider
      value={{
        chatHistory,
        currentChat,
        selectedDataset,
        isLoading,
        setSelectedDataset,
        createChat,
        sendMessage,
        loadChat,
        saveChat,
        deleteChat,
        setCurrentChat,
      }}
    >
      {children}
    </ChatContext.Provider>
  );
}

export function useChat() {
  const ctx = useContext(ChatContext);
  if (!ctx) throw new Error('useChat must be used inside ChatProvider');
  return ctx;
}
