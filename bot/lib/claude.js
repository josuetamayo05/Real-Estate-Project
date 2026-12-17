import { spawn } from 'node:child_process';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { ESQUEMA, INSTRUCCIONES } from './propiedad.js';

/**
 * Extrae los datos con Claude Code usando la suscripción (CLAUDE_CODE_OAUTH_TOKEN).
 * Corre sin herramientas, en una carpeta vacía y sin ver las demás claves del bot.
 */
export function extraerDatos(texto) {
  const args = [
    '-p',
    '--model', 'sonnet',
    '--tools', '',
    '--restricted',
    '--strict-mcp-config',
    '--no-session-persistence',
    '--output-format', 'json',
    '--json-schema', JSON.stringify(ESQUEMA),
    '--system-prompt', INSTRUCCIONES,
  ];
  const { PATH, HOME, USER, CLAUDE_CODE_OAUTH_TOKEN } = process.env;
  const env = { PATH, HOME, USER, ...(CLAUDE_CODE_OAUTH_TOKEN && { CLAUDE_CODE_OAUTH_TOKEN }) };

  return new Promise((resolve, reject) => {
    const proceso = spawn(process.env.CLAUDE_BIN ?? 'claude', args, {
      env,
      cwd: mkdtempSync(join(tmpdir(), 'casa-')),
      stdio: ['pipe', 'pipe', 'ignore'],
      timeout: 240_000,
    });
    let salida = '';
    proceso.stdout.on('data', (trozo) => { salida += trozo; });
    proceso.on('error', () => reject(new Error('No se pudo ejecutar Claude Code')));
    proceso.on('close', (codigo) => {
      let respuesta;
      try {
        respuesta = JSON.parse(salida);
      } catch {
        return reject(new Error(`Claude Code terminó sin respuesta (código ${codigo})`));
      }
      if (respuesta.is_error) return reject(new Error(`Claude: ${respuesta.result ?? respuesta.subtype}`));
      if (!respuesta.structured_output) {
        return reject(new Error(`Claude no devolvió los datos (${respuesta.subtype ?? codigo})`));
      }
      resolve(respuesta.structured_output);
    });
    proceso.stdin.on('error', () => {});
    proceso.stdin.end(texto);
  });
}
