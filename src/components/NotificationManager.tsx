'use client';

import { useEffect, useRef } from 'react';
import { getTodos } from '@/lib/store';
import { getLocalDateString } from '@/lib/logic';

export function NotificationManager() {
  const lastChecked = useRef<string | null>(null);

  useEffect(() => {
    // Request permission on mount
    if (typeof window !== 'undefined' && 'Notification' in window) {
      if (Notification.permission === 'default') {
        Notification.requestPermission();
      }
    }

    const checkReminders = () => {
      if (typeof window === 'undefined' || !('Notification' in window) || Notification.permission !== 'granted') {
        return;
      }

      const now = new Date();
      const currentLocalTime = now.toLocaleTimeString('ja-JP', { hour: '2-digit', minute: '2-digit' });
      // Avoid double firing in the same minute
      if (lastChecked.current === currentLocalTime) return;
      lastChecked.current = currentLocalTime;

      const todos = getTodos();
      const today = getLocalDateString();

      todos.forEach(todo => {
        if (todo.completed) return;
        if (!todo.dueTime || !todo.reminderMinutesBefore) return;

        // Determine if today is the day
        let isToday = false;
        if (todo.scheduleType === 'daily') isToday = true;
        else if (todo.scheduleType === 'once' && todo.dueDate === today) isToday = true;
        else if (todo.scheduleType === 'weekdays' && todo.scheduleDays?.includes(now.getDay())) isToday = true;

        if (!isToday) return;

        // Calculate trigger time
        // dueTime is "HH:mm"
        const [h, m] = todo.dueTime.split(':').map(Number);
        const targetDate = new Date();
        targetDate.setHours(h, m, 0, 0);

        const notifyDate = new Date(targetDate.getTime() - todo.reminderMinutesBefore * 60000);
        const notifyTimeStr = notifyDate.toLocaleTimeString('ja-JP', { hour: '2-digit', minute: '2-digit' });

        if (currentLocalTime === notifyTimeStr) {
           new Notification('StackLog リマインダー', {
             body: `「${todo.text}」の時間です (${todo.dueTime})`,
             icon: '/favicon.ico' // Assuming standard nextjs favicon
           });
        }
      });
    };

    const intervalId = setInterval(checkReminders, 30000); // Check every 30s
    checkReminders(); // Initial check

    return () => clearInterval(intervalId);
  }, []);

  return null; // Invisible component
}
