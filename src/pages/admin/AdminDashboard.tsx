import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Trash2, Home as HomeIcon, LogOut } from 'lucide-react';
import { deleteDoc, doc } from 'firebase/firestore';
import { signOut } from 'firebase/auth';
import { auth } from '../../lib/auth';
import { db } from '../../lib/firebase';
import { fetchPanelProperties } from '../../services/propertyService';
import { mockProperties } from '../../data/mockProperties';
import type { Property } from '../../types';

export function AdminDashboard() {
  const [panelProperties, setPanelProperties] = useState<Property[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let isMounted = true;
    fetchPanelProperties()
      .then((data) => {
        if (isMounted) setPanelProperties(data);
      })
      .catch(() => {
        if (isMounted) setError('No se pudieron cargar las casas creadas en el panel.');
      })
      .finally(() => {
        if (isMounted) setLoading(false);
      });
    return () => {
      isMounted = false;
    };
  }, []);

  const handleDelete = async (id: string, title: string) => {
    if (!confirm(`¿Seguro que deseas eliminar la propiedad "${title}"?`)) return;
    setError('');
    try {
      await deleteDoc(doc(db, 'properties', id));
      setPanelProperties((prev) => prev.filter((p) => p.id !== id));
    } catch {
      setError('No se pudo eliminar. Comprueba que tu cuenta es la del administrador.');
    }
  };

  const panelIds = new Set(panelProperties.map((p) => p.id));
  const properties = [...panelProperties, ...mockProperties.toReversed()];

  return (
    <div className="min-h-screen bg-gray-100 text-gray-900">
      <header className="bg-[#0A0A0A] text-white border-b border-[#C9A961]/30 sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="font-serif text-xl font-bold text-[#C9A961]">Marianne Houses</span>
            <span className="text-[10px] bg-gray-800 text-gray-300 px-2 py-0.5 rounded border border-gray-700">PANEL ADMIN</span>
          </div>
          <div className="flex items-center gap-4">
            <Link to="/" target="_blank" className="text-xs text-gray-300 hover:text-[#C9A961] flex items-center gap-1">
              <HomeIcon className="w-4 h-4" /> Ver Web
            </Link>
            <button onClick={() => signOut(auth)} className="text-xs bg-red-950/80 hover:bg-red-900 text-red-200 px-3 py-1.5 rounded flex items-center gap-1">
              <LogOut className="w-3.5 h-3.5" /> Salir
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-6 py-8">
        {error && (
          <p role="alert" className="mb-6 p-4 bg-red-50 border border-red-200 text-red-800 rounded-xl text-xs font-semibold">
            {error}
          </p>
        )}

        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-8">
          <div>
            <h1 className="text-2xl font-bold text-gray-900 font-serif">Catálogo de Propiedades</h1>
            <p className="text-xs text-gray-500">{properties.length} propiedades: {mockProperties.length} del catálogo y {panelProperties.length} creadas en el panel</p>
          </div>

          <div className="flex items-center gap-3">
            <Link
              to="/admin/nueva"
              className="h-10 px-5 bg-gradient-to-r from-[#D4AF37] to-[#C9A961] text-black font-extrabold text-xs uppercase tracking-wider rounded-lg flex items-center gap-2 shadow hover:opacity-90 transition-opacity"
            >
              <Plus className="w-4 h-4" /> Nueva Propiedad
            </Link>
          </div>
        </div>

        {loading ? (
          <div className="bg-white p-8 text-center rounded-xl text-xs text-gray-500">Cargando propiedades...</div>
        ) : (
          <div className="bg-white rounded-xl shadow border border-gray-200 overflow-hidden">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-gray-50 border-b border-gray-200 text-[11px] font-bold uppercase text-gray-500">
                  <th className="py-3 px-4">Propiedad</th>
                  <th className="py-3 px-4">Operación / Zona</th>
                  <th className="py-3 px-4">Precio</th>
                  <th className="py-3 px-4 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 text-xs">
                {properties.map((p) => (
                  <tr key={p.id} className="hover:bg-gray-50">
                    <td className="py-3 px-4 flex items-center gap-3">
                      <img 
                        src={p.images?.[0] || 'https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?w=200'} 
                        alt={p.title} 
                        className="w-12 h-10 object-cover rounded bg-gray-100" 
                      />
                      <span className="font-bold text-gray-900">{p.title}</span>
                    </td>
                    <td className="py-3 px-4">
                      <span className="font-semibold text-gray-800">{p.operation}</span> • {p.zone}
                    </td>
                    <td className="py-3 px-4 font-bold text-gray-900">
                      {p.hidePrice || !p.price ? 'Consultar' : `$${p.price.toLocaleString()}`}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <div className="flex justify-end gap-2">
                        {panelIds.has(p.id) ? (
                          <button
                            onClick={() => handleDelete(p.id, p.title)}
                            className="p-2 text-red-600 hover:bg-red-50 rounded"
                            title="Eliminar"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        ) : (
                          <span className="text-gray-400" title="Se cambia en el código o con el bot">Catálogo</span>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </main>
    </div>
  );
}