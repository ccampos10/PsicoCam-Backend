## PsicoCam - BackEnd

API REST desarrollada en Node.js para el proyecto **PsicoCam: Sistema de Monitoreo y Alerta Temprana para Boxes Clínicos.**

## Estructura del proyecto

```text
Backend/
├── src/
│   ├── config/
│   ├── controllers/
│   ├── repositories/
│   ├── routes/
│   └── services/
├── .gitignore
├── index.js
├── package.json
└── package-lock.json
```

## Descripción de las carpetas

- **config/**: archivos de configuración global de la aplicación. Aquí se gestionan las variables de entorno, las conexiones a bases de datos y la integración con servicios externos.
- **controllers/**: controladores encargados de recibir las peticiones HTTP (requests), validarlas, delegar la lógica a los servicios y devolver las respuestas HTTP (responses) adecuadas al cliente (ej. códigos de estado 200, 400, 500).
- **repositories/**: capa de acceso a datos (Data Access Layer). Contiene la lógica para interactuar directamente con la base de datos (consultas SQL, uso de ORMs/ODMs). Su objetivo es aislar las operaciones de base de datos del resto de la aplicación.
- **routes/**: definición de los *endpoints* de la API. Aquí se configuran las rutas (URLs) y los verbos HTTP (GET, POST, PUT, DELETE), y se vinculan directamente con sus respectivos controladores y *middlewares* (como validación de tokens).
- **services/**: capa que contiene toda la **lógica de negocio** de la aplicación. Los servicios son llamados por los controladores, procesan la información, aplican las reglas de negocio y, de ser necesario, se comunican con los repositorios para obtener o guardar datos.

## Archivos principales

- **index.js**: punto de entrada principal de la aplicación. Se encarga de inicializar el servidor (por ejemplo, con Express), cargar los *middlewares* globales, montar las rutas y levantar el puerto de escucha.
- **package.json**: archivo principal de configuración del proyecto en Node.js. Contiene los metadatos del proyecto, los scripts de ejecución y las dependencias (librerías) instaladas.
- **package-lock.json**: archivo generado automáticamente que bloquea las versiones exactas de las dependencias instaladas, garantizando instalaciones idénticas en distintos entornos.
- **.gitignore**: especifica qué archivos o carpetas (como `node_modules` o archivos `.env`) deben ser ignorados por el sistema de control de versiones Git.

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

---

### Flujo de Acceso a los Datos

- **Usuarios y autenticación:** `usuarioRepository.js` gestiona las consultas SQL contra SQLite para creación, lectura y validación de usuarios y contraseñas.
- **Alertas y Bitácora:** `alertaService.js` y `bitacoraService.js` interactúan a través de `mongoRepository.js` con las colecciones `alertas` y `bitacora`.
- **Configuración operativa:** `configuracionController.js` utiliza los métodos `obtenerHoraOperacion`, `actualizarHoraOperacion`, `obtenerContactoRespaldo` y `actualizarContactoRespaldo` provistos por `mongoRepository.js`.
## Ejecución del proyecto

Instalar las dependencias necesarias:

```bash
npm install
```

Iniciar el servidor:

```bash
npm start
```

O para iniciar en modo producción:

```bash
npm start
```

La API estará disponible en la dirección local y puerto indicados en la terminal (`http://localhost:3000`).

### Arquitectura y Flujo de Peticiones

La API está diseñada utilizando una **Arquitectura en Capas (Layered Architecture)** para mantener el código desacoplado y fácil de mantener. El ciclo de vida de una petición HTTP sigue este flujo:

```text
Cliente (Frontend) 
  └── 1. Petición HTTP (GET, POST...)
       └── routes/ (Define el endpoint y pasa al controlador)
            └── controllers/ (Recibe req/res, llama al servicio)
                 └── services/ (Aplica reglas de negocio)
                      └── repositories/ (Accede a los datos)
                           └── Base de Datos
```

Esta separación de responsabilidades asegura que los controladores no escriban consultas a la base de datos directamente, y que las reglas de negocio en los servicios puedan ser testeadas de manera independiente.

## Servir el frontend compilado

`GET /` entrega el archivo `index.html` del frontend compilado. El servidor también publica los archivos estáticos de esa compilación (JavaScript, CSS, imágenes y fuentes).

Por defecto, busca `../PsicoCam-web/dist` desde la carpeta donde se encuentra `index.js`. No depende del directorio desde el que se ejecute Node.js.

1. En la carpeta de PsicoCam-web, instala las dependencias con `npm install` y compila con `npm run build`. Vite genera `dist`; no se debe servir el `index.html` del código fuente.
2. En la carpeta de PsicoCam-Backend, ejecuta `npm install` y `npm start`.
3. Abre `http://localhost:3000/`. Si configuras `PORT`, utiliza ese puerto.

Si la compilación está en otra ubicación, configura `FRONTEND_DIST` antes de iniciar. Ejemplo en PowerShell:

$env:FRONTEND_DIST = 'C:\ruta\al\frontend\dist'
npm start

También se aceptan rutas relativas a la carpeta de `index.js`. Al desplegar, copia la compilación y configura su ubicación. Después de modificar el frontend, vuelve a compilarlo.

Si falta `index.html`, `/` responde con HTTP 503 y un mensaje indicando que se debe compilar o configurar la ruta. Las rutas desconocidas conservan la respuesta 404; esta tarea no incorpora el fallback de navegación directa de React Router.

## Recursos estáticos en /resources

El middleware express.static publica la carpeta de compilación exclusivamente bajo /resources. La ruta / sigue entregando el HTML principal.

- /resources/assets/archivo.js: JavaScript compilado.
- /resources/assets/archivo.css: estilos compilados.
- /resources/assets/imagen.png: imágenes importadas por el frontend.
- /resources/favicon.svg: archivo público del frontend.

Los nombres reales de los archivos de assets los genera Vite y pueden cambiar en cada compilación. La configuración de PsicoCam-web usa base: /resources/ al compilar para que el HTML y los recursos apunten al prefijo correcto. En desarrollo mantiene /.

Tras este cambio, se tiene que ejecutar `npm run build` en PsicoCam-web y reiniciar el backend con `npm start`. Los recursos ya no se sirven desde `/assets` ni desde `/favicon.svg`. Un recurso inexistente devuelve 404. No es necesario crear una carpeta física llamada resources: es un prefijo de URL que apunta a la carpeta indicada por FRONTEND_DIST.
