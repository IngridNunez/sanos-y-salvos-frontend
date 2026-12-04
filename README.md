# Sanos y Salvos — Frontend

Aplicación web de **Sanos y Salvos**, una plataforma para reunir mascotas perdidas con sus familias. Equipo SpiderTech.

React 19 · Vite 8 · react-router 8 · Tailwind CSS 4 · Leaflet (OpenStreetMap) · Recharts · JavaScript

## Funciones y versiones

Cada entrega del ramo es una versión. La versión de cada persona sale de sus grupos de Cognito (`v1`, `v2`, `v3`); sin grupo cuenta como v1.

| Versión | Incluye |
|---|---|
| v1 | Inicio de sesión (Google o correo), reportar con foto y ubicación, búsqueda, mapa y detalle |
| v2 | Lo de v1, más contacto con el dueño, alertas cercanas y panel de moderación (`/admin`) |
| v3 | Lo de v2, más chat (`/chat`) y zonas calientes en el mapa y en el panel |

La interfaz solo muestra u oculta; **quien protege el acceso es el BFF**.

El formulario de reportar incluye además "Analizar foto", que sugiere especie y color (requiere ms-IA).

## Pantallas

| Ruta | Pantalla |
|---|---|
| `/` | Inicio y estadísticas |
| `/buscar` | Listado y mapa |
| `/mascota/:id` | Detalle y contacto |
| `/reportar`, `/editar/:id` | Crear y editar reportes |
| `/perfil` | Mis reportes |
| `/chat` | Conversaciones |
| `/admin` | Moderación (grupo `Administradores`) |
| `/login`, `/auth/callback` | Inicio de sesión |
| `/confirmar-reunificacion/:id` | Enlace recibido por correo |
| `/conocenos`, `/alianzas`, `/contacto`, `/privacidad`, `/terminos` | Información |

### Panel de administración

Los reportes nuevos quedan pendientes: no aparecen en la búsqueda pública ni se pueden contactar hasta que una persona administradora los apruebe. Desde `/admin` se aprueban, rechazan (quedan guardados y ocultos) o eliminan. El backend vuelve a validar el grupo en cada operación.

## Ejecutar en local

Requiere Node.js y el backend en marcha.

```bash
cp .env.example .env     # completar los valores de Cognito
npm ci
npm run dev              # http://localhost:5173
```

| Variable | Descripción |
|---|---|
| `VITE_API_URL` | Dirección del BFF (`http://localhost:8081` en local). Vacía usa el mismo origen, como en Vercel |
| `VITE_COGNITO_DOMAIN` | Dominio del Hosted UI |
| `VITE_COGNITO_CLIENT_ID` | App Client de la aplicación |
| `VITE_COGNITO_USER_POOL_ID` | User Pool (inicio de sesión con correo) |
| `VITE_COGNITO_REDIRECT_URI` | `…/auth/callback` |
| `VITE_COGNITO_LOGOUT_URI` | Destino al cerrar sesión |
| `VITE_COGNITO_SCOPE` | `openid email profile` |

Las variables `VITE_*` quedan visibles en el navegador: **nunca poner secretos en ellas**.

## Seguridad

La sesión vive en cookies `HttpOnly` que emite el BFF; la aplicación no guarda tokens en `localStorage`.

## Comprobaciones

```bash
npm run lint
npm run build
```

No hay pruebas automatizadas todavía.

## Despliegue

Publicado en Vercel. `vercel.json` reenvía `/api/*` a API Gateway: **la dirección cambia cada vez que se recrea la infraestructura** y hay que actualizarla.

## Flujo de trabajo

`main` → `develop` → `feature/*` o `fix/*` desde `develop`, con Pull Request.
