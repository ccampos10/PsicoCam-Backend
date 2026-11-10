# Demo gratuita en Render con SQLite temporal y MongoDB Atlas

Un Web Service gratuito publica el backend de `main` e incluye la interfaz compilada desde `main` de PsicoCam-web. Ambos comparten origen, lo que conserva el funcionamiento de la cookie de sesión sin cambios de CORS. `frontend-dist/frontend-revision.json` identifica la revisión de la interfaz.

## Datos y límites de esta demo

- Usuarios, roles, accesos e intentos de login: archivo SQLite temporal del servicio de Render. Pueden perderse cuando Render reinicia, redespliega o suspende la instancia.
- Al arrancar, `SEED_DEV_ADMIN=true` crea el administrador configurado si su correo no existe. No recrea los demás usuarios ni restaura sus contraseñas o cambios de perfil.
- Alertas, transcripciones, evaluaciones, bitácora y configuración: MongoDB Atlas, conservadas fuera del sistema de archivos de Render mientras la base exista.
- La detección y la IA se ejecutan en el PC. Render aloja la web y la API.

Esta alternativa no necesita Turso, un disco de pago ni migrar la base de usuarios. Los archivos SQLite del PC no se cargan automáticamente ni se modifican. Usar solo datos ficticios de demostración.

## Antes de desplegar

Revisar los cambios locales de la rama `nicolas`, hacer commit y push cuando corresponda y crear el PR hacia `main`. La propuesta anterior de Turso no es necesaria para esta modalidad. La propuesta contiene la interfaz ya compilada desde su rama `main`; los nuevos cambios de interfaz requieren volver a compilarla y actualizar `frontend-dist` antes de publicar otra versión.

En Atlas elegir una base de pruebas, por ejemplo `psicocam_demo`, y autorizar los rangos de salida indicados por Render y la IP del PC de detección. Usar un usuario de base de datos limitado a los permisos necesarios. No publicar credenciales en Git ni introducirlas en variables `VITE_*`.

## Configuración manual en Render

New > Web Service > repositorio `ccampos10/PsicoCam-Backend`.

| Campo | Valor |
| --- | --- |
| Branch | `main` |
| Language | Node |
| Root Directory | Vacío |
| Build Command | `npm ci && npm --prefix node_modules/sqlite3 run rebuild` |
| Start Command | `npm start` |
| Instance Type | Free |
| Health Check Path | `/api` |

Variables de entorno:

| Variable | Valor |
| --- | --- |
| `NODE_VERSION` | `24` |
| `NODE_ENV` | `production` |
| `HOST` | `0.0.0.0` |
| `TRUST_PROXY` | `1` |
| `FRONTEND_DIST` | `./frontend-dist` |
| `SQLITE_DB_PATH` | `/tmp/psicocam-demo.sqlite` |
| `USE_IN_MEMORY_DATA` | `false` |
| `MONGO_URI` | URI de Atlas, incluyendo `/psicocam_demo` antes de los parámetros `?` |
| `JWT_SECRET` | Secreto aleatorio propio de al menos 32 caracteres |
| `SEED_DEV_ADMIN` | `true` |
| `DEV_ADMIN_EMAIL` | Correo elegido para el administrador inicial |
| `DEV_ADMIN_PASSWORD` | Contraseña propia de al menos 8 caracteres, con letra y número |

Render proporciona `PORT`. El archivo `/tmp/psicocam-demo.sqlite` se crea en ejecución, no durante la compilación. La contraseña se configura en Render; no se escribe en este documento ni en el frontend. Si la cuenta ya existe, cambiar `DEV_ADMIN_PASSWORD` no cambia su contraseña guardada.

`render.yaml` contiene la misma configuración como alternativa para Blueprint. No crea la base de Atlas ni conecta automáticamente la detección.

## Comprobación

1. Abrir `https://<servicio>.onrender.com/api`: debe mostrar `API de PsicoCam operativa`.
2. Abrir `/login` y entrar con las credenciales configuradas.
3. Crear usuarios de prueba solo cuando sean necesarios. Ante pérdida del SQLite temporal, el administrador se recrea al arrancar y habrá que volver a crear esos usuarios.
4. La conexión del backend usa `MONGO_URI`. El adaptador Python `AlertasMongo` revisado usa `MONGODB_URI`, `MONGODB_DATABASE` y `MONGODB_ALERTAS_COLLECTION`. Configurarlos para la misma base de Atlas y la colección `alertas`, y confirmar que el pipeline utiliza ese adaptador.
5. Generar una alerta sintética y comprobar que aparece en Atlas y después en la web. Para verla como supervisor, `correo_destino` debe coincidir con su correo; los administradores ven todas.
6. Evaluar la alerta y comprobar el historial, la transcripción y la recarga directa de `/historial`.

Los planes gratuitos tienen cuotas y pueden suspender servicios. La persistencia de Atlas no sustituye los respaldos. El acceso a la web puede tardar mientras la instancia de Render despierta.

Fuentes: [límites de Render Free](https://render.com/docs/free), [conexión a Atlas](https://www.mongodb.com/docs/atlas/connect-to-database-deployment/).


## Compatibilidad del módulo SQLite en Render

El comando de compilación reconstruye sqlite3 desde sus fuentes usando node-gyp en Render. Así se evita cargar un binario precompilado que requiera una versión de GLIBC ausente en el entorno. Render incluye Python y las herramientas C/C++ necesarias. Si el servicio ya existe, actualizar también Build Command en Settings y usar Manual Deploy > Clear build cache & deploy. El arranque continúa con npm start. Esta compilación Linux se verifica con el siguiente despliegue en Render.
