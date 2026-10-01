import { getGoogleAccessToken } from './firebase';
import { Medicine } from '../types';

export interface GoogleTaskList {
  id: string;
  title: string;
  updated?: string;
}

export interface GoogleTask {
  id: string;
  title: string;
  notes?: string;
  status: 'needsAction' | 'completed';
  due?: string;
  completed?: string;
  updated?: string;
}

const TASKS_API_BASE = 'https://tasks.googleapis.com/tasks/v1';

/**
 * Fetch all task lists
 */
export async function listGoogleTaskLists(): Promise<GoogleTaskList[]> {
  const token = getGoogleAccessToken();
  if (!token) {
    throw new Error('NOT_AUTHENTICATED');
  }

  const response = await fetch(`${TASKS_API_BASE}/users/@me/lists`, {
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: 'application/json',
    },
  });

  if (!response.ok) {
    if (response.status === 401) throw new Error('TOKEN_EXPIRED');
    const errData = await response.json().catch(() => ({}));
    throw new Error(errData?.error?.message || `Failed to fetch task lists (${response.status})`);
  }

  const data = await response.json();
  return data.items || [];
}

/**
 * Get or create a dedicated "MediBox Medication Reminders" task list
 */
export async function getOrCreateMediBoxTaskList(): Promise<GoogleTaskList> {
  const lists = await listGoogleTaskLists();
  const existing = lists.find(
    (l) => l.title.toLowerCase().includes('medibox') || l.title.toLowerCase().includes('medication')
  );
  if (existing) return existing;

  const token = getGoogleAccessToken();
  const response = await fetch(`${TASKS_API_BASE}/users/@me/lists`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: JSON.stringify({
      title: 'MediBox Medication Reminders',
    }),
  });

  if (!response.ok) {
    // Fall back to default/first list if creation fails
    if (lists.length > 0) return lists[0];
    throw new Error('Failed to create MediBox task list');
  }

  return response.json();
}

/**
 * List tasks in a task list
 */
export async function listGoogleTasks(
  taskListId: string = '@default',
  showCompleted: boolean = true
): Promise<GoogleTask[]> {
  const token = getGoogleAccessToken();
  if (!token) {
    throw new Error('NOT_AUTHENTICATED');
  }

  const url = new URL(`${TASKS_API_BASE}/lists/${encodeURIComponent(taskListId)}/tasks`);
  url.searchParams.set('showCompleted', String(showCompleted));
  url.searchParams.set('showHidden', 'true');
  url.searchParams.set('maxResults', '100');

  const response = await fetch(url.toString(), {
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: 'application/json',
    },
  });

  if (!response.ok) {
    if (response.status === 401) throw new Error('TOKEN_EXPIRED');
    const errData = await response.json().catch(() => ({}));
    throw new Error(errData?.error?.message || `Failed to fetch tasks (${response.status})`);
  }

  const data = await response.json();
  return data.items || [];
}

/**
 * Create a new task in Google Tasks
 */
export async function createGoogleTask(
  taskListId: string = '@default',
  task: {
    title: string;
    notes?: string;
    due?: string; // RFC 3339 timestamp
  }
): Promise<GoogleTask> {
  const token = getGoogleAccessToken();
  if (!token) {
    throw new Error('NOT_AUTHENTICATED');
  }

  const response = await fetch(`${TASKS_API_BASE}/lists/${encodeURIComponent(taskListId)}/tasks`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: JSON.stringify(task),
  });

  if (!response.ok) {
    if (response.status === 401) throw new Error('TOKEN_EXPIRED');
    const errData = await response.json().catch(() => ({}));
    throw new Error(errData?.error?.message || `Failed to create task (${response.status})`);
  }

  return response.json();
}

/**
 * Update task status (e.g. mark completed)
 */
export async function updateGoogleTaskStatus(
  taskListId: string,
  taskId: string,
  status: 'needsAction' | 'completed'
): Promise<GoogleTask> {
  const token = getGoogleAccessToken();
  if (!token) throw new Error('NOT_AUTHENTICATED');

  const response = await fetch(
    `${TASKS_API_BASE}/lists/${encodeURIComponent(taskListId)}/tasks/${encodeURIComponent(taskId)}`,
    {
      method: 'PATCH',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({ status }),
    }
  );

  if (!response.ok) {
    if (response.status === 401) throw new Error('TOKEN_EXPIRED');
    throw new Error(`Failed to update task status (${response.status})`);
  }

  return response.json();
}

/**
 * Delete a task (MUST be preceded by explicit confirmation)
 */
export async function deleteGoogleTask(taskListId: string, taskId: string): Promise<void> {
  const token = getGoogleAccessToken();
  if (!token) throw new Error('NOT_AUTHENTICATED');

  const response = await fetch(
    `${TASKS_API_BASE}/lists/${encodeURIComponent(taskListId)}/tasks/${encodeURIComponent(taskId)}`,
    {
      method: 'DELETE',
      headers: {
        Authorization: `Bearer ${token}`,
      },
    }
  );

  if (!response.ok && response.status !== 404) {
    if (response.status === 401) throw new Error('TOKEN_EXPIRED');
    throw new Error(`Failed to delete task (${response.status})`);
  }
}

/**
 * Clear all completed tasks from list (MUST be preceded by explicit confirmation)
 */
export async function clearCompletedGoogleTasks(taskListId: string): Promise<void> {
  const token = getGoogleAccessToken();
  if (!token) throw new Error('NOT_AUTHENTICATED');

  const response = await fetch(`${TASKS_API_BASE}/lists/${encodeURIComponent(taskListId)}/clear`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  if (!response.ok) {
    if (response.status === 401) throw new Error('TOKEN_EXPIRED');
    throw new Error(`Failed to clear completed tasks (${response.status})`);
  }
}

/**
 * Sync active medications to Google Tasks
 */
export async function syncMedicationsToGoogleTasks(
  medicines: Medicine[],
  taskListId?: string
): Promise<number> {
  const targetList = taskListId ? { id: taskListId } : await getOrCreateMediBoxTaskList();
  let count = 0;
  const today = new Date().toISOString().split('T')[0];

  for (const med of medicines) {
    for (const time of med.times) {
      const dueTimestamp = new Date(`${today}T${time}:00Z`).toISOString();
      await createGoogleTask(targetList.id, {
        title: `💊 Take ${med.name} ${med.strength} (${time})`,
        notes: `Dose: ${med.dose} | Instructions: ${med.instructions} | Slot: ${med.compartment ? `Compartment #${med.compartment}` : 'Manual'} | Current Stock: ${med.current_stock}`,
        due: dueTimestamp,
      });
      count++;
    }
  }

  return count;
}
