import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { FirebaseError } from 'firebase/app';
import { onAuthStateChanged, signInWithEmailAndPassword } from 'firebase/auth';
import { auth } from '../../lib/auth';

function loginError(error: unknown) {
  const code = error instanceof FirebaseError ? error.code : '';
  if (code === 'auth/too-many-requests') return 'Demasiados intentos. Espera unos minutos.';
  if (code === 'auth/network-request-failed') return 'No hay conexión con Firebase. Prueba con la VPN.';
  if (code === 'auth/operation-not-allowed' || code === 'auth/configuration-not-found') {
    return 'Falta activar el acceso por correo y contraseña en Firebase.';
  }
  return 'Correo o contraseña incorrectos.';
}

export function AdminLogin() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  // También cubre a quien ya tenía la sesión abierta
  useEffect(
    () => onAuthStateChanged(auth, (user) => {
      if (user) navigate('/admin/dashboard', { replace: true });
    }),
    [navigate],
  );

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await signInWithEmailAndPassword(auth, email.trim(), password);
    } catch (err) {
      setError(loginError(err));
      setPassword('');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0A0A0A] flex items-center justify-center px-4">
      <div className="max-w-md w-full bg-white p-8 rounded-2xl shadow-2xl space-y-6">
        <div className="text-center">
          <div className="w-12 h-12 border border-[#C9A961] flex items-center justify-center rounded mx-auto mb-3">
            <span className="font-serif text-2xl font-bold text-[#C9A961]">M</span>
          </div>
          <h1 className="font-serif text-xl font-bold text-gray-900">Portal Administrativo</h1>
          <p className="text-xs text-gray-500 uppercase tracking-widest mt-1">Marianne Houses</p>
        </div>

        <form onSubmit={handleLogin} className="space-y-4">
          <div>
            <label htmlFor="admin-email" className="block text-xs font-bold uppercase text-gray-700 mb-1">Correo</label>
            <input
              id="admin-email"
              type="email"
              required
              autoComplete="username"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full h-11 px-3 bg-gray-50 border border-gray-200 rounded-lg text-sm focus:outline-none focus:border-[#C9A961]"
            />
          </div>

          <div>
            <label htmlFor="admin-password" className="block text-xs font-bold uppercase text-gray-700 mb-1">Contraseña</label>
            <input
              id="admin-password"
              type="password"
              required
              autoComplete="current-password"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full h-11 px-3 bg-gray-50 border border-gray-200 rounded-lg text-sm focus:outline-none focus:border-[#C9A961]"
            />
          </div>

          {error && <p role="alert" className="text-xs text-red-600">{error}</p>}

          <button
            type="submit"
            disabled={loading}
            className="w-full h-11 bg-gradient-to-r from-[#D4AF37] to-[#C9A961] text-black font-extrabold text-xs uppercase tracking-wider rounded-lg shadow"
          >
            INGRESAR AL PANEL
          </button>
        </form>
      </div>
    </div>
  );
}