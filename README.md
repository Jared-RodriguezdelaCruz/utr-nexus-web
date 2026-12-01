# UTR Nexus Labs — Web

Sistema de Control de Laboratorios de Cómputo (**Proyecto C**) de la Universidad Tecnológica El Retoño (UTR). SPA en React + Vite para alumnos y para el área de TI:
- Los alumnos ven el mapa de PCs, se asignan un equipo y lo liberan, con reporte de falla si hace falta.
- Los administradores registran PCs y periféricos, vigilan las sesiones activas y gestionan los roles.

Consume la API REST del curso con doble JWT (`x-api-token` + `Authorization: Bearer`). La app móvil para alumnos está en el repositorio independiente `utr-pocket-labs`.

**URL pública:** <https://utr-nexus-web.vercel.app>

## Stack

| Herramienta | Versión |
|---|---|
| React | 19 |
| Vite | 8 |
| React Router (`react-router-dom`) | 7 |
| axios | 1 |
| ESLint (+ react-hooks, react-refresh) | 10 |

Requisitos: Node.js 20.19+ o 22.12+ (probado con Node 24) y npm.

## Instalación

```bash
git clone https://github.com/Jared-RodriguezdelaCruz/utr-nexus-web.git
cd utr-nexus-web
npm install
cp .env.example .env      # PowerShell: Copy-Item .env.example .env
npm run dev
```

La app abre en <http://localhost:5173>.

## Variables de entorno

| Variable | Descripción |
|---|---|
| `VITE_API_BASE_URL` | URL base de la API, incluye `/api` |
| `VITE_API_APP_TOKEN` | Token del equipo enviado en el header `x-api-token` |

- La API del curso está en `https://proyecto-idgs9-v1.onrender.com/api`, con Swagger en <https://proyecto-idgs9-v1.onrender.com/api/docs/>.
- El token del equipo lo da el docente. Va solo en `.env`, que está en `.gitignore`; únicamente se versiona `.env.example`.
- Todo lo que empieza con `VITE_` queda incrustado en el JavaScript público. El token identifica a la app, no es un secreto.
- Si cambias `.env`, reinicia `npm run dev`.

## Scripts

| Comando | Qué hace |
|---|---|
| `npm run dev` | Servidor de desarrollo |
| `npm run lint` | ESLint (debe quedar sin errores) |
| `npm run build` | Build de producción en `dist/` |
| `npm run preview` | Sirve `dist/` localmente |

## Pantallas

| Ruta | Pantalla | Acceso | Endpoints |
|---|---|---|---|
| `/login` | Iniciar sesión: correo y contraseña con validación | Público | `POST /auth/login` |
| `/register` | Crear cuenta: nombre, matrícula de 4 dígitos, correo `@utr.edu.mx`, contraseña de mínimo 6 y confirmación. Siempre crea USER | Público | `POST /auth/register` |
| `/labs` | C1 Mapa: pestañas de laboratorio, filtro por estatus y PCs con los colores del kit. C2 Asignar equipo: modal con horas de uso y materia (solo alumnos). El ADMIN libera una PC ocupada con "Liberar equipo" en su tarjeta y edita cualquier PC con "Editar" | USER, ADMIN | `GET /labs/computers`, `POST /labs/assignments`, `GET /labs/assignments?estatus=ASIGNADA`, `PATCH /labs/assignments/:id/release` (ADMIN) y `PATCH /labs/computers/:id` (ADMIN) |
| `/mi-sesion` | C3 Mi sesión: equipo asignado, liberar y reportar falla (mínimo 5 caracteres). Estado vacío si no hay equipo | USER, ADMIN | `GET /labs/assignments?estatus=ASIGNADA`, `PATCH /labs/assignments/:id/release` |
| `/admin` | C4 Control TI: registrar PC, registrar periférico, monitor con liberación forzada y gestión de usuarios | ADMIN | `POST /labs/computers`, `POST /labs/equipment`, `GET /labs/assignments?estatus=ASIGNADA`, `PATCH /labs/assignments/:id/release`, `GET /users`, `PATCH /users/:id/role` |
| `/acceso-restringido` | 403: rol insuficiente o respuesta 403 de la API | Público | — |
| `*` | 404: ruta que no existe | Público | — |

- La raíz `/` manda a `/labs` si hay sesión y a `/login` si no.
- Las pantallas con datos tienen estado de carga, error con "Reintentar" (servidor o sin conexión) y vacío.
- Los botones se deshabilitan y muestran un spinner mientras hay una petición.

### C4 Control TI (solo ADMIN)

- **Contadores:** equipos disponibles, sesiones activas y mantenimiento. Se recargan cada 30 s y después de registrar o liberar.
- **Registrar PC:** número de inventario, laboratorio (los que existen en la API), especificaciones y periféricos incluidos (Monitor, Teclado, Mouse).
- **Registrar periférico:** tipo (Proyector, Cable HDMI o Switch), número de serie y laboratorio.
- **Monitor:** PCs ocupadas con su usuario. "Liberación forzada" pide confirmación y libera sin reporte de falla.
- **Gestión de usuarios:**
  - Buscador por nombre, matrícula o correo, con estatus Activo/Inactivo.
  - Cambio de rol USER / ADMIN. El rol propio está bloqueado para no perder el acceso.
  - La lista tiene scroll propio para cuando crezca.

