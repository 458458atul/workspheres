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
  
  // Add Task state
  const [isAdding, setIsAdding] = useState(false);
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [newTaskDesc, setNewTaskDesc] = useState('');
  
  // Edit Task state (For Conflict)
  const [editingTask, setEditingTask] = useState<any>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editDesc, setEditDesc] = useState('');

  const [message, setMessage] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  // AI Chat State
  const [chatMessage, setChatMessage] = useState('');
  const [chatHistory, setChatHistory] = useState<{role: string, text: string}[]>([]);
  const [isChatLoading, setIsChatLoading] = useState(false);

  useEffect(() => {
    if (!localStorage.getItem('token')) { router.push('/'); return; }
    fetchTasksAndAnalytics();
  }, [projectId, router]);

  const fetchTasksAndAnalytics = async () => {
    try {
      setLoading(true);
      const taskData = await api.get(`/tasks/project/${projectId}`);
      if (Array.isArray(taskData)) setTasks(taskData);

      const analyticsData = await api.get(`/analytics/project/${projectId}`);
      if (!analyticsData.error) setAnalytics(analyticsData);
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateTask = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage('');
    setErrorMsg('');
    
    const res = await api.post(`/tasks/project/${projectId}`, {
      title: newTaskTitle,
      description: newTaskDesc
    });

    if (res.error) setErrorMsg(res.error);
    else {
      setMessage('Task created successfully!');
      setNewTaskTitle('');
      setNewTaskDesc('');
      setIsAdding(false);
      fetchTasksAndAnalytics();
    }
  };

  const handleUpdateTask = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage('');
    setErrorMsg('');

    const res = await api.put(`/tasks/${editingTask.id}`, {
      title: editTitle,
      description: editDesc,
      version: editingTask.version // Send current version to check
    });

    if (res.error) {
      setErrorMsg(res.error);
      if (res.error.includes('Conflict')) {
        // Conflict hua, user ko refresh karne bolna
        setTimeout(() => {
          setEditingTask(null);
          fetchTasksAndAnalytics();
        }, 3000);
      }
    } else {
      setMessage('Task updated successfully!');
      setEditingTask(null);
      fetchTasksAndAnalytics();
    }
  };

  const moveTask = async (taskId: string, newStatus: string) => {
    setTasks(tasks.map(t => t.id === taskId ? { ...t, status: newStatus } : t));
    await api.patch(`/tasks/${taskId}/status`, { status: newStatus });
    fetchTasksAndAnalytics();
  };

  const openEditModal = (task: any) => {
    setEditingTask(task);
    setEditTitle(task.title);
    setEditDesc(task.description);
    setErrorMsg('');
    setMessage('');
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatMessage.trim()) return;

    const userMsg = chatMessage;
    setChatHistory(prev => [...prev, { role: 'user', text: userMsg }]);
    setChatMessage('');
    setIsChatLoading(true);

    const res = await api.post('/ai/chat', { message: userMsg, projectId });
    
    if (res.reply) setChatHistory(prev => [...prev, { role: 'ai', text: res.reply }]);
    else setChatHistory(prev => [...prev, { role: 'ai', text: 'Error: Could not get response from AI.' }]);
    
    setIsChatLoading(false);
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
          onClick={() => { setIsAdding(!isAdding); setEditingTask(null); }}
          className="bg-blue-600 text-white px-5 py-2 rounded hover:bg-blue-700 font-medium"
        >
          {isAdding ? 'Cancel' : '+ New Task'}
        </button>
      </nav>

      <div className="flex flex-1 overflow-hidden">
        <main className="flex-1 p-6 overflow-x-auto">
          {analytics && (
            <div className="bg-white p-4 mb-6 rounded-lg shadow-sm border border-gray-200 flex justify-between items-center">
              <h3 className="font-bold text-gray-700">Project Health</h3>
              <div className="flex gap-6 text-sm">
                <span className="text-gray-500">Total: <strong className="text-black">{analytics.total_tasks}</strong></span>
                <span className="text-green-600">Done: <strong>{analytics.completed_tasks}</strong></span>
                <span className="text-orange-500">Pending: <strong>{analytics.pending_tasks}</strong></span>
                <span className={`px-2 py-1 rounded font-bold ${analytics.status === 'healthy' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                  {analytics.completion_rate}% Complete
                </span>
              </div>
            </div>
          )}

          {(message || errorMsg) && (
            <div className={`p-3 mb-6 rounded text-sm ${errorMsg ? 'bg-red-100 text-red-700' : 'bg-green-100 text-green-700'}`}>
              {errorMsg || message}
            </div>
          )}

          {/* ADD TASK FORM */}
          {isAdding && (
            <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200 mb-6 max-w-2xl">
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

          {/* EDIT TASK FORM (CONFLICT TESTING) */}
          {editingTask && (
            <div className="bg-white p-6 rounded-lg shadow-sm border border-blue-300 mb-6 max-w-2xl">
              <h3 className="text-lg font-semibold mb-4">Edit Task (Version: {editingTask.version})</h3>
              <form onSubmit={handleUpdateTask} className="space-y-4">
                <input
                  type="text"
                  placeholder="Task Title"
                  className="w-full border p-2 rounded"
                  value={editTitle}
                  onChange={(e) => setEditTitle(e.target.value)}
                  required
                />
                <textarea
                  placeholder="Task Description"
                  className="w-full border p-2 rounded"
                  value={editDesc}
                  onChange={(e) => setEditDesc(e.target.value)}
                />
                <div className="flex gap-4">
                  <button type="submit" className="bg-green-600 text-white px-6 py-2 rounded hover:bg-green-700">
                    Save Changes
                  </button>
                  <button type="button" onClick={() => setEditingTask(null)} className="bg-gray-200 text-gray-800 px-6 py-2 rounded hover:bg-gray-300">
                    Cancel
                  </button>
                </div>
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
                      <div key={task.id} className="bg-white p-4 rounded shadow-sm border border-gray-200 group">
                        <h4 className="font-semibold text-gray-800">{task.title}</h4>
                        <p className="text-gray-500 text-sm mt-1 mb-3">{task.description}</p>
                        <p className="text-xs text-gray-400 mb-2">Version: {task.version}</p>
                        
                        <div className="flex justify-between items-center gap-2">
                          <select 
                            className="text-xs border border-gray-300 rounded p-1 flex-1 bg-gray-50 cursor-pointer"
                            value={task.status}
                            onChange={(e) => moveTask(task.id, e.target.value)}
                          >
                            <option value="todo">To Do</option>
                            <option value="in_progress">In Progress</option>
                            <option value="review">Review</option>
                            <option value="done">Done</option>
                          </select>
                          <button 
                            onClick={() => openEditModal(task)}
                            className="text-xs text-blue-600 hover:underline font-medium"
                          >
                            Edit
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </main>

        {/* AI CHATBOT SIDEBAR */}
        <aside className="w-96 bg-white border-l border-gray-200 flex flex-col shrink-0">
          <div className="p-4 border-b border-gray-200 bg-gray-50">
            <h2 className="font-bold text-lg">✨ AI Assistant</h2>
            <p className="text-xs text-gray-500">Ask about this project's tasks</p>
          </div>

          <div className="flex-1 p-4 overflow-y-auto space-y-4">
            {chatHistory.length === 0 && (
              <div className="text-center text-gray-400 mt-10 text-sm">
                Try asking: <br/> "What are the pending tasks?"<br/>"Summarize the project."
              </div>
            )}
            {chatHistory.map((msg, i) => (
              <div key={i} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                <div className={`max-w-[80%] p-3 rounded-lg text-sm ${msg.role === 'user' ? 'bg-blue-600 text-white' : 'bg-gray-100 text-gray-800'}`}>
                  {msg.text}
                </div>
              </div>
            ))}
            {isChatLoading && (
              <div className="flex justify-start">
                <div className="bg-gray-100 text-gray-500 p-3 rounded-lg text-sm animate-pulse">
                  AI is thinking...
                </div>
              </div>
            )}
          </div>

          <div className="p-4 border-t border-gray-200">
            <form onSubmit={handleSendMessage} className="flex gap-2">
              <input
                type="text"
                placeholder="Ask AI..."
                className="flex-1 border p-2 rounded text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                value={chatMessage}
                onChange={(e) => setChatMessage(e.target.value)}
                disabled={isChatLoading}
              />
              <button 
                type="submit" 
                className="bg-blue-600 text-white px-4 py-2 rounded text-sm hover:bg-blue-700 disabled:bg-gray-400"
                disabled={isChatLoading}
              >
                Send
              </button>
            </form>
          </div>
        </aside>
      </div>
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