# PsicoCam - Backend

## Descripción general

API REST desarrollada en Node.js (Express) para el proyecto **PsicoCam: Sistema de Monitoreo y Alerta Temprana para Boxes Clínicos**.

Este repositorio contiene el componente de **backend**. Su función es:

1. Exponer la API que consume el frontend (repositorio `PsicoCam-web`).
2. Gestionar la autenticación de los usuarios y el acceso según su rol.
3. Consultar y registrar las alertas generadas por el sistema de detección, la bitácora y la configuración del sistema.
4. Servir el frontend compilado.

El proyecto completo se divide en tres repositorios: frontend (web), backend (este) y detección.

## Estructura de carpetas

```
PsicoCam-Backend/
└── src/
    ├── config/
    ├── controllers/
    ├── repositories/
    ├── routes/
    ├── services/
    └── utils/
```

## Descripción de carpetas y archivos

### Carpetas

| Carpeta | Funcionalidad |
| --- | --- |
| `src/config/` | Configuración global de la aplicación: conexiones a las bases de datos y parámetros de autenticación (JWT). |
| `src/routes/` | Definición de los endpoints de la API (URLs y verbos HTTP). Vincula cada ruta con su controlador y con los middlewares de autenticación y de rol. |
| `src/controllers/` | Reciben las peticiones HTTP, las validan, delegan la lógica a los servicios y devuelven la respuesta con el código de estado correspondiente. |
| `src/services/` | Lógica de negocio. Son llamados por los controladores y se comunican con los repositorios para obtener o guardar datos. |
| `src/repositories/` | Capa de acceso a datos. Contiene las operaciones directas sobre las bases de datos, aislándolas del resto de la aplicación. |
| `src/utils/` | Utilidades compartidas por distintas capas. |

### Archivos principales

| Archivo | Descripción |
| --- | --- |
| `index.js` | Punto de entrada. Carga las variables de entorno, inicializa el servidor Express, entrega el frontend compilado y levanta el puerto de escucha. |
| `package.json` | Metadatos del proyecto, scripts de ejecución, versión requerida de Node.js y dependencias. |
| `package-lock.json` | Versiones exactas de las dependencias instaladas, para que las instalaciones sean idénticas en distintos entornos. |
| `.env.example` | Plantilla de las variables de entorno. |
| `.env` | Variables de entorno propias de cada instalación (conexiones y secretos). Se crea a partir de `.env.example` y no se incluye en el repositorio. |
| `.nvmrc` | Versión de Node.js con la que se desarrolla el proyecto. |
| `.gitignore` | Archivos y carpetas que Git ignora (`node_modules`, `.env`, etc.). |
| `src/config/jwtConfig.js` | Secreto y duración de los tokens JWT. |
| `src/config/mongoConfig.js` | Conexión a MongoDB. |
| `src/config/sqliteConfig.js` | Conexión a la base de datos SQLite. |
| `src/routes/apiRoutes.js` | Agrupa las rutas de la API. |
| `src/routes/authMiddleware.js` | Middleware que verifica el token del usuario autenticado. |
| `src/routes/roleMiddleware.js` | Middleware que restringe el acceso según el rol del usuario. |
| `src/routes/*Routes.js` | Rutas por módulo: `auth`, `usuario`, `alerta`, `bitacora` y `configuracion`. |
| `src/controllers/*Controller.js` | Controladores por módulo (`auth`, `usuario`, `alerta`, `bitacora` y `configuracion`). |
| `src/services/*Service.js` | Servicios con la lógica de negocio de `auth`, `usuario`, `alerta` y `bitacora`. |
| `src/repositories/mongoRepository.js` | Acceso a los datos almacenados en MongoDB. |
| `src/repositories/usuarioRepository.js` | Acceso a los datos de los usuarios. |
| `src/utils/respuestas.js` | Funciones auxiliares para construir las respuestas de la API. |

## Arquitectura

### Arquitectura en capas

La API usa una **arquitectura en capas (layered architecture)**, que mantiene el código desacoplado y fácil de mantener: cada capa tiene una responsabilidad y solo se comunica con la capa contigua.

**Bases de datos:** el backend trabaja con dos bases de datos.

| Base de datos | Uso |
| --- | --- |
| MongoDB | Alertas, bitácora y configuración del sistema (horario de operación y contacto de respaldo). |
| SQLite | Usuarios del sistema (correo, nombre, hash de la contraseña, rol y estado). |

### Flujo de una petición

1. **Cliente (frontend):** envía una petición HTTP (GET, POST, PUT, DELETE).
2. **`routes/`:** identifica el endpoint. Si la ruta es protegida, la petición pasa primero por `authMiddleware` (verificación del token) y por `roleMiddleware` (verificación del rol).
3. **`controllers/`:** recibe la petición, valida los datos de entrada y llama al servicio.
4. **`services/`:** aplica las reglas de negocio.
5. **`repositories/`:** consulta o modifica la base de datos.
6. **Respuesta:** el resultado vuelve por el mismo camino (repositorio, servicio, controlador) y el controlador responde al cliente con el código de estado correspondiente (por ejemplo, 200, 400 o 500).

