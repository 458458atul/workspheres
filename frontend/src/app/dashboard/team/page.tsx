'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/api';

export default function TeamPage() {
  const router = useRouter();
  const [members, setMembers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState('');
  
  const [email, setEmail] = useState('');
  const [role, setRole] = useState('member');

  useEffect(() => {
    if (!localStorage.getItem('token')) { router.push('/'); return; }
    fetchMembers();
  }, [router]);

  const fetchMembers = async () => {
    try {
      const data = await api.get('/members');
      if (Array.isArray(data)) setMembers(data);
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const handleInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage('Adding...');
    
    const res = await api.post('/members/invite', { email, role });

    if (res.error) {
      setMessage(`Error: ${res.error}`);
    } else {
      setMessage('Member added successfully!');
      setEmail('');
      fetchMembers();
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 text-black">
      <nav className="bg-white shadow-sm px-6 py-4 flex items-center gap-4">
        <button onClick={() => router.push('/dashboard')} className="text-blue-600 hover:underline">
          &larr; Back to Dashboard
        </button>
        <h1 className="text-xl font-bold text-gray-800">Team Members</h1>
      </nav>

      <main className="p-8 max-w-4xl mx-auto">
        <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200 mb-8">
          <h2 className="text-lg font-bold mb-4">Add New Member</h2>
          
          {message && (
            <div className={`p-3 mb-4 rounded text-sm ${message.includes('Error') ? 'bg-red-100 text-red-700' : 'bg-green-100 text-green-700'}`}>
              {message}
            </div>
          )}

          <form onSubmit={handleInvite} className="flex gap-4 items-end">
            <div className="flex-1">
              <label className="block text-sm font-medium text-gray-700 mb-1">Email Address</label>
              <input
                type="email"
                placeholder="user@example.com"
                className="w-full border p-2 rounded"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>
            <div className="w-48">
              <label className="block text-sm font-medium text-gray-700 mb-1">Role</label>
              <select 
                className="w-full border p-2 rounded bg-white"
                value={role}
                onChange={(e) => setRole(e.target.value)}
              >
                <option value="manager">Manager</option>
                <option value="member">Team Member</option>
                <option value="auditor">Auditor</option>
              </select>
            </div>
            <button type="submit" className="bg-blue-600 text-white px-6 py-2 rounded hover:bg-blue-700 h-[42px]">
              Add Member
            </button>
          </form>
        </div>

        <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
          <table className="w-full text-left">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="px-6 py-3 font-semibold text-gray-600">Name</th>
                <th className="px-6 py-3 font-semibold text-gray-600">Email</th>
                <th className="px-6 py-3 font-semibold text-gray-600">Role</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {loading ? (
                <tr><td colSpan={3} className="p-4 text-center">Loading...</td></tr>
              ) : members.map(m => (
                <tr key={m.id}>
                  <td className="px-6 py-4 font-medium">{m.full_name}</td>
                  <td className="px-6 py-4 text-gray-500">{m.email}</td>
                  <td className="px-6 py-4">
                    <span className="bg-blue-100 text-blue-700 px-3 py-1 rounded-full text-xs font-semibold uppercase">
                      {m.role}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </main>
    </div>
  );
}