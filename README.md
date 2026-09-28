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

## Ejecución del proyecto

Instalar las dependencias necesarias:

```bash
npm install
```

Iniciar el entorno de desarrollo:

```bash
npm run dev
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