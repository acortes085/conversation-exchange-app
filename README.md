# LinguaMeet

Aplicación de intercambio de idiomas inspirada en conversationexchange.com: encuentra hablantes nativos, filtra por idioma, lugar y modalidad, chatea, deja reseñas y guarda favoritos y búsquedas.

**Stack:** Next.js 16 (App Router) · React 19 · Tailwind CSS 4 · shadcn/ui · Supabase (Auth, Postgres con RLS, Realtime, Storage).

## Funciones

- Registro con email o Google y onboarding de perfil
- Perfil con idiomas nativos y en aprendizaje (nivel A1–C2), ubicación, intereses y modalidad
- Búsqueda con filtros (idioma, nivel, país, ciudad, zona horaria, modalidad, app de chat, género, edad, palabra clave)
- Chat 1 a 1 en tiempo real con mensajes sin leer
- Reseñas y valoración con estrellas
- Favoritos y búsquedas guardadas

## Puesta en marcha

1. Instala dependencias:

   ```bash
   npm install
   ```

2. Crea un proyecto en [Supabase](https://supabase.com) y copia `.env.example` a `.env.local` con tus claves
   (Project Settings → API):

   ```bash
   cp .env.example .env.local
   ```

3. En Supabase → **SQL Editor**, ejecuta por este orden:
   1. `supabase/schema.sql` (tablas, políticas RLS, buscador, storage). Ya incluye favoritos y búsquedas guardadas.
   2. Solo si ya tenías una base creada antes de añadir favoritos: `supabase/favorites.sql`.

4. En Supabase → Authentication, activa el proveedor Google (opcional) y añade
   `http://localhost:3000/auth/callback` a las Redirect URLs.

5. Arranca el servidor:

   ```bash
   npm run dev
   ```

   Abre <http://localhost:3000>.

## Scripts

| Comando | Qué hace |
|---|---|
| `npm run dev` | Servidor de desarrollo |
| `npm run build` | Compilación de producción |
| `npm run start` | Sirve la compilación |
| `npm run lint` | ESLint |

## Seguridad

- No subas `.env.local`. Está en `.gitignore`.
- La clave `anon` es pública por diseño; la protección de los datos está en las políticas RLS de `supabase/schema.sql`.
- No uses nunca la clave `service_role` en el cliente.
