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
| `index.js` | Punto de entrada. Carga las variables de entorno, se conecta a MongoDB, monta la API bajo `/api`, entrega el frontend compilado y levanta el puerto de escucha. Opcionalmente crea un administrador de desarrollo al iniciar. |
| `package.json` | Metadatos del proyecto, scripts de ejecución, versión requerida de Node.js y dependencias. |
| `package-lock.json` | Versiones exactas de las dependencias instaladas, para que las instalaciones sean idénticas en distintos entornos. |
| `.env.example` | Plantilla de las variables de entorno. |
| `.env` | Variables de entorno propias de cada instalación (conexiones y secretos). Se crea a partir de `.env.example` y no se incluye en el repositorio. |
| `.nvmrc` | Versión de Node.js con la que se desarrolla el proyecto. |
| `.gitignore` | Archivos y carpetas que Git ignora (`node_modules`, `.env`, etc.). |
| `src/config/jwtConfig.js` | Secreto y duración de los tokens JWT. |
| `src/config/mongoConfig.js` | Conexión a MongoDB. |
| `src/config/sqliteConfig.js` | Conexión a la base de datos SQLite. |
| `src/routes/apiRoutes.js` | Agrupa las rutas de usuarios, autenticación y configuración, y expone un `GET /` que responde que la API está operativa. |
| `src/routes/authMiddleware.js` | Middleware `verificarToken`: valida el token JWT enviado en el encabezado `Authorization` (formato `Bearer <token>`). |
| `src/routes/roleMiddleware.js` | Middleware `requireAdmin`: restringe el acceso a los usuarios con rol `administrador`. |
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
2. **`routes/`:** identifica el endpoint. Si la ruta es protegida, la petición pasa primero por `verificarToken` (verificación del token) y, en las rutas de administración, por `requireAdmin` (verificación del rol).
3. **`controllers/`:** recibe la petición, valida los datos de entrada y llama al servicio.
4. **`services/`:** aplica las reglas de negocio.
5. **`repositories/`:** consulta o modifica la base de datos.
6. **Respuesta:** el resultado vuelve por el mismo camino (repositorio, servicio, controlador) y el controlador responde al cliente con el código de estado correspondiente (por ejemplo, 200, 400 o 500).

Esta separación impide que los controladores escriban consultas directamente a la base de datos y permite probar las reglas de negocio de los servicios de forma independiente.

### Autenticación y roles

El acceso se controla con tokens JWT, firmados con `JWT_SECRET` y con una duración definida por `JWT_EXPIRES_IN` (8 horas por defecto). Las contraseñas se almacenan como hash (bcrypt).

`JWT_SECRET` es obligatorio y debe tener al menos 32 caracteres; si falta o es inválido, el backend no arranca. Para generarlo: `openssl rand -hex 32`.

1. El usuario inicia sesión con `POST /login` y recibe un token.
2. En las peticiones a rutas protegidas, el token se envía en el encabezado `Authorization: Bearer <token>`.
3. `verificarToken` valida el token. Si falta, tiene un formato inválido, no es válido o expiró, responde **401**.
4. En las rutas de administración, `requireAdmin` exige el rol `administrador`. Si el token no lo indica, el rol se consulta en la base de datos. Si el usuario no es administrador, responde **403**, y si falla la consulta de permisos, responde **500**.

### Endpoints

Las rutas se registran en `src/routes/apiRoutes.js` y se montan bajo el prefijo `/api`. Una ruta inexistente bajo `/api` responde 404 con un mensaje en JSON.

| Método | Ruta | Descripción | Acceso |
| --- | --- | --- | --- |
| GET | `/api` | Verifica que la API está operativa. | Público |
| POST | `/api/login` | Inicia sesión y entrega el token. | Público |
| GET | `/api/usuarios` | Lista los usuarios. | Administrador |
| POST | `/api/usuarios` | Crea un usuario. | Autenticado |
| GET | `/api/configuracion` | Obtiene la configuración del sistema. | Autenticado |
| PUT | `/api/configuracion` | Actualiza la configuración. | Administrador |
| PATCH | `/api/configuracion` | Actualiza parcialmente la configuración. | Administrador |
| GET | `/api/alertas` | Lista las alertas. | Autenticado |
| GET | `/api/alertas/id` | Obtiene una alerta por su identificador. | Autenticado |
| GET | `/api/alertas/clasificar` | Clasifica una alerta. | Autenticado |
| GET | `/api/bitacora` | Lista los registros de la bitácora. | Autenticado |
| GET | `/api/bitacora/id` | Obtiene un registro de la bitácora por su identificador. | Autenticado |

