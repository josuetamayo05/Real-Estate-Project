# Bot de Telegram para publicar casas

Envías las fotos y la descripción desde el teléfono, confirmas el resumen y la casa queda publicada.

```
Telegram → api/telegram.js (Vercel) → Redis (Upstash)
                  ↓
        GitHub Actions: preparar → resumen con botones en Telegram
                  ↓ ✅ Publicar
        GitHub Actions: publicar → Cloudinary → build → commit → Vercel → link
```

- **Sin datos inventados:** Claude debe citar el fragmento del texto que demuestra cada dato. El código comprueba que la cita exista; si no, descarta el dato.
- **Aprobación humana:** nada se publica sin pulsar ✅.
- **Privado:** solo responde a `TELEGRAM_OWNER_ID` y exige el secreto del webhook. Claude corre sin herramientas y sin ver las demás claves.

## Claves

Nunca van en el código ni en un chat.

| Clave | Vercel | GitHub (Secrets) | De dónde sale |
|---|:-:|:-:|---|
| `TELEGRAM_BOT_TOKEN` | ✓ | ✓ | @BotFather, `/newbot` |
| `KV_REST_API_URL` | ✓ (automática) | ✓ | Vercel → Storage → Upstash for Redis |
| `KV_REST_API_TOKEN` | ✓ (automática) | ✓ | Igual que la anterior |
| `CLAUDE_CODE_OAUTH_TOKEN` | | ✓ | `claude setup-token` (plan Pro, dura 1 año) |
| `TELEGRAM_WEBHOOK_SECRET` | ✓ | | `openssl rand -hex 32` |
| `TELEGRAM_OWNER_ID` | ✓ | | Escribe `/start` al bot ya conectado: te dice tu ID |
| `GITHUB_DISPATCH_TOKEN` | ✓ | | Token *fine-grained*, solo este repo, permiso **Actions: Read and write** |
| `GITHUB_REPO` | ✓ | | `josuetamayo05/Real-Estate-Project` |

## Puesta en marcha

1. Crea el bot, la base de datos Redis y los tokens, y guarda las claves según la tabla.
2. Fusiona esta rama en `main`. GitHub solo deja lanzar el workflow si está en la rama principal.
3. Crea `.env.bot.local` con `TELEGRAM_BOT_TOKEN` y `TELEGRAM_WEBHOOK_SECRET` y ejecuta `npm run bot:webhook`.
4. Escribe `/start` al bot, guarda tu ID en Vercel como `TELEGRAM_OWNER_ID` y vuelve a desplegar.

Los cambios de variables en Vercel solo se aplican en el siguiente despliegue.

## Pruebas

`npm run test:bot`
