'use client';

import { useMemo, useState, useEffect } from 'react';
import Link from 'next/link';
import { ArrowRight, CalendarCheck, CheckSquare, Clock, Flame, Plus, Trash2 } from 'lucide-react';
import { format } from 'date-fns';
import { ja } from 'date-fns/locale';
import { v4 as generateUUID } from 'uuid';
import {
  deleteLog,
  deleteTodos,
  getLogs,
  getSettings,
  getTodos,
  initStorage,
  saveLog,
  saveTodo,
  updateTodo,
} from '@/lib/store';
import { calculateStreak, getLocalDateString, getTodaysTotalMinutes, calculateGoalAchievementDays } from '@/lib/logic';
import type { Log, Todo } from '@/types';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { CategoryPills } from '@/components/CategoryPills';
import { CategorySelect } from '@/components/CategorySelect';
import { TaskActionModal, type TaskActionData } from '@/components/TaskActionModal';

export default function Home() {
  const [logs, setLogs] = useState<Log[]>(() => {
    initStorage();
    return getLogs();
  });
  const [todos, setTodos] = useState<Todo[]>(() => getTodos());
  const [dailyGoal, setDailyGoal] = useState(() => getSettings().dailyGoal);
  const [categories, setCategories] = useState<string[]>(() => getSettings().categories);
  const [categoryColors, setCategoryColors] = useState<Record<string, string>>(() => getSettings().categoryColors || {});

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState<'complete' | 'create'>('complete');
  const [selectedTodo, setSelectedTodo] = useState<Todo | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');

  // Batch Selection State
  const [isSelectionMode, setIsSelectionMode] = useState(false);
  const [selectedTaskIds, setSelectedTaskIds] = useState<Set<string>>(new Set());

  const loadData = () => {
    const loadedLogs = getLogs();
    const loadedTodos = getTodos();
    const settings = getSettings();
    setLogs(loadedLogs);
    setTodos(loadedTodos);
    setDailyGoal(settings.dailyGoal);
    setCategories(settings.categories);
    setCategoryColors(settings.categoryColors || {});
  };

  const handleDeleteLog = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!confirm('このログを削除しますか？')) return;
    deleteLog(id);
    loadData();
  };

  const handleOpenCompleteModal = (todo: Todo) => {
    setSelectedTodo(todo);
    setModalMode('complete');
    setIsModalOpen(true);
  };

  const handleOpenCreateModal = () => {
    setSelectedTodo(null);
    setModalMode('create');
    setIsModalOpen(true);
  };

  const handleTaskAction = (data: TaskActionData) => {
    if (modalMode === 'complete' && selectedTodo) {
      const logId = generateUUID();
      const log: Log = {
        id: logId,
        date: getLocalDateString(),
        did: data.text,
        learned: data.details || undefined,
        minutes: data.minutes || 0,
        category: data.category || 'その他',
        tags: ['タスク完了'],
        createdAt: new Date().toISOString(),
        startTime: data.startTime,
        endTime: data.endTime,
      };
      saveLog(log);

      const isRecurring = selectedTodo.scheduleType === 'daily' || selectedTodo.scheduleType === 'weekdays';
      const updated: Todo = {
        ...selectedTodo,
        text: data.text,
        details: data.details,
        minutes: data.minutes,
        category: data.category,
        completed: isRecurring ? false : true,
        completedAt: new Date().toISOString(),
        relatedLogId: logId,
      };
      updateTodo(updated);
    }

    if (modalMode === 'create') {
      const newTodo: Todo = {
        id: generateUUID(),
        text: data.text,
        details: data.details || undefined,
        minutes: data.minutes,
        category: data.category || undefined,
        completed: false,
        createdAt: new Date().toISOString(),
        priority: data.priority,
        scheduleType: data.scheduleType || 'none',
        dueDate: data.dueDate,
        scheduleDays: data.scheduleDays,
        startTime: data.startTime,
        endTime: data.endTime,
      };
      saveTodo(newTodo);
    }

    setIsModalOpen(false);
    setSelectedTodo(null);
    loadData();
  };

  // Batch Selection Handlers
  const toggleSelectionMode = () => {
    setIsSelectionMode(!isSelectionMode);
    setSelectedTaskIds(new Set());
  };

  const toggleTaskSelection = (id: string) => {
    const newSet = new Set(selectedTaskIds);
    if (newSet.has(id)) {
      newSet.delete(id);
    } else {
      newSet.add(id);
    }
    setSelectedTaskIds(newSet);
  };

  const handleSelectAll = (filteredTodos: Todo[]) => {
    if (selectedTaskIds.size === filteredTodos.length) {
      // Deselect all
      setSelectedTaskIds(new Set());
    } else {
      // Select all visible
      const newSet = new Set(filteredTodos.map(t => t.id));
      setSelectedTaskIds(newSet);
    }
  };

  const handleBatchDelete = () => {
    if (selectedTaskIds.size === 0) return;
    if (confirm(`選択した ${selectedTaskIds.size} 件のタスクを削除しますか？`)) {
      deleteTodos(Array.from(selectedTaskIds));
      setSelectedTaskIds(new Set());
      setIsSelectionMode(false);
      loadData();
    }
  };

  const today = new Date();
  const todayStr = format(today, 'yyyy-MM-dd');
  const todayLogged = logs.some((log) => log.date === todayStr);
  const streak = calculateStreak(logs);
  const totalMinutes = logs.reduce((acc, log) => acc + log.minutes, 0);
  const todayMinutes = getTodaysTotalMinutes(logs);

  const uniqueCategories = Array.from(new Set(todos.map((t) => t.category || 'その他'))).filter(Boolean);
  const incompleteTodos = todos
    .filter((t) => !t.completed)
    .filter((t) => selectedCategory === 'ALL' || (t.category || 'その他') === selectedCategory);

  const sortedLogs = useMemo(
    () => [...logs].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()),
    [logs]
  );

  return (
    <div className="space-y-8 animate-fade-in-up">
      <section className="grid gap-4 md:grid-cols-2 lg:grid-cols-4 delay-100 animate-fade-in-up opacity-0 forwards">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">連続記録 (Streak)</CardTitle>
            <Flame className="h-4 w-4 text-orange-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{streak} 日</div>
            <p className="text-xs text-muted-foreground">この調子で続けよう！</p>
          </CardContent>
        </Card>

        <Card className={todayLogged ? 'bg-green-50 border-green-200 dark:bg-emerald-950/20 dark:border-emerald-900/30' : ''}>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              {dailyGoal > 0 ? '今日の目標' : '今日の記録'}
            </CardTitle>
            <CalendarCheck className={cn('h-4 w-4', todayLogged ? 'text-green-600 dark:text-emerald-500' : 'text-muted-foreground')} />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {dailyGoal > 0 ? `${Math.round((todayMinutes / Math.max(dailyGoal, 1)) * 100)}%` : todayLogged ? '記録済み' : '未記録'}
            </div>
            <p className="text-xs text-muted-foreground mb-3">
              {dailyGoal > 0 ? `${todayMinutes} / ${dailyGoal} 分` : todayLogged ? '今日の記録があります' : '今日の記録はまだありません'}
            </p>
            {dailyGoal > 0 && (
                <div className="h-2 w-full bg-secondary rounded-full overflow-hidden">
                    <div 
                        className="h-full bg-green-500 dark:bg-emerald-500 transition-all duration-500 ease-out rounded-full"
                        style={{ width: `${Math.min((todayMinutes / dailyGoal) * 100, 100)}%` }}
                    />
                </div>
            )}
            
            {dailyGoal > 0 && (
                <div className="mt-3 text-xs text-muted-foreground flex items-center gap-1 border-t pt-2">
                    <CalendarCheck className="h-3 w-3" />
                    目標達成日数: <span className="font-medium text-foreground">{calculateGoalAchievementDays(logs, dailyGoal)}日</span>
                </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">タスク</CardTitle>
            <CheckSquare className="h-4 w-4 text-indigo-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{incompleteTodos.length} 件</div>
            <Link href="/tasks" className="text-xs text-indigo-600 hover:underline dark:text-indigo-400">
              タスク管理へ
            </Link>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">合計学習時間</CardTitle>
            <Clock className="h-4 w-4 text-blue-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalMinutes} 分</div>
            <p className="text-xs text-muted-foreground">全期間の合計</p>
          </CardContent>
        </Card>
      </section>

      <section className="flex justify-center gap-4 py-8 delay-200 animate-fade-in-up opacity-0 forwards">
        <Link href="/log/new">
          <Button size="lg" className="h-16 px-8 text-lg rounded-full shadow-xl hover:shadow-2xl transition-transform hover:-translate-y-1">
            <Plus className="mr-2 h-6 w-6" />
            今日のログを追加
          </Button>
        </Link>
        <Button
          size="lg"
          variant="outline"
          className="h-16 px-8 text-lg rounded-full shadow-md hover:shadow-xl transition-transform hover:-translate-y-1 border-2 bg-background hover:bg-secondary/50"
          onClick={handleOpenCreateModal}
        >
          <CheckSquare className="mr-2 h-6 w-6 text-primary" />
          TODOを追加
        </Button>
      </section>

      {(incompleteTodos.length > 0 || isSelectionMode) && (
        <section className="space-y-4 delay-300 animate-fade-in-up opacity-0" style={{ animationFillMode: 'both' }}>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <h2 className="text-xl font-bold tracking-tight">未完了タスク ({incompleteTodos.length})</h2>
              {!isSelectionMode ? (
                <Button 
                    variant="ghost" 
                    size="sm" 
                    onClick={toggleSelectionMode}
                    className="text-xs text-gray-500 hover:text-black h-8 px-2"
                >
                    選択
                </Button>
              ) : (
                <div className="flex items-center gap-2">
                    <Button 
                        variant="ghost" 
                        size="sm" 
                        onClick={toggleSelectionMode}
                        className="text-xs text-gray-500 hover:text-black h-8 px-2"
                    >
                        キャンセル
                    </Button>
                    <Button 
                        variant="ghost" 
                        size="sm" 
                        onClick={() => handleSelectAll(incompleteTodos)}
                        className="text-xs text-blue-600 hover:text-blue-800 h-8 px-2"
                    >
                        {selectedTaskIds.size === incompleteTodos.length ? '全解除' : 'すべて選択'}
                    </Button>
                    <Button 
                        variant="danger" 
                        size="sm" 
                        onClick={handleBatchDelete}
                        disabled={selectedTaskIds.size === 0}
                        className="text-xs h-8 px-3"
                    >
                        削除 ({selectedTaskIds.size})
                    </Button>
                </div>
              )}
            </div>
            {!isSelectionMode && (
                <Link href="/tasks" className="text-sm text-blue-600 hover:underline flex items-center">
                管理画面へ <ArrowRight className="ml-1 h-4 w-4" />
                </Link>
            )}
          </div>

          <div className="mb-6">
            <CategoryPills
              categories={categories}
              selected={selectedCategory}
              onSelect={setSelectedCategory}
              colors={categoryColors}
            />
          </div>
          <div className="flex justify-end">
            <CategorySelect value={selectedCategory} onChange={setSelectedCategory} categories={uniqueCategories} />
          </div>

          <div className="bg-card rounded-lg border border-border p-4 space-y-2">
            {incompleteTodos.slice(0, 10).map((todo) => (
              <div 
                key={todo.id} 
                className={cn(
                  "flex items-center gap-2 p-2 hover:bg-accent/50 rounded group transition-colors border border-transparent",
                  isSelectionMode && "cursor-pointer",
                  isSelectionMode && selectedTaskIds.has(todo.id) && "bg-primary/10 border-primary/20"
                )}
                onClick={() => {
                  if (isSelectionMode) {
                    toggleTaskSelection(todo.id);
                  }
                }}
              >
                {isSelectionMode ? (
                    <div className="h-5 w-5 flex items-center justify-center mr-2">
                        <input
                            type="checkbox"
                            checked={selectedTaskIds.has(todo.id)}
                            onChange={() => {}} // Handle click on div
                            className="h-4 w-4 rounded border-input text-primary focus:ring-ring cursor-pointer pointer-events-none" 
                        />
                    </div>
                ) : (
                    <button
                    onClick={(e) => {
                        e.stopPropagation();
                        handleOpenCompleteModal(todo);
                    }}
                    className="h-5 w-5 rounded border border-input hover:border-primary flex items-center justify-center transition-colors bg-background cursor-pointer"
                    >
                    <CheckSquare className="h-3 w-3 text-transparent group-hover:text-muted-foreground/50" />
                    </button>
                )}
                
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="truncate cursor-default select-none text-foreground">{todo.text}</span>
                    {todo.priority === 'high' && <span className="w-2 h-2 rounded-full bg-destructive flex-shrink-0" title="高優先度" />}
                  </div>
                </div>
              </div>
            ))}
            {incompleteTodos.length === 0 && (
                <div className="text-center py-8 text-muted-foreground text-sm">
                    {selectedCategory === 'ALL' ? '未完了のタスクはありません' : 'このカテゴリのタスクはありません'}
                </div>
            )}
          </div>
        </section>
      )}

      <section className="space-y-4 delay-300 animate-fade-in-up opacity-0" style={{ animationFillMode: 'both' }}>
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-bold tracking-tight">最近のログ</h2>
          <Link href="/logs" className="text-sm text-blue-600 hover:underline flex items-center">
            すべて見る <ArrowRight className="ml-1 h-4 w-4" />
          </Link>
        </div>
        <div className="grid gap-4">
          {sortedLogs.slice(0, 5).map((log) => (
            <Card key={log.id} className="hover:bg-gray-50 transition-colors group relative">
              <CardContent className="flex items-center justify-between p-6">
                <div className="space-y-1">
                    <div className="flex items-center gap-3">
                      <span className="font-semibold text-lg group-hover:text-blue-600 transition-colors">{log.did}</span>
                      <Badge 
                        variant="outline" 
                        className="font-normal border"
                        style={{
                          borderColor: categoryColors[log.category] || '#e5e7eb',
                          color: categoryColors[log.category] || '#374151',
                          backgroundColor: 'white' // Ensure white bg for contrast
                        }}
                      >
                        {log.category}
                      </Badge>
                    </div>
                  <div className="text-sm text-gray-500">
                    {log.minutes} 分 • <span className="text-gray-700">{log.learned}</span>
                  </div>
                </div>
                <div className="flex items-center gap-4">
                  <div className="text-sm font-medium text-gray-400">{format(new Date(log.date), 'yyyy年M月d日', { locale: ja })}</div>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="text-gray-400 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-opacity"
                    onClick={(e) => handleDeleteLog(log.id, e)}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      {isModalOpen && (
        <TaskActionModal
          key={`${modalMode}-${selectedTodo?.id ?? 'new'}`}
          isOpen={isModalOpen}
          onClose={() => setIsModalOpen(false)}
          mode={modalMode}
          todo={modalMode === 'complete' ? selectedTodo || undefined : undefined}
          categories={categories}
          onSubmit={handleTaskAction}
        />
      )}
    </div>
  );
}
