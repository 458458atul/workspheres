'use client';

import { useState } from 'react';
import { api } from '@/lib/api';

export default function AuthPage() {
  const [isLogin, setIsLogin] = useState(true);
  const [formData, setFormData] = useState({
    email: '',
    password: '',
    fullName: '',
    orgName: ''
  });
  const [message, setMessage] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage('Loading...');
    
    const endpoint = isLogin ? '/auth/login' : '/auth/register';
    const res = await api.post(endpoint, formData);

    if (res.error) {
      setMessage(`Error: ${res.error}`);
    } else {
      setMessage(`Success: ${res.message}`);
      if (isLogin) {
        localStorage.setItem('token', res.accessToken);
        setMessage('Login successful! Redirecting to dashboard...');
        
        // 1 second baad dashboard par redirect karega
        setTimeout(() => {
          window.location.href = '/dashboard';
        }, 1000);
      } else {
        setIsLogin(true);
        setMessage('Registration successful! Please login.');
      }
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-100 text-black">
      <div className="bg-white p-8 rounded shadow-md w-96">
        <h1 className="text-2xl font-bold mb-6 text-center">
          {isLogin ? 'Login to WorkSphere' : 'Register Organization'}
        </h1>
        
        {message && (
          <div className={`p-3 mb-4 rounded text-sm ${message.includes('Error') ? 'bg-red-100 text-red-700' : 'bg-green-100 text-green-700'}`}>
            {message}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {!isLogin && (
            <>
              <input
                type="text"
                placeholder="Full Name"
                className="w-full border p-2 rounded"
                value={formData.fullName}
                onChange={(e) => setFormData({...formData, fullName: e.target.value})}
                required
              />
              <input
                type="text"
                placeholder="Organization Name"
                className="w-full border p-2 rounded"
                value={formData.orgName}
                onChange={(e) => setFormData({...formData, orgName: e.target.value})}
                required
              />
            </>
          )}
          
          <input
            type="email"
            placeholder="Email"
            className="w-full border p-2 rounded"
            value={formData.email}
            onChange={(e) => setFormData({...formData, email: e.target.value})}
            required
          />
          
          <input
            type="password"
            placeholder="Password"
            className="w-full border p-2 rounded"
            value={formData.password}
            onChange={(e) => setFormData({...formData, password: e.target.value})}
            required
          />

          <button type="submit" className="w-full bg-blue-600 text-white p-2 rounded hover:bg-blue-700">
            {isLogin ? 'Login' : 'Register'}
          </button>
        </form>

        <p className="mt-4 text-center text-sm">
          {isLogin ? "Don't have an account? " : "Already have an account? "}
          <button onClick={() => setIsLogin(!isLogin)} className="text-blue-600 font-semibold">
            {isLogin ? 'Register' : 'Login'}
          </button>
        </p>
      </div>
    </div>
  );
}