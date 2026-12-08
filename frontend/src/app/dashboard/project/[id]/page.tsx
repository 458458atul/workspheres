'use client';

import { useEffect, useState, Suspense } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { api } from '@/lib/api';

function ProjectDetailContent() {
  const params = useParams();
  const router = useRouter();
  const projectId = params.id as string;

  const [tasks, setTasks] = useState<any[]>([]);
  const [analytics, setAnalytics] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  
  const [isAdding, setIsAdding] = useState(false);
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [newTaskDesc, setNewTaskDesc] = useState('');
  const [message, setMessage] = useState('');

  useEffect(() => {
    if (!localStorage.getItem('token')) { router.push('/'); return; }
    fetchTasksAndAnalytics();
  }, [projectId, router]);

  const fetchTasksAndAnalytics = async () => {
    try {
      setLoading(true);
      const taskData = await api.get(`/tasks/project/${projectId}`);
      if (Array.isArray(taskData)) setTasks(taskData);

      // Fetch from Python service via Node.js
      const analyticsData = await api.get(`/analytics/project/${projectId}`);
      if (!analyticsData.error) {
        setAnalytics(analyticsData);
      }
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateTask = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage('Creating...');
    
    const res = await api.post(`/tasks/project/${projectId}`, {
      title: newTaskTitle,
      description: newTaskDesc
    });

    if (res.error) {
      setMessage(`Error: ${res.error}`);
    } else {
      setMessage('Task created successfully!');
      setNewTaskTitle('');
      setNewTaskDesc('');
      setIsAdding(false);
      fetchTasksAndAnalytics(); // Refresh board and analytics
    }
  };

  const moveTask = async (taskId: string, newStatus: string) => {
    setTasks(tasks.map(t => t.id === taskId ? { ...t, status: newStatus } : t));
    await api.patch(`/tasks/${taskId}/status`, { status: newStatus });
    fetchTasksAndAnalytics(); // Refresh analytics
  };

  const columns = [
    { id: 'todo', title: 'To Do', color: 'bg-gray-100' },
    { id: 'in_progress', title: 'In Progress', color: 'bg-blue-50' },
    { id: 'review', title: 'Review', color: 'bg-yellow-50' },
    { id: 'done', title: 'Done', color: 'bg-green-50' },
  ];

  return (
    <div className="min-h-screen bg-gray-50 text-black flex flex-col">
      <nav className="bg-white shadow-sm px-6 py-4 flex justify-between items-center shrink-0">
        <div className="flex items-center gap-4">
          <button onClick={() => router.push('/dashboard')} className="text-blue-600 hover:underline">
            &larr; Back to Dashboard
          </button>
          <h1 className="text-xl font-bold text-gray-800">Project Board</h1>
        </div>
        <button 
          onClick={() => setIsAdding(!isAdding)}
          className="bg-blue-600 text-white px-5 py-2 rounded hover:bg-blue-700 font-medium"
        >
          {isAdding ? 'Cancel' : '+ New Task'}
        </button>
      </nav>

      <main className="p-6 flex-1 overflow-x-auto">
        
        {/* ANALYTICS PANEL */}
        {analytics && (
          <div className="bg-white p-4 mb-6 rounded-lg shadow-sm border border-gray-200 flex justify-between items-center">
            <h3 className="font-bold text-gray-700">Project Health (from Python Service)</h3>
            <div className="flex gap-6 text-sm">
              <span className="text-gray-500">Total Tasks: <strong className="text-black">{analytics.total_tasks}</strong></span>
              <span className="text-green-600">Completed: <strong>{analytics.completed_tasks}</strong></span>
              <span className="text-orange-500">Pending: <strong>{analytics.pending_tasks}</strong></span>
              <span className={`px-2 py-1 rounded font-bold ${analytics.status === 'healthy' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                {analytics.completion_rate}% Complete
              </span>
            </div>
          </div>
        )}

        {message && (
          <div className={`p-3 mb-6 rounded text-sm ${message.includes('Error') ? 'bg-red-100 text-red-700' : 'bg-green-100 text-green-700'}`}>
            {message}
          </div>
        )}

        {isAdding && (
          <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200 mb-6 max-w-2xl mx-auto">
            <h3 className="text-lg font-semibold mb-4">Create New Task</h3>
            <form onSubmit={handleCreateTask} className="space-y-4">
              <input
                type="text"
                placeholder="Task Title"
                className="w-full border p-2 rounded"
                value={newTaskTitle}
                onChange={(e) => setNewTaskTitle(e.target.value)}
                required
              />
              <textarea
                placeholder="Task Description"
                className="w-full border p-2 rounded"
                value={newTaskDesc}
                onChange={(e) => setNewTaskDesc(e.target.value)}
              />
              <button type="submit" className="bg-blue-600 text-white px-6 py-2 rounded hover:bg-blue-700">
                Create Task
              </button>
            </form>
          </div>
        )}

        {loading ? (
          <p className="text-center mt-10">Loading board...</p>
        ) : (
          <div className="flex gap-6 items-start h-full">
            {columns.map(col => (
              <div key={col.id} className={`w-80 shrink-0 rounded-lg p-4 ${col.color}`}>
                <h3 className="font-bold text-gray-700 mb-4 flex justify-between items-center">
                  {col.title}
                  <span className="bg-white text-xs px-2 py-1 rounded shadow-sm">
                    {tasks.filter(t => t.status === col.id).length}
                  </span>
                </h3>
                
                <div className="space-y-3 min-h-[200px]">
                  {tasks.filter(t => t.status === col.id).map(task => (
                    <div key={task.id} className="bg-white p-4 rounded shadow-sm border border-gray-200">
                      <h4 className="font-semibold text-gray-800">{task.title}</h4>
                      <p className="text-gray-500 text-sm mt-1 mb-3">{task.description}</p>
                      
                      <select 
                        className="text-xs border border-gray-300 rounded p-1 w-full bg-gray-50 cursor-pointer"
                        value={task.status}
                        onChange={(e) => moveTask(task.id, e.target.value)}
                      >
                        <option value="todo">To Do</option>
                        <option value="in_progress">In Progress</option>
                        <option value="review">Review</option>
                        <option value="done">Done</option>
                      </select>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}

export default function ProjectDetail() {
  return (
    <Suspense fallback={<div className="p-8 text-center">Loading project details...</div>}>
      <ProjectDetailContent />
    </Suspense>
  );
}