import { useEffect, useState } from 'react';
import { Navigate, Outlet } from 'react-router-dom';
import { onAuthStateChanged } from 'firebase/auth';
import { auth } from '../../lib/auth';

/** Solo deja pasar con sesión de Firebase. Los permisos de escritura los decide firestore.rules. */
export function RequireAdmin() {
  const [signedIn, setSignedIn] = useState<boolean | null>(null);

  useEffect(() => onAuthStateChanged(auth, (user) => setSignedIn(user !== null)), []);

  if (signedIn === null) {
    return <div className="min-h-screen grid place-items-center text-xs text-gray-500">Comprobando sesión...</div>;
  }
  return signedIn ? <Outlet /> : <Navigate to="/admin" replace />;
}