"Autenticado" indica que se requiere un token válido; "Administrador" requiere además el rol `administrador`.

## Bases de datos

El backend de PsicoCam utiliza dos sistemas de bases de datos: SQLite para la gestión de usuarios y autenticación, y MongoDB para almacenar alertas clínicas, registros de bitácora y parámetros de configuración operativa del sistema.

---

### SQLite

SQLite se utiliza para gestionar las cuentas y credenciales de los usuarios del sistema.

- **Archivo de configuración:** `src/config/sqliteConfig.js`
- **Repositorio de acceso:** `src/repositories/usuarioRepository.js`
- **Archivo predeterminado:** `psicocam.sqlite` (ubicado en la raíz del backend)
- **Variable de entorno:** `SQLITE_DB_PATH` (permite especificar una ruta alternativa)
- **Inicialización:** La tabla se genera automáticamente si no existe mediante la instrucción `CREATE TABLE IF NOT EXISTS`.

#### Estructura de la tabla `Usuario`

| Columna | Tipo | Restricciones / Descripción |
| :--- | :--- | :--- |
| `id` | `INTEGER` | Clave primaria autoincremental (`PRIMARY KEY AUTOINCREMENT`) |
| `correo` | `VARCHAR(50)` | Obligatorio y único (`NOT NULL UNIQUE`) |
| `nombre` | `VARCHAR(50)` | Obligatorio (`NOT NULL`) |
| `password_hash` | `VARCHAR(255)` | Obligatorio: almacena el hash de la contraseña |
| `rol` | `VARCHAR(25)` | Obligatorio: valores admitidos `supervisor` o `administrador` |
| `esta_activo` | `BOOLEAN` | Obligatorio: estado del usuario (`DEFAULT 1`) |

---

### MongoDB

MongoDB almacena las alertas detectadas, los registros de auditoría/bitácora y las configuraciones de operación. La conexión y el modelado se implementan mediante Mongoose.

- **Archivo de configuración:** `src/config/mongoConfig.js`
- **Repositorio de acceso:** `src/repositories/mongoRepository.js`
- **URI predeterminada:** `mongodb://127.0.0.1:27017/psicocam`
- **Puerto predeterminado:** `27017`
- **Base de datos predeterminada:** `psicocam`
- **Variable de entorno:** `MONGO_URI`
- **Versión del servidor MongoDB:** `MongoDB 9.0.2 Community Server`

#### Colecciones y Modelos

| Colección | Modelo (Mongoose) | Propósito |
| :--- | :--- | :--- |
| `alertas` | `Alertas` | Registra alertas generadas por inferencia, nivel de urgencia, clasificación y detalle conversacional. |
| `bitacora` | `Bitacora` | Almacena eventos de auditoría del sistema (acciones de usuarios, nivel de severidad y trazabilidad). |
| `hora_operacion` | `HoraOperacion` | Guarda el rango horario permitido para la operación del sistema. |
| `contacto_respaldo` | `ContactoRespaldo` | Almacena el correo institucional de respaldo para contingencias. |

---

### Estructura de Esquemas de Mongoose (`src/repositories/mongoRepository.js`)

#### 1. Colección `alertas` (Modelo: `Alertas`)

Utiliza `versionKey: false` para deshabilitar el campo `__v`.

| Campo | Tipo Mongoose | Requerido | Restricciones / Descripción |
| :--- | :--- | :---: | :--- |
| `numero_BOX` | `Number` | Sí | Número de box clínico donde se detectó el evento (valida entero). |
| `tipo_alerta` | `String` | Sí | Valores permitidos: `'RS'` (Riesgo Suicida), `'VD'` (Vulneración de Derechos). |
| `nivel_urgencia` | `String` | Sí | Prioridad asignada. Valores permitidos: `'Rojo'`, `'Amarillo'`, `'verde'`, `'Verde'`. |
| `fecha_hora_gen` | `String` | Sí | Marca de tiempo en formato texto que indica cuándo se generó la alerta. |
| `clasificacion` | `String` | No | Clasificación del supervisor. Valores: `'Positiva'`, `'negativa'`, `'Negativa'`, `''` (por defecto: `''`). |
| `correo_destino` | `String` | Sí | Dirección de correo del supervisor o destinatario de la notificación. |
| `fecha_hora_clas` | `String` | No | Marca de tiempo en formato texto cuando fue clasificada (por defecto: `''`). |
| `conversacion` | `[ConversacionSchema]` | No | Arreglo de fragmentos de diálogo asociados (por defecto: `[]`). Ver detalle abajo. |

