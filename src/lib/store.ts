import { Log, Todo, Settings } from '@/types';
import { MOCK_LOGS } from './mock-data';

const LOGS_KEY = 'stacklog_logs';
const TODOS_KEY = 'stacklog_todos';

// Logs
export const getLogs = (): Log[] => {
  if (typeof window === 'undefined') return MOCK_LOGS;
  
  const saved = localStorage.getItem(LOGS_KEY);
  if (!saved) {
    return MOCK_LOGS;
  }
  
  try {
    const parsed = JSON.parse(saved);
    return parsed;
  } catch {
    return MOCK_LOGS;
  }
};

export const saveLog = (newLog: Log) => {
  const logs = getLogs();
  const updatedLogs = [newLog, ...logs];
  localStorage.setItem(LOGS_KEY, JSON.stringify(updatedLogs));
  return updatedLogs;
};

export const deleteLog = (id: string) => {
  const logs = getLogs();
  const updatedLogs = logs.filter(log => log.id !== id);
  localStorage.setItem(LOGS_KEY, JSON.stringify(updatedLogs));
  return updatedLogs;
};

export const updateLog = (updatedLog: Log) => {
  const logs = getLogs();
  const updatedLogs = logs.map(log => 
    log.id === updatedLog.id ? updatedLog : log
  );
  localStorage.setItem(LOGS_KEY, JSON.stringify(updatedLogs));
  return updatedLogs;
};

// Todos
export const getTodos = (): Todo[] => {
  if (typeof window === 'undefined') return [];
  
  const saved = localStorage.getItem(TODOS_KEY);
  if (!saved) return [];
  
  try {
    const parsed = JSON.parse(saved) as Todo[];
    // Sort by order if available, otherwise by createdAt
    return parsed.sort((a, b) => {
        if (a.order !== undefined && b.order !== undefined) {
            return a.order - b.order;
        }
        return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
    });
  } catch {
    return [];
  }
};

export const saveTodo = (newTodo: Todo) => {
  const todos = getTodos();
  // Assign order: max order + 1
  const maxOrder = todos.reduce((max, t) => (t.order !== undefined && t.order > max ? t.order : max), 0);
  const todoWithOrder = { ...newTodo, order: maxOrder + 1 };
  
  const updatedTodos = [...todos, todoWithOrder];
  localStorage.setItem(TODOS_KEY, JSON.stringify(updatedTodos));
  return updatedTodos;
};

export const toggleTodo = (id: string) => {
  const todos = getTodos();
  const updatedTodos = todos.map(t => 
    t.id === id ? { ...t, completed: !t.completed } : t
  );
  localStorage.setItem(TODOS_KEY, JSON.stringify(updatedTodos));
  return updatedTodos;
};

export const updateTodo = (updatedTodo: Todo) => {
  const todos = getTodos();
  const newTodos = todos.map(t => 
    t.id === updatedTodo.id ? updatedTodo : t
  );
  localStorage.setItem(TODOS_KEY, JSON.stringify(newTodos));
  return newTodos;
};

export const deleteTodo = (id: string) => {
  const todos = getTodos();
  const updatedTodos = todos.filter(t => t.id !== id);
  localStorage.setItem(TODOS_KEY, JSON.stringify(updatedTodos));
  return updatedTodos;
};

export const deleteTodos = (ids: string[]) => {
  const todos = getTodos();
  const updatedTodos = todos.filter(t => !ids.includes(t.id));
  localStorage.setItem(TODOS_KEY, JSON.stringify(updatedTodos));
  return updatedTodos;
};

export const reorderTodos = (newTodos: Todo[]) => {
    // Updates the order based on the array index
    const updatedTodos = newTodos.map((t, index) => ({
        ...t,
        order: index
    }));
    localStorage.setItem(TODOS_KEY, JSON.stringify(updatedTodos));
    return updatedTodos;
};

const SETTINGS_KEY = 'stacklog_settings';

// Settings
import { DEFAULT_CATEGORIES } from './constants';

