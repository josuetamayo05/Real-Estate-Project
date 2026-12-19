# Marianne Houses

Web de una agencia inmobiliaria de La Habana, con un sistema que publica propiedades a partir de fotos y un texto enviados por Telegram.

**Sitio en producción:** [www.mariannehouses.com](https://www.mariannehouses.com)

## Publicación automatizada

Agregar una propiedad a mano exigía redactar la ficha, subir las fotos, editar el código y desplegar. El bot lo reduce a enviar un mensaje y confirmar:

```
Fotos + descripción por Telegram
  → Webhook serverless (Vercel) + Redis
  → GitHub Actions: Claude extrae los datos y el código los valida
  → Resumen en Telegram con botones Publicar / Cancelar
  → GitHub Actions: Cloudinary → build → commit
  → Vercel despliega y el bot responde con el link
```

Decisiones de diseño:

- **Sin datos inventados.** El modelo debe citar el fragmento del texto que respalda cada dato clave (precio, zona, habitaciones, baños, garaje, metros). El código comprueba que la cita exista y, si no, descarta el dato.
- **Aprobación humana.** Nada se publica sin confirmación.
- **Privilegios mínimos.** El modelo corre sin herramientas y sin acceso a las demás claves. El webhook exige un secreto y solo atiende a un usuario.
- **Tolerancia a fallos.** Los mensajes repetidos no se duplican, el doble clic no publica dos veces y, si algo falla, el bot avisa y permite reintentar.

La instalación está en [bot/README.md](bot/README.md).

## Otras automatizaciones

- **Sitemap:** se regenera en cada build con todas las propiedades.
- **Imágenes:** Cloudinary las entrega en el formato, la calidad y el tamaño adecuados para cada dispositivo.
- **Importación local:** un script ordena, renombra y reduce las fotos descargadas de WhatsApp.

## Tecnologías

- **Frontend:** React 19, TypeScript, Vite, Tailwind CSS, React Router
- **Automatización:** Node.js, GitHub Actions, Telegram Bot API, Claude Code, Python, Bash
- **Servicios:** Vercel, Upstash Redis, Cloudinary, Firebase

## Desarrollo

```bash
npm install
npm run dev        # servidor local
npm run build      # genera el sitemap y compila
npm run test:bot   # pruebas del bot
```

## Autor

Josué Alejandro Tamayo Ayrado. Licencia [MIT](LICENSE).
