import { collection, getDocs } from 'firebase/firestore';
import { db } from '../lib/firebase';
import type { Property } from '../types';
import { MOCK_PROPERTIES } from '../data/mockProperties';

// El catálogo vive en mockProperties.ts. Firestore solo aporta las casas creadas
// desde el panel y nunca puede cambiar ni ocultar las del archivo.
const IDS = new Set(MOCK_PROPERTIES.map((p) => p.id));
const SLUGS = new Set(MOCK_PROPERTIES.map((p) => p.slug));
const ESPERA_MS = 5000;

/** Casas creadas en el panel. Lanza un error si Firestore no responde. */
export async function fetchPanelProperties(): Promise<Property[]> {
  const snapshot = await getDocs(collection(db, 'properties'));
  return snapshot.docs
    .map((d) => ({ ...d.data(), id: d.id }) as Property)
    .filter((p) => !IDS.has(p.id) && !SLUGS.has(p.slug));
}

/** Igual, para la web pública: si Firestore falla o tarda, sigue sin ellas. */
export async function getPanelProperties(): Promise<Property[]> {
  try {
    return await Promise.race([
      fetchPanelProperties(),
      new Promise<never>((_, reject) => {
        setTimeout(() => reject(new Error('Firestore no respondió a tiempo')), ESPERA_MS);
      }),
    ]);
  } catch (error) {
    console.warn('Mostrando solo el catálogo local:', error);
    return [];
  }
}

export async function getProperties(): Promise<Property[]> {
  return [...MOCK_PROPERTIES, ...(await getPanelProperties())].sort((a, b) => b.price - a.price);
}

export async function getPropertyBySlug(slug: string): Promise<Property | null> {
  const local = MOCK_PROPERTIES.find((p) => p.slug === slug);
  if (local) return local;
  return (await getPanelProperties()).find((p) => p.slug === slug) ?? null;
}