##### Subesquema embebido: `ConversacionSchema` (sin `_id`)

| Campo | Tipo Mongoose | Requerido | Descripción |
| :--- | :--- | :---: | :--- |
| `persona` | `String` | Sí | Identificador del hablante (ej. psicólogo, paciente). |
| `frase` | `String` | Sí | Texto transcrito del fragmento conversacional. |
| `detectado` | `Boolean` | Sí | Indica si la frase fue la que detonó el riesgo o criterio de alerta. |

---

#### 2. Colección `bitacora` (Modelo: `Bitacora`)

Utiliza `versionKey: false` para deshabilitar el campo `__v`.

| Campo | Tipo Mongoose | Requerido | Restricciones / Descripción |
| :--- | :--- | :---: | :--- |
| `fecha_hora` | `String` | Sí | Marca temporal del registro del evento. |
| `usuario` | `String` | Sí | Identificador o correo del usuario que ejecuta la acción. |
| `clasificacion` | `String` | Sí | Severidad del evento. Valores: `'Información'`, `'Informacion'`, `'advertencia'`, `'Advertencia'`, `'grave'`, `'Grave'`. |
| `accion` | `String` | Sí | Acción ejecutada en el sistema. |
| `detalle` | `String` | Sí | Descripción o contexto detallado del evento. |
| `alerta` | `Schema.Types.ObjectId` | No | Referencia opcional al documento de la colección `alertas` (`ref: 'Alertas'`, por defecto: `null`). |

---

#### 3. Colección `hora_operacion` (Modelo: `HoraOperacion`)

Utiliza `versionKey: false` para deshabilitar el campo `__v`.

| Campo | Tipo Mongoose | Requerido | Restricciones / Descripción |
| :--- | :--- | :---: | :--- |
| `hora_inicio` | `String` | Sí | Hora de inicio de operación (formato texto `HH:mm`). |
| `hora_termino` | `String` | Sí | Hora de término de operación (formato texto `HH:mm`). |

---

#### 4. Colección `contacto_respaldo` (Modelo: `ContactoRespaldo`)

Utiliza `versionKey: false` para deshabilitar el campo `__v`.

| Campo | Tipo Mongoose | Requerido | Restricciones / Descripción |
| :--- | :--- | :---: | :--- |
| `correo` | `String` | Sí | Correo electrónico de contacto de respaldo del sistema. |

---

### Configuración del Entorno

Las variables de entorno asociadas a las bases de datos deben definirse en el archivo `.env` tomando como base `.env.example`:

- `SQLITE_DB_PATH`: Ruta opcional al archivo SQLite (por defecto: `psicocam.sqlite` en la raíz).
- `MONGO_URI`: URI de conexión a la instancia de MongoDB (por defecto: `mongodb://127.0.0.1:27017/psicocam`).
- `JWT_SECRET`: Obligatorio, mínimo 32 caracteres. El arranque falla si no está definido.

---

### Flujo de Acceso a los Datos

- **Usuarios y autenticación:** `usuarioRepository.js` gestiona las consultas SQL contra SQLite para creación, lectura y validación de usuarios y contraseñas.
- **Alertas y Bitácora:** `alertaService.js` y `bitacoraService.js` interactúan a través de `mongoRepository.js` con las colecciones `alertas` y `bitacora`.
- **Configuración operativa:** `configuracionController.js` utiliza los métodos `obtenerHoraOperacion`, `actualizarHoraOperacion`, `obtenerContactoRespaldo` y `actualizarContactoRespaldo` provistos por `mongoRepository.js`.

## Servir el frontend compilado

El backend entrega el frontend compilado (SPA de React). Las peticiones se resuelven en este orden:

1. **`/api/*`:** rutas de la API. Una ruta inexistente responde 404 en JSON.
2. **Archivos estáticos** de la compilación (JavaScript, CSS, imágenes y fuentes), publicados bajo `/resources` y también desde la raíz.
3. **Cualquier otra ruta GET:** responde con el `index.html` del frontend, lo que permite entrar directamente a una ruta interna de React Router.

Por defecto, el backend busca la compilación en `./frontend-dist`, relativo a la carpeta donde está `index.js`. No depende del directorio desde el cual se ejecute Node.js.

### Pasos

