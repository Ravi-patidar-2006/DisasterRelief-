import React, { createContext, useContext, useEffect, useState } from 'react';
import { apiFetch, createWebSocketUrl } from '../services/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    const saved = localStorage.getItem('dr_user');
    return saved ? JSON.parse(saved) : null;
  });
  const [notifications, setNotifications] = useState([]);
  const [liveEvents, setLiveEvents] = useState(0);

  const loadNotifications = async () => {
    if (!localStorage.getItem('dr_token')) {
      setNotifications([]);
      return;
    }
    try {
      const data = await apiFetch('/notifications');
      setNotifications(data);
    } catch {
      // ignore if token expired
    }
  };

  useEffect(() => {
    const token = localStorage.getItem('dr_token');
    if (token) {
      apiFetch('/auth/me')
        .then((u) => {
          setUser(u);
          localStorage.setItem('dr_user', JSON.stringify(u));
          loadNotifications();
        })
        .catch(() => {
          logout();
        });
    }
  }, []);

  useEffect(() => {
    const ws = new WebSocket(createWebSocketUrl(user?.id));
    ws.onmessage = () => {
      setLiveEvents((c) => c + 1);
      if (user) {
        loadNotifications();
      }
    };
    const ping = setInterval(() => {
      if (ws.readyState === WebSocket.OPEN) {
        ws.send('ping');
      }
    }, 25000);
    return () => {
      clearInterval(ping);
      ws.close();
    };
  }, [user?.id]);

  const saveSession = (data) => {
    localStorage.setItem('dr_token', data.access_token);
    localStorage.setItem('dr_user', JSON.stringify(data.user));
    setUser(data.user);
    loadNotifications();
    return data.user;
  };

  const login = async (email, password) => {
    const data = await apiFetch('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    return saveSession(data);
  };

  const register = async (payload) => {
    const data = await apiFetch('/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    return saveSession(data);
  };

  const logout = () => {
    localStorage.removeItem('dr_token');
    localStorage.removeItem('dr_user');
    setUser(null);
    setNotifications([]);
  };

  const markRead = async (id) => {
    await apiFetch(`/notifications/${id}/read`, { method: 'PATCH' });
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, read_status: true } : n))
    );
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        login,
        register,
        logout,
        notifications,
        loadNotifications,
        markRead,
        liveEvents,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
