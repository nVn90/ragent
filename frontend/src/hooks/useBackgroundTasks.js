import { useCallback, useEffect, useState } from 'react';
import { ingestApi } from '../api/ingestApi';

export function useBackgroundTasks({ onTaskComplete } = {}) {
  const [bgTasks, setBgTasks] = useState({});

  useEffect(() => {
    const runningTasks = Object.keys(bgTasks).filter(
      (id) => bgTasks[id].status === 'processing'
    );
    if (runningTasks.length === 0) return undefined;

    const intervalId = setInterval(async () => {
      for (const taskId of runningTasks) {
        try {
          const data = await ingestApi.getTaskStatus(taskId);
          if (data.status !== 'processing') {
            setBgTasks((prev) => ({
              ...prev,
              [taskId]: { ...prev[taskId], ...data },
            }));
            if (data.status === 'completed' && onTaskComplete) {
              onTaskComplete();
            }
          }
        } catch (err) {
          console.error('Failed to fetch task status', taskId, err);
        }
      }
    }, 2000);

    return () => clearInterval(intervalId);
  }, [bgTasks, onTaskComplete]);

  const addBgTask = useCallback((taskId, source) => {
    setBgTasks((prev) => ({
      ...prev,
      [taskId]: { source, status: 'processing', result: null, error: null },
    }));
  }, []);

  const clearTask = useCallback((taskId) => {
    setBgTasks((prev) => {
      const next = { ...prev };
      delete next[taskId];
      return next;
    });
  }, []);

  return { bgTasks, addBgTask, clearTask };
}
