# Journalearn

Un diario para practicar idiomas: escribes un poco cada día y una IA lo corrige, con la nota y un consejo por párrafo.

- **Datos:** las entradas se guardan solo en el navegador (IndexedDB). El texto se envía a OpenAI al pulsar «Corregir».
- **Idioma de la interfaz:** se detecta en el navegador y cambia al idioma en el que escribes. Hay seis traducidos en `src/utils/messages.ts`; los demás los traduce la IA una vez y se quedan en la caché de Vercel.
- **Correcciones:** la IA devuelve solo el texto corregido y `src/utils/diff.ts` calcula qué ha cambiado.
- **Rutas:** la aplicación está en sanmartin8a.dev/journalearn, que reenvía a este despliegue. journalearn.com redirige allí mientras exista (`next.config.ts`).

## Desarrollo

Necesita `OPENAI_API_KEY` en `.env.local`.

```bash
npm install
npm run dev
```
