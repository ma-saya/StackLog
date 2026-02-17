'use client';

import { useState, useMemo, useEffect } from 'react';
import { Log, Todo } from '@/types';
import { Plan, PlanTemplate, getPlans, savePlan, updatePlan, deletePlan, getTemplates, saveTemplate, deleteTemplate, getTodos, getLogs, saveLog } from '@/lib/store';
import { format, addMinutes, parseISO, differenceInMinutes, subDays } from 'date-fns';
import { ja } from 'date-fns/locale';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Plus, Trash2, Copy, Save, Files, ArrowRight, MoreVertical, LayoutTemplate } from 'lucide-react';
import { cn } from '@/lib/utils';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
  DropdownMenuLabel
} from '@/components/ui/dropdown-menu';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

interface DayComparisonViewProps {
  currentDate: Date;
  logs: Log[];
  categoryColors: Record<string, string>;
  onLogUpdate: () => void;
}

export function DayComparisonView({ currentDate, logs, categoryColors, onLogUpdate }: DayComparisonViewProps) {
  const [plans, setPlans] = useState<Plan[]>([]);
  const [templates, setTemplates] = useState<PlanTemplate[]>([]);
  const [editingPlan, setEditingPlan] = useState<Plan | null>(null);
  const dateStr = format(currentDate, 'yyyy-MM-dd');

  // Load plans & templates
  useEffect(() => {
    const allPlans = getPlans();
    const currentPlans = allPlans.filter(p => p.date === dateStr);

    // Auto-sync: add plans from todos with syncToReport=true
    const todos = getTodos();
    const syncTodos = todos.filter(t => {
        if (t.completed || !t.syncToReport || !t.startTime) return false;
        if (t.scheduleType === 'once' && t.dueDate === dateStr) return true;
        if (t.scheduleType === 'daily') return true;
        if (t.scheduleType === 'weekdays' && t.scheduleDays) {
            const dow = currentDate.getDay();
            return t.scheduleDays.includes(dow);
        }
        return false;
    });

    let changed = false;
    syncTodos.forEach(t => {
        const exists = currentPlans.some(p => p.title === t.text && p.startTime === t.startTime);
        if (!exists) {
            const endTime = t.endTime || format(addMinutes(parseISO(`${dateStr}T${t.startTime}`), t.minutes || 60), 'HH:mm');
            const newPlan: Plan = {
                id: crypto.randomUUID(),
                date: dateStr,
                title: t.text,
                startTime: t.startTime!,
                endTime,
                category: t.category,
                status: 'planned'
            };
            savePlan(newPlan);
            currentPlans.push(newPlan);
            changed = true;
        }
    });

    setPlans(currentPlans);
    setTemplates(getTemplates());
  }, [dateStr]);

  const handleRefreshPlans = () => {
    const allPlans = getPlans();
    setPlans(allPlans.filter(p => p.date === dateStr));
  };

  // --- Actions ---

  const handleAddPlan = (startHour: number) => {
    const startTime = `${String(startHour).padStart(2, '0')}:00`;
    const endTime = `${String(startHour + 1).padStart(2, '0')}:00`;
    
    const newPlan: Plan = {
      id: crypto.randomUUID(),
      date: dateStr,
      title: '新しい予定',
      startTime,
      endTime,
      status: 'planned'
    };
    savePlan(newPlan);
    handleRefreshPlans();
  };

  const handleDeletePlan = (id: string) => {
    if (confirm('予定を削除しますか？')) {
        deletePlan(id);
        handleRefreshPlans();
    }
  };

  const handleCopyYesterday = () => {
      const yesterdayStr = format(subDays(currentDate, 1), 'yyyy-MM-dd');
      const allLogs = getLogs();
      const yesterdayLogs = allLogs.filter(l => l.date === yesterdayStr);
      
      if (yesterdayLogs.length === 0) {
          alert('昨日のログがありません');
          return;
      }

      if (!confirm('昨日の実績を今日の予定としてコピーしますか？')) return;

      yesterdayLogs.forEach(log => {
          if (!log.startTime || !log.endTime) return;
          const newPlan: Plan = {
              id: crypto.randomUUID(),
              date: dateStr,
              title: log.did,
              startTime: log.startTime,
              endTime: log.endTime,
              category: log.category,
              status: 'planned'
          };
          savePlan(newPlan);
      });
      handleRefreshPlans();
  };

  const handleSaveTemplate = (name: string) => {
      if (!name) return;
      const items = plans.map(p => ({
          title: p.title,
          startTime: p.startTime,
          endTime: p.endTime,
          category: p.category
      }));
      
      const newTemplate: PlanTemplate = {
          id: crypto.randomUUID(),
          name,
          items
      };
      saveTemplate(newTemplate);
      setTemplates(getTemplates()); // Refresh
  };

  const handleLoadTemplate = (template: PlanTemplate) => {
      if (!confirm(`テンプレート「${template.name}」を適用しますか？\n(現在の予定に追加されます)`)) return;
      
      template.items.forEach(item => {
          const newPlan: Plan = {
              id: crypto.randomUUID(),
              date: dateStr,
              title: item.title,
              startTime: item.startTime,
              endTime: item.endTime,
              category: item.category,
              status: 'planned'
          };
          savePlan(newPlan);
      });
      handleRefreshPlans();
  };

  const handleSaveEditedPlan = (e: React.FormEvent) => {
      e.preventDefault();
      if (!editingPlan) return;
      updatePlan(editingPlan);
      setEditingPlan(null);
      handleRefreshPlans();
  };

  // --- Render Helpers ---

  // Generate 0-24 timestamps
  const hours = Array.from({ length: 25 }, (_, i) => i);

  // Position Calculator
  const getStyle = (startTime: string, endTime: string) => {
      const [startH, startM] = startTime.split(':').map(Number);
      const [endH, endM] = endTime.split(':').map(Number);
      const startMin = startH * 60 + startM;
      const endMin = endH * 60 + endM;
      const duration = endMin - startMin;
      
      // 1 hour = 60px height
      return {
          top: `${startMin}px`,
          height: `${Math.max(duration, 20)}px`, // Min height 20px
      };
  };

  return (
    <div className="flex flex-col h-full">
      {/* Toolbar */}
      <div className="flex justify-between items-center mb-4 px-2">
          <div className="flex gap-2">
              <Button variant="outline" size="sm" onClick={handleCopyYesterday}>
                  <Copy className="h-4 w-4 mr-1" /> 昨日をコピー
              </Button>
              
               <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="outline" size="sm">
                        <LayoutTemplate className="h-4 w-4 mr-1" /> テンプレート
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent>
                      <DropdownMenuLabel>テンプレート読込</DropdownMenuLabel>
                      {templates.length === 0 ? (
                          <div className="p-2 text-xs text-muted-foreground">保存されたテンプレートはありません</div>
                      ) : (
                          templates.map(t => (
                              <DropdownMenuItem key={t.id} onClick={() => handleLoadTemplate(t)}>
                                  {t.name}
                              </DropdownMenuItem>
                          ))
                      )}
                      <DropdownMenuSeparator />
                      <Dialog>
                          <DialogTrigger asChild>
                             <DropdownMenuItem onSelect={(e) => e.preventDefault()}>
                                <Save className="h-4 w-4 mr-2" /> 現在の予定を保存
                             </DropdownMenuItem>
                          </DialogTrigger>
                          <DialogContent>
                              <DialogHeader>
                                  <DialogTitle>テンプレートとして保存</DialogTitle>
                              </DialogHeader>
                              <form onSubmit={(e) => {
                                  e.preventDefault();
                                  const name = (e.currentTarget.elements.namedItem('name') as HTMLInputElement).value;
                                  handleSaveTemplate(name);
                                  // Close dialog logic needed if not using automatic unmount
                              }}>
                                  <div className="grid gap-4 py-4">
                                      <div className="grid grid-cols-4 items-center gap-4">
                                          <Label htmlFor="name" className="text-right">名前</Label>
                                          <Input id="name" className="col-span-3" required />
                                      </div>
                                  </div>
                                  <DialogFooter>
                                      <Button type="submit">保存</Button>
                                  </DialogFooter>
                              </form>
                          </DialogContent>
                      </Dialog>
                  </DropdownMenuContent>
               </DropdownMenu>

               <TasksToPlanDialog 
                   categoryColors={categoryColors}
                   onAdd={(task, startTime, endTime) => {
                       const newPlan: Plan = {
                           id: crypto.randomUUID(),
                           date: dateStr,
                           title: task.text,
                           startTime,
                           endTime,
                           category: task.category,
                           status: 'planned'
                       };
                       savePlan(newPlan);
                       handleRefreshPlans();
                   }} />
          </div>
      </div>
      <div className="flex items-center border-b border-gray-200 dark:border-zinc-800 bg-gray-50/50 dark:bg-zinc-900/50 py-2 rounded-t-md">
          <div className="w-12 shrink-0"></div> {/* Spacer for Time Axis alignment */}
          <div className="flex-1 text-center font-bold text-sm text-foreground/80 border-r border-gray-200 dark:border-zinc-800">
              予定 (Plan)
          </div>
          <div className="flex-1 text-center font-bold text-sm text-foreground/80">
              実績 (Actual)
          </div>
      </div>

      {/* Main Grid */}
      <div className="flex-1 border rounded-md relative bg-white dark:bg-zinc-900 overflow-y-auto custom-scrollbar">
        <div className="flex relative h-[1500px] w-full"> {/* 24h * 60px = 1440px + padding */}
            
            {/* Time Axis (Left) */}
            <div className="w-12 border-r flex flex-col items-center bg-gray-50 dark:bg-zinc-800 z-10 sticky left-0 h-full">
                {hours.map(h => (
                    <div key={h} className="h-[60px] text-xs text-gray-400 relative w-full text-center pt-1 border-b border-gray-100 dark:border-zinc-700 shrink-0">
                        {h}:00
                    </div>
                ))}
            </div>

            {/* Plan Column */}
            <div className="flex-1 border-r relative group">
                {/* Background Grid Lines */}
                {hours.map(h => (
                    <div key={`p-${h}`} className="absolute w-full border-b border-dashed border-gray-100 dark:border-zinc-800 h-[1px]" style={{ top: `${h * 60}px` }} />
                ))}

                {/* Clickable Area for Adding */}
                <div 
                    className="absolute inset-0 z-0" 
                >
                     {hours.map(h => (
                        <div 
                            key={`click-${h}`} 
                            className="absolute left-0 right-0 h-[60px] hover:bg-blue-50/30 dark:hover:bg-blue-900/10 transition-colors cursor-pointer"
                            style={{ top: `${h * 60}px` }}
                            onClick={() => handleAddPlan(h)}
                        />
                     ))}
                </div>

                {/* Plan Items */}
                {plans.map(plan => {
                    const style = getStyle(plan.startTime, plan.endTime);
                    const color = categoryColors[plan.category || ''] || '#666';
                    return (
                        <div
                            key={plan.id}
                            className="absolute left-1 right-1 rounded p-2 text-xs text-white shadow-sm overflow-hidden z-10 flex flex-col group/item cursor-pointer hover:brightness-110"
                            style={{
                                ...style,
                                backgroundColor: color,
                                opacity: 0.9
                            }}
                            onClick={(e) => {
                                e.stopPropagation();
                                setEditingPlan(plan);
                            }}
                        >
                            <div className="flex justify-between items-start">
                                <span className="font-bold truncate">{plan.title}</span>
                            </div>
                            <div className="text-[10px] opacity-80">
                                {plan.startTime} - {plan.endTime}
                            </div>
                        </div>
                    );
                })}
            </div>

            {/* Actual Column */}
            <div className="flex-1 relative">
                 {/* Background Grid Lines */}
                 {hours.map(h => (
                    <div key={`a-${h}`} className="absolute w-full border-b border-dashed border-gray-100 dark:border-zinc-800 h-[1px]" style={{ top: `${h * 60}px` }} />
                ))}
                
                {logs.map(log => {
                    if (!log.startTime || !log.endTime) return null;
                    const style = getStyle(log.startTime, log.endTime);
                    return (
                         <div
                            key={log.id}
                            className="absolute left-1 right-1 rounded p-2 text-xs text-white shadow-sm overflow-hidden z-10"
                            style={{
                                ...style,
                                backgroundColor: categoryColors[log.category] || '#000'
                            }}
                        >
                            <div className="font-bold truncate">{log.did}</div>
                            <div className="text-[10px] opacity-80">{log.minutes}min</div>
                        </div>
                    );
                })}
            </div>
        </div>
      </div>

      {/* Edit Plan Dialog */}
      <Dialog open={!!editingPlan} onOpenChange={(open) => !open && setEditingPlan(null)}>
          <DialogContent>
              <DialogHeader>
                  <DialogTitle>予定の編集</DialogTitle>
              </DialogHeader>
              {editingPlan && (
                  <form onSubmit={handleSaveEditedPlan} className="space-y-4">
                      <div>
                          <Label>タイトル</Label>
                          <Input 
                            value={editingPlan.title} 
                            onChange={e => setEditingPlan({...editingPlan, title: e.target.value})} 
                            required 
                          />
                      </div>
                      <div className="grid grid-cols-2 gap-4">
                          <div>
                              <Label>開始時間</Label>
                              <Input 
                                type="time" 
                                value={editingPlan.startTime} 
                                onChange={e => setEditingPlan({...editingPlan, startTime: e.target.value})} 
                                required 
                              />
                          </div>
                          <div>
                              <Label>終了時間</Label>
                              <Input 
                                type="time" 
                                value={editingPlan.endTime} 
                                onChange={e => setEditingPlan({...editingPlan, endTime: e.target.value})} 
                                required 
                              />
                          </div>
                      </div>
                       <div>
                          <Label>カテゴリ</Label>
                          <Select 
                            value={editingPlan.category || 'その他'} 
                            onValueChange={(val: string) => setEditingPlan({...editingPlan, category: val})}
                          >
                              <SelectTrigger>
                                  <SelectValue placeholder="カテゴリを選択" />
                              </SelectTrigger>
                              <SelectContent>
                                  {Object.keys(categoryColors).map(cat => (
                                      <SelectItem key={cat} value={cat}>{cat}</SelectItem>
                                  ))}
                              </SelectContent>
                          </Select>
                      </div>
                      <DialogFooter className="gap-2 sm:justify-between">
                          <Button 
                            type="button" 
                            variant="danger" 
                            onClick={() => {
                                if (editingPlan) deletePlan(editingPlan.id);
                                setEditingPlan(null);
                                handleRefreshPlans();
                            }}
                          >
                              削除
                          </Button>
                          <Button type="submit">保存</Button>
                      </DialogFooter>
                  </form>
              )}
          </DialogContent>
      </Dialog>
    </div>
  );
}

