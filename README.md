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
El backend de PsicoCam utiliza dos sistemas de bases de datos: SQLite para la gestión de usuarios y MongoDB para almacenar alertas, registros de bitácora y configuraciones relacionadas con la operación del sistema.
 
  ## SQLite
  SQLite se utiliza para almacenar las cuentas de usuario del sistema. La conexión y la creación de la tabla se gestionan desde src/config/sqliteConfig.js.

  Configuracion:
  - Archivo de configuración: src/config/sqliteConfig.js.
  - Repositorio de acceso: src/repositories/usuarioRepository.js.
  - Archivo predeterminado: psicocam.sqlite, ubicado en la raíz del backend.
  - Variable de entorno: SQLITE_DB_PATH, permite especificar una ruta alternativa para el archivo de la base de datos.
  - Tabla: Usuario.
  - Creación: la tabla se crea automáticamente si no existe, mediante CREATE TABLE IF NOT EXISTS.

  ## Estructura de la tabla de usuario 
  Columna              tipo             restricciones y descripcion 
 -  id                integer               clave primaria
 -  correo            varchar(50)            obligatorio y unico
 - nombre             varchar(50)            obligatorio
 - password_hash      varchar(255)           obligatorio: almacena el hash de la contrasena 
 - rol                varchar(25)            obligatorio: admite supervisor o administrador
 - esta_activo        boolean                obligatorio: valor predeterminado

 El acceso a esta tabla se realiza mediante src/repositories/usuarioRepository.js. Este repositorio ejecuta consultas SQL para registrar usuarios, consultar sus datos y verificar su estado de actividad y sus credenciales.

  ## Mongodb
  MongoDB se utiliza para almacenar las alertas, la bitácora del sistema y determinados datos de configuración. La conexión se define en src/config/mongoConfig.js mediante Mongoose.

  Configuracion:
  - Archivo de configuración de conexión: src/config/mongoConfig.js.
  - Repositorio de acceso: src/repositories/mongoRepository.js.
  - URI predeterminada: mongodb://127.0.0.1:27017/psicocam.
  - Puerto predeterminado: 27017.
  - Base de datos predeterminada: psicocam.
  - Variable de entorno: MONGO_URI, permite especificar la URI de conexión.
  - Versión del servidor MongoDB: 

  ## Colecciones y modelos
  Coleccion          modelo           proposito  
 - alertas          Alertas          Almacena alertas generadas por el sistema, su clasificación, urgencia, fecha y hora, correo de destino y conversaciones asociadas.
 - bitacora         Bitacora         Registra fecha y hora, usuario, clasificación, acción, detalle y una referencia opcional a una alerta.
 - hora_operacion   HoraOperacion    Almacena las horas de inicio y término de operación.
 - contacto_respaldo  ContactoRespaldo  Almacena el correo del contacto de respaldo.

 Los esquemas y modelos se definen en src/repositories/mongoRepository.js. Los campos obligatorios, tipos y valores permitidos se establecen mediante los esquemas de Mongoose. Los modelos utilizan los nombres de colección indicados en la tabla y deshabilitan el campo de versión de Mongoose.

  ## Configuracion del entorno 
  Para configurar las conexiones, se puede crear un archivo .env en la raíz del backend tomando como referencia .env.example.
  
  Las variables relacionadas con las bases de datos son:
  - SQLITE_DB_PATH: ruta opcional del archivo SQLite. Si no se define, se utiliza psicocam.sqlite en la raíz del backend.
  - MONGO_URI: URI de conexión a MongoDB. Si no se define, se utiliza mongodb://127.0.0.1:27017/psicocam.
  - MONGO_DB_NAME: aparece en el archivo de ejemplo, pero la configuración de conexión revisada no la utiliza directamente.

  SQLite crea la tabla Usuario al inicializar su módulo de configuración. MongoDB requiere que el servidor esté disponible para establecer la conexión.

  * Nota: la función conectarMongoDB() está definida en src/config/mongoConfig.js. Antes de afirmar que la conexión se inicia automáticamente al arrancar el backend, debe verificarse dónde se invoca esta función.

## Flujo de acceso a los datos
- Usuarios y autenticación: los servicios de usuario y autenticación utilizan usuarioRepository.js, que consulta la tabla Usuario en SQLite.
- Alertas: alertaService.js utiliza mongoRepository.js para consultar y clasificar alertas.
- Bitácora: bitacoraService.js utiliza el repositorio de MongoDB para gestionar los registros de actividad.
- Configuración: configuracionController.js utiliza el repositorio de MongoDB para gestionar los horarios de operación y los contactos de respaldo.

La separación entre repositorios permite que cada módulo acceda a su fuente de datos correspondiente.


## Inicializacion y flujo de datos
- SQLite: el módulo src/config/sqliteConfig.js abre la base de datos y crea la tabla Usuario si no existe. El repositorio src/repositories/usuarioRepository.js ejecuta las consultas SQL utilizadas por los servicios relacionados con usuarios y autenticación.

- MongoDB: src/config/mongoConfig.js define la conexión mediante conectarMongoDB(). El repositorio src/repositories/mongoRepository.js contiene los modelos y las operaciones de acceso a las colecciones. Los servicios de alertas y bitácora, así como el controlador de configuración, utilizan estas operaciones.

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