## Arquitectura

```
src/
├── App.jsx           rutas y sesión (estado de App, baja por props)
├── components/       AppHeader, ProtectedRoute, ErrorState, StatusBadge, AuthStory,
│                     AssignComputerModal (C2), AdminComputerForm, AdminEquipmentForm,
│                     AdminMonitor, AdminUsersPanel (C4)
├── pages/            LoginPage, RegisterPage, LabsGridPage (C1), ActiveSessionPage (C3),
│                     AdminDashboardPage (C4), AccessDeniedPage (403), NotFoundPage (404)
├── services/         apiClient (único cliente HTTP), authService, labService, userService
└── utils/            constants, session (localStorage), httpErrors
```

- Las páginas y componentes no importan `axios`: toda petición pasa por `src/services/`.
- La sesión (`token` y `user`) se guarda en `localStorage` con `utils/session.js` y vive en el estado de `App.jsx`.
- Estatus, roles y tipos de periférico salen de `utils/constants.js`. Los laboratorios no: se piden a la API.

### Seguridad (doble JWT y roles)

- `apiClient` agrega `x-api-token` a todas las peticiones y `Authorization: Bearer <token>` cuando hay sesión. Espera hasta 30 s por si la API está despertando.
- **401** (salvo en `/auth/*`, donde significa credenciales inválidas): se borra la sesión y se recarga en `/login`.
- **403**: redirección a `/acceso-restringido`.
- **404 / 409 / 500 / sin red**: mensaje legible con `getErrorMessage()` de `utils/httpErrors.js`.
- `ProtectedRoute` manda a `/login` si no hay sesión y a `/acceso-restringido` si el rol no alcanza. `/admin` es solo ADMIN.
- El ADMIN ve "Administración TI" en el menú y no se asigna equipos desde el mapa. Un alumno nunca ve las acciones de administración.
- Al asignar, un alumno no manda `userId`: la API lo toma del JWT.

## Despliegue en Vercel

1. Importa el repositorio en Vercel. Framework preset: Vite; build `npm run build`; output `dist`.
2. En **Settings → Environment Variables** agrega `VITE_API_BASE_URL` y `VITE_API_APP_TOKEN` **antes** del build: Vite las incrusta al compilar.
3. Despliega la rama `main`.

Las rutas de la SPA no dan 404 al recargar:
- En Vercel, porque `vercel.json` reescribe todo a `/index.html`.
- En Netlify, porque `public/_redirects` (`/*  /index.html  200`) hace lo mismo.

## Cuentas de prueba

| Correo | Rol | Qué ve |
|---|---|---|
| `alumno@equipo-c2.utr` | USER | Mapa, asignar equipo y Mi sesión |
| `admin@equipo-c2.utr` | ADMIN | Mapa (solo consulta) y Control TI |

Las contraseñas las da el docente; no se escriben en el repositorio. Los datos son reales y compartidos con el equipo: asignar, liberar o cambiar un rol lo ven los demás.

## GitFlow

| Rama | Uso |
|---|---|
| `main` | Versión entregable (deploy). Solo recibe PR desde `develop`. |
| `develop` | Integración del equipo. |
| `feature/<nombre>` | Nueva funcionalidad, nace de `develop`. |
| `fix/<nombre>` | Corrección, nace de `develop`. |
| `docs/<nombre>` | Documentación, nace de `develop`. |

```bash
git switch develop
git pull origin develop
git switch -c feature/<nombre>
# commits atómicos
git push -u origin feature/<nombre>
# Pull Request: feature/<nombre> → develop
```

- Nunca hay commits directos a `main` ni a `develop`.
- Conventional Commits con la descripción en español: `feat(auth): conectar login con authService`.

## Notas de la API

- `GET /labs/assignments` manda `userId`. Un USER recibe solo sus asignaciones y un ADMIN recibe todas; C3 toma la `ASIGNADA` del usuario que inició sesión.
- La lista de laboratorios sale de los laboratorios de `GET /labs/computers`, sin repetidos.
- Al liberar con `reporteFalla: true`, la API pide `descripcionFalla` de al menos 5 caracteres y la PC pasa a Mantenimiento.
- Un ADMIN no puede quitarse su propio rol (la API responde 409); por eso la interfaz lo bloquea.
- Editar una PC usa `PATCH /labs/computers/:id`, un extra del Swagger que no está en el contrato del PDF. Cambia número de inventario, laboratorio, especificaciones, periféricos y estatus (solo Disponible o Mantenimiento). El Swagger no documenta `numeroInventario` en este endpoint, pero la API sí lo guarda (probado). Si la PC está ocupada no se manda estatus: primero hay que liberarla.

## Solución de problemas

**`npm run dev` falla en Windows con "no se reconoce como un comando interno o externo" o "Cannot find module ...\vite\bin\vite.js"**: la ruta del proyecto contiene `&` (por ejemplo `Web&Mobil`). npm ejecuta los scripts con `cmd.exe`, que toma `&` como separador de comandos. Mueve o renombra la carpeta a una ruta sin `&`.

**La primera petición tarda o marca "sin conexión"**: la API está en Render y se duerme si nadie la usa. La app espera hasta 30 s; si falla, usa "Reintentar".
