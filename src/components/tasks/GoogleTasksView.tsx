import React, { useState, useEffect, useCallback } from 'react';
import {
  CheckSquare,
  Plus,
  RefreshCw,
  Trash2,
  CheckCircle2,
  AlertTriangle,
  Clock,
  Pill,
  X,
  AlertCircle,
  ShieldCheck,
  Calendar,
  ExternalLink,
} from 'lucide-react';
import { useMediBox } from '../../hooks/useMediBox';
import {
  listGoogleTaskLists,
  listGoogleTasks,
  createGoogleTask,
  updateGoogleTaskStatus,
  deleteGoogleTask,
  clearCompletedGoogleTasks,
  syncMedicationsToGoogleTasks,
  getOrCreateMediBoxTaskList,
  GoogleTask,
  GoogleTaskList,
} from '../../services/googleTasks';
import {
  getGoogleAccessToken,
  authorizeGoogleWorkspace,
} from '../../services/firebase';

export const GoogleTasksView: React.FC = () => {
  const { medicines } = useMediBox();

  const [taskLists, setTaskLists] = useState<GoogleTaskList[]>([]);
  const [selectedListId, setSelectedListId] = useState<string>('@default');
  const [tasks, setTasks] = useState<GoogleTask[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isAuthorizing, setIsAuthorizing] = useState(false);
  const [hasAuth, setHasAuth] = useState(Boolean(getGoogleAccessToken()));
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Add task state
  const [isAddTaskModalOpen, setIsAddTaskModalOpen] = useState(false);
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [newTaskNotes, setNewTaskNotes] = useState('');
  const [newTaskDate, setNewTaskDate] = useState(new Date().toISOString().split('T')[0]);

  // Explicit User Confirmation Dialog for Destructive Operations (MANDATORY)
  const [confirmDeleteTask, setConfirmDeleteTask] = useState<GoogleTask | null>(null);
  const [confirmClearCompleted, setConfirmClearCompleted] = useState(false);
  const [isMutating, setIsMutating] = useState(false);
  const [isSyncingMeds, setIsSyncingMeds] = useState(false);

  const loadTasks = useCallback(async (listId: string = selectedListId) => {
    if (!getGoogleAccessToken()) {
      setHasAuth(false);
      return;
    }

    setIsLoading(true);
    setErrorMsg(null);
    try {
      const fetched = await listGoogleTasks(listId, true);
      setTasks(fetched);
      setHasAuth(true);
    } catch (err: any) {
      if (err.message === 'NOT_AUTHENTICATED' || err.message === 'TOKEN_EXPIRED') {
        setHasAuth(false);
      } else {
        setErrorMsg(err.message || 'Failed to fetch tasks.');
      }
    } finally {
      setIsLoading(false);
    }
  }, [selectedListId]);

  const loadLists = useCallback(async () => {
    if (!getGoogleAccessToken()) {
      setHasAuth(false);
      return;
    }

    try {
      const lists = await listGoogleTaskLists();
      setTaskLists(lists);
      setHasAuth(true);
      if (lists.length > 0) {
        const mediboxList = lists.find((l) => l.title.toLowerCase().includes('medibox'));
        setSelectedListId(mediboxList ? mediboxList.id : lists[0].id);
      }
    } catch (err: any) {
      if (err.message === 'NOT_AUTHENTICATED' || err.message === 'TOKEN_EXPIRED') {
        setHasAuth(false);
      }
    }
  }, []);

  useEffect(() => {
    if (getGoogleAccessToken()) {
      setHasAuth(true);
      loadLists();
      loadTasks(selectedListId);
    }
  }, [loadLists, loadTasks, selectedListId]);

  const handleAuthorize = async () => {
    setIsAuthorizing(true);
    setErrorMsg(null);
    try {
      const token = await authorizeGoogleWorkspace();
      if (token) {
        setHasAuth(true);
        setSuccessMsg('Google Tasks connected successfully!');
        await loadLists();
        await loadTasks(selectedListId);
      } else {
        setErrorMsg('Authorization cancelled.');
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to authorize Google Tasks.');
    } finally {
      setIsAuthorizing(false);
    }
  };

  const handleToggleTask = async (task: GoogleTask) => {
    const newStatus = task.status === 'completed' ? 'needsAction' : 'completed';
    setIsMutating(true);
    try {
      await updateGoogleTaskStatus(selectedListId, task.id, newStatus);
      setTasks((prev) =>
        prev.map((t) => (t.id === task.id ? { ...t, status: newStatus } : t))
      );
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to update task.');
    } finally {
      setIsMutating(false);
    }
  };

  const handleSyncMedicines = async () => {
    if (medicines.length === 0) {
      setErrorMsg('No prescriptions to sync.');
      return;
    }

    setIsSyncingMeds(true);
    setErrorMsg(null);
    try {
      const medList = await getOrCreateMediBoxTaskList();
      setSelectedListId(medList.id);
      const count = await syncMedicationsToGoogleTasks(medicines, medList.id);
      setSuccessMsg(`Successfully created ${count} medication tasks in Google Tasks!`);
      await loadLists();
      await loadTasks(medList.id);
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to sync medications to Google Tasks.');
    } finally {
      setIsSyncingMeds(false);
    }
  };

  const handleCreateTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTaskTitle) return;

    setIsLoading(true);
    setErrorMsg(null);
    try {
      const dueTimestamp = newTaskDate ? new Date(`${newTaskDate}T09:00:00Z`).toISOString() : undefined;
      await createGoogleTask(selectedListId, {
        title: newTaskTitle,
        notes: newTaskNotes,
        due: dueTimestamp,
      });

      setIsAddTaskModalOpen(false);
      setNewTaskTitle('');
      setNewTaskNotes('');
      setSuccessMsg('Task added to Google Tasks!');
      await loadTasks(selectedListId);
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to create task.');
    } finally {
      setIsLoading(false);
    }
  };

  // Confirm delete single task
  const handleConfirmDeleteTask = async () => {
    if (!confirmDeleteTask) return;
    setIsMutating(true);
    try {
      await deleteGoogleTask(selectedListId, confirmDeleteTask.id);
      setConfirmDeleteTask(null);
      setSuccessMsg('Task deleted from Google Tasks.');
      await loadTasks(selectedListId);
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to delete task.');
    } finally {
      setIsMutating(false);
    }
  };

  // Confirm clear completed tasks
  const handleConfirmClearCompleted = async () => {
    setIsMutating(true);
    try {
      await clearCompletedGoogleTasks(selectedListId);
      setConfirmClearCompleted(false);
      setSuccessMsg('Completed tasks cleared from list.');
      await loadTasks(selectedListId);
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to clear completed tasks.');
    } finally {
      setIsMutating(false);
    }
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-[#0b1329] via-[#0d1836] to-[#0a1122] border border-cyan-500/20 rounded-3xl p-6 sm:p-8 relative overflow-hidden shadow-xl">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6 relative z-10">
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-mono uppercase font-bold tracking-wider text-cyan-400 bg-cyan-500/10 border border-cyan-500/25 px-2.5 py-0.5 rounded-full flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 text-cyan-400" />
                Google Tasks Sync
              </span>
              {hasAuth ? (
                <span className="text-[11px] font-mono text-emerald-400 bg-emerald-500/10 border border-emerald-500/25 px-2.5 py-0.5 rounded-full flex items-center gap-1">
                  <CheckCircle2 className="w-3 h-3" />
                  Connected
                </span>
              ) : (
                <span className="text-[11px] font-mono text-amber-400 bg-amber-500/10 border border-amber-500/25 px-2.5 py-0.5 rounded-full flex items-center gap-1">
                  <AlertCircle className="w-3 h-3" />
                  Auth Required
                </span>
              )}
            </div>

            <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-cyan-500/20 border border-cyan-500/40 text-cyan-300 flex items-center justify-center">
                <CheckSquare className="w-5 h-5 text-cyan-400" />
              </div>
              Google Tasks Adherence Center
            </h1>
            <p className="text-xs sm:text-sm text-slate-300 max-w-2xl leading-relaxed">
              Sync daily prescription doses, medication schedules, and pharmacy refill alerts to Google Tasks.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {!hasAuth ? (
              <button
                onClick={handleAuthorize}
                disabled={isAuthorizing}
                className="touch-target px-4 py-2.5 bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-xs rounded-xl transition-all shadow-lg shadow-cyan-500/20 flex items-center gap-2"
              >
                <RefreshCw className={`w-4 h-4 ${isAuthorizing ? 'animate-spin' : ''}`} />
                <span>{isAuthorizing ? 'Connecting...' : 'Connect Google Tasks'}</span>
              </button>
            ) : (
              <>
                <button
                  onClick={() => setIsAddTaskModalOpen(true)}
                  className="touch-target px-3.5 py-2 bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-xs rounded-xl shadow-sm flex items-center gap-1.5"
                >
                  <Plus className="w-4 h-4" />
                  <span>Add Task</span>
                </button>
                <button
                  onClick={handleSyncMedicines}
                  disabled={isSyncingMeds}
                  className="touch-target px-3.5 py-2 bg-slate-900 border border-slate-700 text-cyan-300 hover:text-white text-xs font-semibold rounded-xl flex items-center gap-1.5"
                >
                  <Pill className={`w-4 h-4 ${isSyncingMeds ? 'animate-spin' : ''}`} />
                  <span>{isSyncingMeds ? 'Syncing...' : 'Sync Prescriptions'}</span>
                </button>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Notifications */}
      {successMsg && (
        <div className="p-3.5 bg-emerald-500/10 border border-emerald-500/30 rounded-2xl text-emerald-300 text-xs flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>{successMsg}</span>
          </div>
          <button onClick={() => setSuccessMsg(null)}>
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {errorMsg && (
        <div className="p-3.5 bg-rose-500/10 border border-rose-500/30 rounded-2xl text-rose-300 text-xs flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
            <span>{errorMsg}</span>
          </div>
          <button onClick={() => setErrorMsg(null)}>
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Main Task List */}
      <div className="bg-[#0a0f1d] border border-slate-800 rounded-3xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-4 border-b border-slate-800/80">
          <div className="flex items-center gap-3">
            <h2 className="text-lg font-bold text-white flex items-center gap-2">
              <span>Task List</span>
              <span className="text-xs px-2 py-0.5 rounded-full bg-slate-800 text-slate-300 font-mono">
                {tasks.length}
              </span>
            </h2>

            {taskLists.length > 0 && (
              <select
                value={selectedListId}
                onChange={(e) => {
                  setSelectedListId(e.target.value);
                  loadTasks(e.target.value);
                }}
                className="text-xs bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1 text-slate-200"
              >
                {taskLists.map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.title}
                  </option>
                ))}
              </select>
            )}
          </div>

          <div className="flex items-center gap-2 self-start sm:self-auto">
            {tasks.some((t) => t.status === 'completed') && (
              <button
                onClick={() => setConfirmClearCompleted(true)}
                className="touch-target px-3 py-1.5 text-xs text-slate-400 hover:text-rose-400 bg-slate-900 border border-slate-800 rounded-xl"
              >
                Clear Completed
              </button>
            )}

            <button
              onClick={() => loadTasks(selectedListId)}
              disabled={isLoading || !hasAuth}
              className="touch-target p-2 text-slate-400 hover:text-white bg-slate-900 border border-slate-800 rounded-xl"
            >
              <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>

        {!hasAuth ? (
          <div className="p-8 text-center space-y-3 bg-slate-900/30 border border-slate-800/80 rounded-2xl">
            <p className="text-sm font-semibold text-white">Google Tasks Authorization Required</p>
            <p className="text-xs text-slate-400 max-w-sm mx-auto">
              Connect your Google account to view and manage tasks directly in MediBox.
            </p>
            <button
              onClick={handleAuthorize}
              disabled={isAuthorizing}
              className="px-4 py-2 bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-xs rounded-xl"
            >
              Connect Google Tasks
            </button>
          </div>
        ) : isLoading ? (
          <div className="p-8 text-center text-slate-400 text-xs flex items-center justify-center gap-2">
            <RefreshCw className="w-4 h-4 animate-spin text-cyan-400" />
            <span>Loading tasks from Google...</span>
          </div>
        ) : tasks.length === 0 ? (
          <div className="p-8 text-center space-y-3 bg-slate-900/30 border border-slate-800/80 rounded-2xl">
            <p className="text-sm font-semibold text-white">No tasks found</p>
            <p className="text-xs text-slate-400">Sync prescriptions or create a new reminder task.</p>
          </div>
        ) : (
          <div className="space-y-2">
            {tasks.map((task) => {
              const isCompleted = task.status === 'completed';

              return (
                <div
                  key={task.id}
                  className={`p-3.5 rounded-2xl border transition-colors flex items-start justify-between gap-3 ${
                    isCompleted
                      ? 'bg-slate-950/40 border-slate-800/50 opacity-60'
                      : 'bg-[#0d1322] border-slate-800 hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-start gap-3 flex-1 min-w-0">
                    <input
                      type="checkbox"
                      checked={isCompleted}
                      onChange={() => handleToggleTask(task)}
                      disabled={isMutating}
                      className="mt-1 w-4 h-4 rounded border-slate-700 text-cyan-500 focus:ring-cyan-500 cursor-pointer"
                    />

                    <div className="space-y-1 min-w-0 flex-1">
                      <p
                        className={`text-xs font-semibold ${
                          isCompleted ? 'line-through text-slate-500' : 'text-white'
                        }`}
                      >
                        {task.title}
                      </p>

                      {task.notes && (
                        <p className="text-[11px] text-slate-400 line-clamp-2">{task.notes}</p>
                      )}

                      {task.due && (
                        <span className="inline-flex items-center gap-1 text-[10px] text-cyan-400 font-mono">
                          <Clock className="w-3 h-3" />
                          Due: {new Date(task.due).toLocaleDateString()}
                        </span>
                      )}
                    </div>
                  </div>

                  <button
                    onClick={() => setConfirmDeleteTask(task)}
                    className="touch-target p-1.5 text-slate-500 hover:text-rose-400 hover:bg-rose-500/10 rounded-lg transition-colors shrink-0"
                    title="Delete task"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* --- ADD TASK MODAL --- */}
      {isAddTaskModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-[calc(100%-32px)] sm:w-full max-w-md bg-[#0d1424] border border-slate-800 rounded-2xl shadow-2xl p-6 relative text-slate-100 space-y-4">
            <button
              onClick={() => setIsAddTaskModalOpen(false)}
              className="touch-target absolute top-4 right-4 p-2 text-slate-400 hover:text-white"
            >
              <X className="w-5 h-5" />
            </button>

            <div>
              <h3 className="text-base font-bold text-white">Create Google Task</h3>
              <p className="text-xs text-slate-400">Add a healthcare or medication reminder.</p>
            </div>

            <form onSubmit={handleCreateTask} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Task Title *</label>
                <input
                  type="text"
                  value={newTaskTitle}
                  onChange={(e) => setNewTaskTitle(e.target.value)}
                  placeholder="e.g. Pick up prescription refill from pharmacy"
                  className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-cyan-500"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Due Date</label>
                <input
                  type="date"
                  value={newTaskDate}
                  onChange={(e) => setNewTaskDate(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-cyan-500 font-mono"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Notes</label>
                <textarea
                  value={newTaskNotes}
                  onChange={(e) => setNewTaskNotes(e.target.value)}
                  placeholder="Details, prescription number, or dosage notes..."
                  rows={2}
                  className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-cyan-500"
                />
              </div>

              <div className="pt-2 flex justify-end gap-2 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsAddTaskModalOpen(false)}
                  className="px-4 py-2 text-xs text-slate-400 hover:text-white"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 text-xs font-bold bg-cyan-500 hover:bg-cyan-400 text-slate-950 rounded-xl"
                >
                  Create Task
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* --- EXPLICIT USER CONFIRMATION MODAL FOR DESTRUCTIVE TASK DELETION (MANDATORY) --- */}
      {confirmDeleteTask && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-[calc(100%-32px)] sm:w-full max-w-sm bg-[#0d1424] border border-rose-500/30 rounded-2xl shadow-2xl p-6 text-slate-100 space-y-4">
            <div className="w-10 h-10 rounded-xl bg-rose-500/20 border border-rose-500/40 text-rose-400 flex items-center justify-center">
              <Trash2 className="w-5 h-5" />
            </div>

            <div className="space-y-1">
              <h3 className="text-base font-bold text-white">Delete Google Task?</h3>
              <p className="text-xs text-slate-300 leading-relaxed">
                Are you sure you want to permanently delete task{' '}
                <strong className="text-white">&ldquo;{confirmDeleteTask.title}&rdquo;</strong> from Google Tasks?
              </p>
            </div>

            <div className="pt-2 flex justify-end gap-2 border-t border-slate-800">
              <button
                type="button"
                onClick={() => setConfirmDeleteTask(null)}
                disabled={isMutating}
                className="px-4 py-2 text-xs text-slate-400 hover:text-white"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmDeleteTask}
                disabled={isMutating}
                className="px-4 py-2 text-xs font-bold bg-rose-600 hover:bg-rose-500 text-white rounded-xl"
              >
                Confirm Delete
              </button>
            </div>
          </div>
        </div>
      )}

      {/* --- EXPLICIT USER CONFIRMATION FOR CLEARING COMPLETED TASKS (MANDATORY) --- */}
      {confirmClearCompleted && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-[calc(100%-32px)] sm:w-full max-w-sm bg-[#0d1424] border border-amber-500/30 rounded-2xl shadow-2xl p-6 text-slate-100 space-y-4">
            <div className="w-10 h-10 rounded-xl bg-amber-500/20 border border-amber-500/40 text-amber-400 flex items-center justify-center">
              <Trash2 className="w-5 h-5" />
            </div>

            <div className="space-y-1">
              <h3 className="text-base font-bold text-white">Clear Completed Tasks?</h3>
              <p className="text-xs text-slate-300 leading-relaxed">
                Are you sure you want to remove all completed tasks from this list in Google Tasks?
              </p>
            </div>

            <div className="pt-2 flex justify-end gap-2 border-t border-slate-800">
              <button
                type="button"
                onClick={() => setConfirmClearCompleted(false)}
                disabled={isMutating}
                className="px-4 py-2 text-xs text-slate-400 hover:text-white"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmClearCompleted}
                disabled={isMutating}
                className="px-4 py-2 text-xs font-bold bg-amber-500 hover:bg-amber-400 text-slate-950 rounded-xl"
              >
                Confirm Clear
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