export const getSettings = (): Settings => {
  if (typeof window === 'undefined') {
    return {
      dailyGoal: 120,
      weeklyGoal: 840,
      categories: ['React', 'Next.js', 'TypeScript', 'TailwindCSS', '英語', '読書', 'その他'],
      categoryColors: {},
    };
  }
  
  const saved = localStorage.getItem(SETTINGS_KEY);
  if (!saved) {
    return {
      dailyGoal: 120,
      weeklyGoal: 840,
      categories: ['React', 'Next.js', 'TypeScript', 'TailwindCSS', '英語', '読書', 'その他'],
      categoryColors: {},
    };
  }
  
  try {
    const parsed = JSON.parse(saved);
    // Migration: ensure categoryColors exists
    if (!parsed.categoryColors) {
        parsed.categoryColors = {};
    }
    return parsed;
  } catch {
    return {
      dailyGoal: 120,
      weeklyGoal: 840,
      categories: ['React', 'Next.js', 'TypeScript', 'TailwindCSS', '英語', '読書', 'その他'],
      categoryColors: {},
    };
  }
};

export const saveSettings = (settings: Settings) => {
  localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  return settings;
};

// Helper to init storage if needed
export const initStorage = () => {
    if (typeof window === 'undefined') return;
    if (!localStorage.getItem(LOGS_KEY)) {
        localStorage.setItem(LOGS_KEY, JSON.stringify(MOCK_LOGS));
    }
}

// Plans & Templates
const PLANS_KEY = 'stacklog_plans';
const TEMPLATES_KEY = 'stacklog_templates';

export interface Plan {
  id: string;
  date: string; // YYYY-MM-DD
  title: string;
  startTime: string; // HH:mm
  endTime: string; // HH:mm
  category?: string; 
  status: 'planned' | 'completed';
}

export interface PlanTemplate {
  id: string;
  name: string;
  items: Omit<Plan, 'id' | 'date' | 'status'>[];
}

// Plans CRUD
export const getPlans = (): Plan[] => {
  if (typeof window === 'undefined') return [];
  const saved = localStorage.getItem(PLANS_KEY);
  if (!saved) return [];
  try {
    return JSON.parse(saved);
  } catch {
    return [];
  }
};

export const savePlan = (newPlan: Plan) => {
  const plans = getPlans();
  const updatedPlans = [...plans, newPlan];
  localStorage.setItem(PLANS_KEY, JSON.stringify(updatedPlans));
  return updatedPlans;
};

export const updatePlan = (updatedPlan: Plan) => {
  const plans = getPlans();
  const updatedPlans = plans.map(p => 
    p.id === updatedPlan.id ? updatedPlan : p
  );
  localStorage.setItem(PLANS_KEY, JSON.stringify(updatedPlans));
  return updatedPlans;
};

export const deletePlan = (id: string) => {
  const plans = getPlans();
  const updatedPlans = plans.filter(p => p.id !== id);
  localStorage.setItem(PLANS_KEY, JSON.stringify(updatedPlans));
  return updatedPlans;
};

// Templates CRUD
export const getTemplates = (): PlanTemplate[] => {
  if (typeof window === 'undefined') return [];
  const saved = localStorage.getItem(TEMPLATES_KEY);
  if (!saved) return [];
  try {
    return JSON.parse(saved);
  } catch {
    return [];
  }
};

export const saveTemplate = (template: PlanTemplate) => {
  const templates = getTemplates();
  // Check if updating existing
  const creating = !templates.find(t => t.id === template.id);
  
  let updatedTemplates;
  if (creating) {
      updatedTemplates = [...templates, template];
  } else {
      updatedTemplates = templates.map(t => t.id === template.id ? template : t);
  }
  
  localStorage.setItem(TEMPLATES_KEY, JSON.stringify(updatedTemplates));
  return updatedTemplates;
};

export const deleteTemplate = (id: string) => {
  const templates = getTemplates();
  const updatedTemplates = templates.filter(t => t.id !== id);
  localStorage.setItem(TEMPLATES_KEY, JSON.stringify(updatedTemplates));
  return updatedTemplates;
};
