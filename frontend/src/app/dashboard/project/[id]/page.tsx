'use client';

import { useEffect, useState, Suspense } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { api } from '@/lib/api';

// 1. Actual Component jo data fetch karega
function ProjectDetailContent() {
  const params = useParams();
  const router = useRouter();
  const projectId = params.id as string;

  const [tasks, setTasks] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  
  const [isAdding, setIsAdding] = useState(false);
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [newTaskDesc, setNewTaskDesc] = useState('');
  const [message, setMessage] = useState('');

  useEffect(() => {
    if (!localStorage.getItem('token')) { router.push('/'); return; }
    fetchTasks();
  }, [projectId, router]);

  const fetchTasks = async () => {
    try {
      setLoading(true);
      const data = await api.get(`/tasks/project/${projectId}`);
      if (Array.isArray(data)) setTasks(data);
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
      fetchTasks();
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 text-black">
      <nav className="bg-white shadow-sm px-6 py-4 flex justify-between items-center">
        <div className="flex items-center gap-4">
          <button onClick={() => router.push('/dashboard')} className="text-blue-600 hover:underline">
            &larr; Back to Dashboard
          </button>
          <h1 className="text-xl font-bold text-gray-800">Project Tasks</h1>
        </div>
      </nav>

      <main className="p-8 max-w-5xl mx-auto">
        <div className="flex justify-between items-center mb-8">
          <h2 className="text-2xl font-bold text-gray-800">Tasks</h2>
          <button 
            onClick={() => setIsAdding(!isAdding)}
            className="bg-blue-600 text-white px-5 py-2 rounded hover:bg-blue-700 font-medium"
          >
            {isAdding ? 'Cancel' : '+ New Task'}
          </button>
        </div>

        {message && (
          <div className={`p-3 mb-6 rounded text-sm ${message.includes('Error') ? 'bg-red-100 text-red-700' : 'bg-green-100 text-green-700'}`}>
            {message}
          </div>
        )}

        {isAdding && (
          <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200 mb-8">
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
          <p>Loading tasks...</p>
        ) : tasks.length === 0 ? (
          <div className="text-center py-12 bg-white rounded-lg border border-gray-200">
            <h3 className="text-lg font-medium text-gray-600">No tasks yet</h3>
            <p className="text-gray-400 mt-2">Click "+ New Task" to get started.</p>
          </div>
        ) : (
          <div className="space-y-3">
            {tasks.map((task) => (
              <div key={task.id} className="bg-white p-4 rounded-lg shadow-sm border border-gray-100 flex justify-between items-center">
                <div>
                  <h3 className="font-bold text-gray-800">{task.title}</h3>
                  <p className="text-gray-500 text-sm">{task.description}</p>
                </div>
                <div>
                  <span className="text-xs font-semibold bg-blue-100 text-blue-700 px-3 py-1 rounded-full">
                    {task.status}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}

// 2. Main Page component jo Suspense wrap karega (Next.js 16 requirement)
export default function ProjectDetail() {
  return (
    <Suspense fallback={<div className="p-8 text-center">Loading project details...</div>}>
      <ProjectDetailContent />
    </Suspense>
  );
}