Esta separación impide que los controladores escriban consultas directamente a la base de datos y permite probar las reglas de negocio de los servicios de forma independiente.

### Autenticación

El acceso se controla con tokens JWT, firmados con `JWT_SECRET` y con una duración definida por `JWT_EXPIRES_IN` (8 horas por defecto). Las contraseñas se almacenan como hash (bcrypt).

## Servir el frontend compilado

`GET /` entrega el `index.html` del frontend compilado y el servidor publica los archivos estáticos de esa compilación (JavaScript, CSS, imágenes y fuentes) bajo el prefijo `/resources`.

Por defecto, el backend busca la compilación en `../PsicoCam-web/dist`, relativo a la carpeta donde está `index.js`. No depende del directorio desde el cual se ejecute Node.js.

### Pasos

1. En el repositorio `PsicoCam-web`, instalar las dependencias y compilar:

   ```bash
   npm install
   npm run build
   ```

   Vite genera la carpeta `dist`. No se debe servir el `index.html` del código fuente. La configuración de `PsicoCam-web` usa `base: /resources/` al compilar, de modo que el HTML y los recursos apunten al prefijo correcto (en desarrollo se mantiene `/`).

2. En este repositorio, instalar las dependencias e iniciar el servidor:

   ```bash
   npm install
   npm start
   ```

3. Abrir `http://localhost:3000/` (o el puerto definido en `PORT`).

### Otra ubicación de la compilación

Si la compilación está en otra carpeta, se indica con la variable `FRONTEND_DIST`, en el archivo `.env` o antes de iniciar. Acepta rutas absolutas o relativas a la carpeta de `index.js`. Ejemplo en PowerShell:

```powershell
$env:FRONTEND_DIST = 'C:\ruta\al\frontend\dist'
npm start
```

Después de modificar el frontend hay que volver a compilarlo; el backend sirve lo que existe en esa carpeta.

### Recursos estáticos en `/resources`

`/resources` es un prefijo de URL que apunta a la carpeta indicada por `FRONTEND_DIST`; no es necesario crear una carpeta con ese nombre. La ruta `/` sigue entregando el HTML principal.

| URL | Contenido |
| --- | --- |
| `/resources/assets/archivo.js` | JavaScript compilado. |
| `/resources/assets/archivo.css` | Estilos compilados. |
| `/resources/assets/imagen.png` | Imágenes importadas por el frontend. |
| `/resources/favicon.svg` | Archivos públicos del frontend. |

Los nombres de los archivos de `assets` los genera Vite y cambian en cada compilación.

### Respuestas de error

- Si falta `index.html`, `/` responde HTTP 503 con un mensaje que indica compilar el frontend o configurar `FRONTEND_DIST`.
- Un recurso inexistente responde 404. Las rutas desconocidas también responden 404: no hay un fallback para la navegación directa a rutas internas de React Router.

## Instrucciones de ejecución

### Requisitos previos

- Node.js 22 o superior (ver `.nvmrc`) y npm
- MongoDB accesible desde el equipo
- Frontend compilado (ver la sección anterior)

### Variables de entorno

Se definen en un archivo `.env` en la raíz del proyecto. Se puede partir copiando la plantilla:

```bash
cp .env.example .env
```

| Variable | Descripción | Valor por defecto |
| --- | --- | --- |
| `PORT` | Puerto de escucha del servidor. | `3000` |
| `FRONTEND_DIST` | Carpeta con el frontend compilado (absoluta o relativa a la carpeta de `index.js`). | `../PsicoCam-web/dist` |
| `MONGO_URI` | URI de conexión a MongoDB, incluyendo la base de datos. | `mongodb://127.0.0.1:27017/psicocam` |
| `SQLITE_DB_PATH` | Ruta del archivo de la base de datos SQLite. | `psicocam.sqlite` en la raíz del proyecto |
| `JWT_SECRET` | Secreto con el que se firman los tokens. En producción se debe definir uno propio. | Valor de desarrollo local |
| `JWT_EXPIRES_IN` | Duración de los tokens. | `8h` |

### Instalación

1. Clonar el repositorio y cambiarse a la rama de desarrollo:

   ```bash
   git clone https://github.com/ccampos10/PsicoCam-Backend.git
   cd PsicoCam-Backend
   git checkout Dev
   ```

2. Instalar las dependencias:

   ```bash
   npm install
   ```

3. Crear el archivo `.env` a partir de `.env.example` y completar las variables.

### Ejecución

```bash
npm start
```

El servidor queda disponible en `http://localhost:3000` (o en el puerto definido en `PORT`).

## Librerías y versiones utilizadas

| Dependencia | Versión | Uso |
| --- | --- | --- |
| express | ^5.2.1 | Framework web y servidor HTTP. |
| mongoose | ^9.10.4 | Acceso a MongoDB. |
| sqlite3 | ^6.0.1 | Acceso a la base de datos SQLite. |
| jsonwebtoken | ^9.0.3 | Generación y verificación de tokens JWT. |
| bcrypt | ^6.0.0 | Hash de contraseñas. |
| dotenv | ^18.0.5 | Carga de las variables de entorno desde `.env`. |

**Software requerido:** Node.js >= 22, npm y MongoDB.