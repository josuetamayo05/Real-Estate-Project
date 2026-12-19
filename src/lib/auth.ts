import { browserSessionPersistence, initializeAuth } from 'firebase/auth';
import { app } from './firebase';

// Solo lo carga el panel. La sesión se cierra al cerrar la pestaña.
export const auth = initializeAuth(app, { persistence: browserSessionPersistence });