// Sub-component for Tasks Dialog with time picker
function TasksToPlanDialog({ onAdd, categoryColors }: { 
    onAdd: (task: Todo, startTime: string, endTime: string) => void;
    categoryColors: Record<string, string>;
}) {
    const [tasks, setTasks] = useState<Todo[]>([]);
    const [selectedTask, setSelectedTask] = useState<Todo | null>(null);
    const [startTime, setStartTime] = useState('09:00');
    const [endTime, setEndTime] = useState('10:00');
    const [isOpen, setIsOpen] = useState(false);
    
    useEffect(() => {
        if (isOpen) {
            setTasks(getTodos().filter(t => !t.completed));
        }
    }, [isOpen]);

    const handleSelectTask = (task: Todo) => {
        setSelectedTask(task);
        // Pre-fill from task if available
        if (task.startTime) setStartTime(task.startTime);
        if (task.endTime) {
            setEndTime(task.endTime);
        } else if (task.minutes && task.startTime) {
            const end = format(addMinutes(parseISO(`2000-01-01T${task.startTime}`), task.minutes), 'HH:mm');
            setEndTime(end);
        } else if (task.minutes) {
            const end = format(addMinutes(parseISO(`2000-01-01T${startTime}`), task.minutes), 'HH:mm');
            setEndTime(end);
        }
    };

    const handleConfirmAdd = () => {
        if (!selectedTask) return;
        onAdd(selectedTask, startTime, endTime);
        setSelectedTask(null);
        setStartTime('09:00');
        setEndTime('10:00');
        setIsOpen(false);
    };

    return (
        <Dialog open={isOpen} onOpenChange={setIsOpen}>
            <DialogTrigger asChild>
                <Button variant="outline" size="sm">
                    <Plus className="h-4 w-4 mr-1" /> タスクから追加
                </Button>
            </DialogTrigger>
            <DialogContent className="max-w-md">
                <DialogHeader>
                    <DialogTitle>タスクを予定に追加</DialogTitle>
                </DialogHeader>
                
                {!selectedTask ? (
                    /* Step 1: Select a task */
                    <div className="max-h-[300px] overflow-y-auto space-y-2">
                        {tasks.length === 0 && (
                            <div className="text-center text-sm text-muted-foreground py-4">未完了のタスクがありません</div>
                        )}
                        {tasks.map(task => {
                            const color = categoryColors[task.category || ''] || '#888';
                            return (
                                <div 
                                    key={task.id} 
                                    className="flex items-center gap-3 p-3 border rounded-lg hover:bg-accent/50 cursor-pointer transition-colors"
                                    onClick={() => handleSelectTask(task)}
                                >
                                    <div className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: color }} />
                                    <div className="flex-1 min-w-0">
                                        <div className="font-medium truncate">{task.text}</div>
                                        <div className="flex gap-2 text-xs text-muted-foreground">
                                            {task.category && <span>{task.category}</span>}
                                            {task.minutes && <span>{task.minutes}分</span>}
                                            {task.startTime && <span>{task.startTime}~</span>}
                                        </div>
                                    </div>
                                    <ArrowRight className="h-4 w-4 text-muted-foreground shrink-0" />
                                </div>
                            );
                        })}
                    </div>
                ) : (
                    /* Step 2: Set time for the selected task */
                    <div className="space-y-4">
                        <div className="p-3 border rounded-lg bg-accent/30">
                            <div className="font-medium">{selectedTask.text}</div>
                            <div className="text-xs text-muted-foreground">
                                {selectedTask.category && <span>{selectedTask.category} · </span>}
                                {selectedTask.minutes && <span>{selectedTask.minutes}分</span>}
                            </div>
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                            <div>
                                <Label>開始時間</Label>
                                <Input 
                                    type="time" 
                                    value={startTime} 
                                    onChange={e => {
                                        setStartTime(e.target.value);
                                        // Auto-adjust end time based on task duration
                                        if (selectedTask.minutes) {
                                            const end = format(addMinutes(parseISO(`2000-01-01T${e.target.value}`), selectedTask.minutes), 'HH:mm');
                                            setEndTime(end);
                                        }
                                    }} 
                                />
                            </div>
                            <div>
                                <Label>終了時間</Label>
                                <Input 
                                    type="time" 
                                    value={endTime} 
                                    onChange={e => setEndTime(e.target.value)} 
                                />
                            </div>
                        </div>
                        <DialogFooter className="gap-2">
                            <Button variant="outline" onClick={() => setSelectedTask(null)}>戻る</Button>
                            <Button onClick={handleConfirmAdd}>予定に追加</Button>
                        </DialogFooter>
                    </div>
                )}
            </DialogContent>
        </Dialog>
    );
}
