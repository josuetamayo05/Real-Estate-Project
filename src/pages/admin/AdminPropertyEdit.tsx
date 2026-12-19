import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { doc, setDoc } from 'firebase/firestore';
import { db } from '../../lib/firebase';
import { ALL_HAVANA_ZONES } from '../../data/zones';
import type { Operation, Property } from '../../types';
import { ArrowLeft, Save } from 'lucide-react';

export function AdminPropertyEdit() {
  const navigate = useNavigate();
  const [saving, setSaving] = useState(false);

  const [title, setTitle] = useState('');
  const [operation, setOperation] = useState<Operation>('Venta');
  const [zone, setZone] = useState('Miramar');
  const [price, setPrice] = useState('');
  const [bedrooms, setBedrooms] = useState('');
  const [bathrooms, setBathrooms] = useState('');
  const [area, setArea] = useState('');
  const [parking, setParking] = useState('');
  const [description, setDescription] = useState('');
  const [features, setFeatures] = useState('');
  const [imageUrl, setImageUrl] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return alert('El título es requerido');

    setSaving(true);
    try {
      const id = Date.now().toString();
      const base = title
        .normalize('NFD')
        .replace(/\p{M}/gu, '')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)+/g, '');
      const slug = `${base}-${id.slice(-5)}`; // el sufijo evita links repetidos

      const newProperty: Property = {
        id,
        title: title.trim(),
        slug,
        operation,
        zone,
        price: Number(price),
        hidePrice: !Number(price),
        currency: 'USD',
        bedrooms: Number(bedrooms),
        bathrooms: Number(bathrooms),
        area: Number(area),
        parking: Number(parking),
        propertyType: 'Casa',
        description,
        features: features.split('\n').map((f) => f.trim()).filter(Boolean),
        images: [imageUrl.trim()],
        featured: false,
        sold: false,
        whatsapp: '5352365254',
      };

      await setDoc(doc(db, 'properties', id), newProperty);
      alert('Propiedad creada correctamente!');
      navigate('/admin/dashboard');
    } catch {
      alert('No se pudo guardar. Comprueba que tu cuenta es la del administrador.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-100 text-gray-900 pb-12">
      <header className="bg-[#0A0A0A] text-white border-b border-[#C9A961]/30 sticky top-0 z-30">
        <div className="max-w-4xl mx-auto px-6 h-16 flex items-center justify-between">
          <Link to="/admin/dashboard" className="text-xs text-gray-300 hover:text-[#C9A961] flex items-center gap-1">
            <ArrowLeft className="w-4 h-4" /> Volver al panel
          </Link>
          <span className="font-serif text-lg font-bold text-[#C9A961]">Nueva Propiedad</span>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-6 mt-8">
        <form onSubmit={handleSubmit} className="bg-white p-8 rounded-xl shadow border border-gray-200 space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="md:col-span-2">
              <label className="block text-xs font-bold uppercase text-gray-700 mb-1">Título de la propiedad *</label>
              <input type="text" required value={title} onChange={(e) => setTitle(e.target.value)} className="w-full h-10 px-3 bg-gray-50 border rounded text-xs focus:outline-none focus:border-[#C9A961]" placeholder="Ej. Mansión Exclusiva en Kohly" />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase text-gray-700 mb-1">Operación</label>
              <select value={operation} onChange={(e) => setOperation(e.target.value as Operation)} className="w-full h-10 px-3 bg-gray-50 border rounded text-xs">
                <option value="Venta">Venta</option>
                <option value="Renta">Renta</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase text-gray-700 mb-1">Zona</label>
              <select value={zone} onChange={(e) => setZone(e.target.value)} className="w-full h-10 px-3 bg-gray-50 border rounded text-xs">
                {ALL_HAVANA_ZONES.map((z) => (
                  <option key={z} value={z}>{z}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase text-gray-700 mb-1">Precio (USD)</label>
              <input type="number" min="0" placeholder="Vacío = Consultar Precio" value={price} onChange={(e) => setPrice(e.target.value)} className="w-full h-10 px-3 bg-gray-50 border rounded text-xs" />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase text-gray-700 mb-1">URL de la foto de portada *</label>
              <input type="url" required pattern="https://.*" value={imageUrl} onChange={(e) => setImageUrl(e.target.value)} className="w-full h-10 px-3 bg-gray-50 border rounded text-xs" placeholder="https://res.cloudinary.com/..." />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase text-gray-700 mb-1">Habitaciones *</label>
              <input type="number" min="0" required value={bedrooms} onChange={(e) => setBedrooms(e.target.value)} className="w-full h-10 px-3 bg-gray-50 border rounded text-xs" />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase text-gray-700 mb-1">Baños *</label>
              <input type="number" min="0" required value={bathrooms} onChange={(e) => setBathrooms(e.target.value)} className="w-full h-10 px-3 bg-gray-50 border rounded text-xs" />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase text-gray-700 mb-1">Área (m²)</label>
              <input type="number" min="0" value={area} onChange={(e) => setArea(e.target.value)} className="w-full h-10 px-3 bg-gray-50 border rounded text-xs" placeholder="Vacío = a consultar" />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase text-gray-700 mb-1">Garaje (autos)</label>
              <input type="number" min="0" value={parking} onChange={(e) => setParking(e.target.value)} className="w-full h-10 px-3 bg-gray-50 border rounded text-xs" />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase text-gray-700 mb-1">Características (una por línea)</label>
            <textarea rows={4} value={features} onChange={(e) => setFeatures(e.target.value)} className="w-full p-3 bg-gray-50 border rounded text-xs" />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase text-gray-700 mb-1">Descripción</label>
            <textarea rows={4} value={description} onChange={(e) => setDescription(e.target.value)} className="w-full p-3 bg-gray-50 border rounded text-xs" placeholder="Detalles de la propiedad..." />
          </div>

          <button
            type="submit"
            disabled={saving}
            className="w-full h-11 bg-gradient-to-r from-[#D4AF37] to-[#C9A961] text-black font-extrabold text-xs uppercase tracking-wider rounded-lg flex items-center justify-center gap-2 shadow"
          >
            <Save className="w-4 h-4" /> {saving ? 'Guardando...' : 'GUARDAR PROPIEDAD'}
          </button>
        </form>
      </main>
    </div>
  );
}