1. En el repositorio `PsicoCam-web`, instalar las dependencias y compilar:

   ```bash
   npm install
   npm run build
   ```

   Vite genera la carpeta `dist`. Copiar su contenido dentro de `PsicoCam-Backend/frontend-dist` (debe quedar `frontend-dist/index.html`). No se debe servir el `index.html` del código fuente. La configuración de `PsicoCam-web` usa `base: /resources/` al compilar, de modo que el HTML y los recursos apunten al prefijo correcto (en desarrollo se mantiene `/`).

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

Después de modificar el frontend hay que volver a compilarlo y actualizar `frontend-dist`; el backend sirve lo que existe en esa carpeta. Para trabajar con la compilación del repositorio vecino sin copiarla, usar `FRONTEND_DIST=../PsicoCam-web/dist`. En Render se puede usar `FRONTEND_DIST=./frontend-dist`; si se deja vacío, esa es también la ruta predeterminada.

### Recursos estáticos en `/resources`

`/resources` es un prefijo de URL que apunta a la carpeta indicada por `FRONTEND_DIST`; no es necesario crear una carpeta con ese nombre.

| URL | Contenido |
| --- | --- |
| `/resources/assets/archivo.js` | JavaScript compilado. |
| `/resources/assets/archivo.css` | Estilos compilados. |
| `/resources/assets/imagen.png` | Imágenes importadas por el frontend. |
| `/resources/favicon.svg` | Archivos públicos del frontend. |

## API para integración del frontend

La API real se expone bajo `/api`. Para crear cuentas de prueba usa `crear_usuarios_prueba.py` o define `SEED_DEV_ADMIN=true` junto con `DEV_ADMIN_EMAIL` y un `DEV_ADMIN_PASSWORD` que cumpla la política (mínimo 8 caracteres, con letra y número). No se crean cuentas con contraseñas por defecto.

## Recursos estáticos en /resources

Al iniciar, el servidor se conecta a MongoDB; si la conexión falla, no se levanta. Queda disponible en `http://localhost:3000` (o en el puerto definido en `PORT`): el frontend en `/` y la API bajo `/api`.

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
## Evaluaciones y auditoría de alertas

`npm test` ejecuta las pruebas de Node con almacenamiento de prueba.

`PATCH /api/alertas/:id/evaluacion` recibe `{clasificacion: "correcta" | "falso positivo", notasClinicas?: string}`. Las notas admiten hasta 5000 caracteres y se conservan si se omiten. Solo el supervisor asignado y los administradores activos pueden evaluar. La ruta GET anterior de clasificación se conserva con la misma autorización para consumidores existentes.

`GET /api/alertas/bitacora?id=...` consulta los eventos vinculados a la alerta y exige esos mismos permisos. Las notas no se copian en el texto de auditoría ni se devuelven a usuarios no asignados. MongoDB conserva notas_clinicas, tipo_evento y resultado como campos opcionales compatibles con los documentos anteriores.

Las respuestas de alerta incluyen puede_evaluar según la cuenta autenticada. fecha y hora se presentan en America/Santiago cuando el origen incluye una zona; fecha_generacion conserva el valor original.


### Visibilidad de alertas por cuenta

La API devuelve a cada supervisor únicamente las alertas cuyo `correo_destino` coincide con su correo vigente en SQLite, tanto pendientes como evaluadas. Los administradores activos ven todas. La comparación ignora mayúsculas y espacios en los extremos. Las alertas sin supervisor quedan visibles solo para administradores.

El detalle de una alerta ajena responde 404 sin revelar sus datos. La bitácora general excluye los eventos vinculados a alertas ajenas y protege también su consulta por identificador; los eventos generales sin alerta conservan su visibilidad. Esta regla se aplica con MongoDB y con el repositorio en memoria.

Verificación: `node --test` pasa 17 pruebas, incluidas seis comprobaciones de aislamiento en `tests/visibilidadAlertas.test.js`. Además, se comprobaron 20 casos en Chrome con API real, SQLite y MongoDB exclusivos de QA: listados, dashboard, historial, campana y acceso directo con dos supervisores y un administrador.


## Demo gratuita en Render

La configuración y los pasos están en [docs/RENDER-DEMO.md](docs/RENDER-DEMO.md). La demo utiliza SQLite temporal con recreación de la cuenta administradora, MongoDB Atlas para los datos de monitoreo y la interfaz compilada de main incluida en frontend-dist. Los usuarios de prueba pueden perderse al reiniciar o redesplegar Render. Las credenciales se configuran como variables del servicio.
