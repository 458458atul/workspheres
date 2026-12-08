'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/api';

export default function Dashboard() {
  const router = useRouter();
  const [projects, setProjects] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  
  // Form state
  const [isAdding, setIsAdding] = useState(false);
  const [newProjectName, setNewProjectName] = useState('');
  const [newProjectDesc, setNewProjectDesc] = useState('');
  const [message, setMessage] = useState('');

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (!token) {
      router.push('/');
      return;
    }
    fetchProjects();
  }, [router]);

  const fetchProjects = async () => {
    try {
      setLoading(true);
      const data = await api.get('/projects');
      if (Array.isArray(data)) {
        setProjects(data);
      }
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateProject = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage('Creating...');
    
    const res = await api.post('/projects', {
      name: newProjectName,
      description: newProjectDesc
    });

    if (res.error) {
      setMessage(`Error: ${res.error}`);
    } else {
      setMessage('Project created successfully!');
      setNewProjectName('');
      setNewProjectDesc('');
      setIsAdding(false);
      fetchProjects(); // Refresh list
      setTimeout(() => setMessage(''), 3000);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    router.push('/');
  };

  return (
    <div className="min-h-screen bg-gray-50 text-black">
      <nav className="bg-white shadow-sm px-6 py-4 flex justify-between items-center">
        <h1 className="text-xl font-bold text-blue-600">WorkSphere</h1>
        <div className="flex items-center gap-4">
          <span className="text-sm font-medium">Logged In User</span>
          
          {/* TEAM BUTTON YAHAN HAI */}
          <button 
            onClick={() => router.push('/dashboard/team')}
            className="bg-gray-100 text-gray-700 px-4 py-1.5 rounded text-sm hover:bg-gray-200 font-medium"
          >
            Team
          </button>

          <button 
            onClick={handleLogout}
            className="bg-red-500 text-white px-4 py-1.5 rounded text-sm hover:bg-red-600"
          >
            Logout
          </button>
        </div>
      </nav>

      <main className="p-8 max-w-7xl mx-auto">
        <div className="flex justify-between items-center mb-8">
          <div>
            <h2 className="text-3xl font-bold text-gray-800">Projects</h2>
            <p className="text-gray-500 mt-1">Manage your organization's projects</p>
          </div>
          <button 
            onClick={() => setIsAdding(!isAdding)}
            className="bg-blue-600 text-white px-5 py-2 rounded hover:bg-blue-700 font-medium"
          >
            {isAdding ? 'Cancel' : '+ New Project'}
          </button>
        </div>

        {message && (
          <div className={`p-3 mb-6 rounded text-sm ${message.includes('Error') ? 'bg-red-100 text-red-700' : 'bg-green-100 text-green-700'}`}>
            {message}
          </div>
        )}

        {/* Add Project Form */}
        {isAdding && (
          <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200 mb-8">
            <h3 className="text-lg font-semibold mb-4">Create New Project</h3>
            <form onSubmit={handleCreateProject} className="space-y-4">
              <input
                type="text"
                placeholder="Project Name"
                className="w-full border p-2 rounded"
                value={newProjectName}
                onChange={(e) => setNewProjectName(e.target.value)}
                required
              />
              <textarea
                placeholder="Project Description (Optional)"
                className="w-full border p-2 rounded"
                value={newProjectDesc}
                onChange={(e) => setNewProjectDesc(e.target.value)}
              />
              <button type="submit" className="bg-blue-600 text-white px-6 py-2 rounded hover:bg-blue-700">
                Create Project
              </button>
            </form>
          </div>
        )}

        {/* Projects List */}
        {loading ? (
          <p>Loading projects...</p>
        ) : projects.length === 0 ? (
          <div className="text-center py-12 bg-white rounded-lg border border-gray-200">
            <h3 className="text-lg font-medium text-gray-600">No projects yet</h3>
            <p className="text-gray-400 mt-2">Click "+ New Project" to get started.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {projects.map((project) => (
              <div 
                key={project.id} 
                onClick={() => router.push(`/dashboard/project/${project.id}`)}
                className="bg-white p-6 rounded-lg shadow-sm border border-gray-100 hover:shadow-md cursor-pointer transition"
              >
                <h3 className="font-bold text-lg text-gray-800">{project.name}</h3>
                <p className="text-gray-500 mt-2 text-sm line-clamp-2">{project.description || 'No description'}</p>
                <div className="mt-4 pt-4 border-t border-gray-100 text-xs text-gray-400">
                  Created: {new Date(project.created_at).toLocaleDateString()}
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}