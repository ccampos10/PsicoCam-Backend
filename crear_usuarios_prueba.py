import os
import sqlite3
from pathlib import Path
import bcrypt

SALT_ROUNDS = 10
ROLES_VALIDOS = ("supervisor", "administrador")

BASE_DIR = Path(__file__).resolve().parent
DB_PATH = os.environ.get("SQLITE_DB_PATH", str(BASE_DIR / "psicocam.sqlite"))


def encriptar_password(password: str) -> str:
    if len(password.strip()) < 8 or not any(c.isalpha() for c in password) or not any(c.isdigit() for c in password):
        raise ValueError("La contraseña debe tener al menos 8 caracteres e incluir una letra y un número.")
    
    password_bytes = password.encode("utf-8")
    salt = bcrypt.gensalt(rounds=SALT_ROUNDS)
    hash_bytes = bcrypt.hashpw(password_bytes, salt)
    return hash_bytes.decode("utf-8")


def inicializar_tabla(cursor: sqlite3.Cursor) -> None:
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS Usuario (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            correo VARCHAR(50) UNIQUE NOT NULL,
            nombre VARCHAR(50) NOT NULL,
            password_hash VARCHAR(255) NOT NULL,
            rol VARCHAR(25) NOT NULL CHECK (rol IN ('supervisor', 'administrador')),
            esta_activo BOOLEAN NOT NULL DEFAULT 1
        )
    """)


def crear_usuario(cursor: sqlite3.Cursor, correo: str, nombre: str, password: str, rol: str, esta_activo: bool = True) -> None:
    correo = correo.strip()
    nombre = nombre.strip()
    rol = rol.strip()

    if rol not in ROLES_VALIDOS:
        raise ValueError(f"Rol inválido '{rol}'. Roles permitidos: {', '.join(ROLES_VALIDOS)}")

    cursor.execute("SELECT id FROM Usuario WHERE correo = ?", (correo,))
    existente = cursor.fetchone()

    if existente:
        print(f"[OMITIDO] Ya existe un usuario registrado con el correo: {correo}")
        return

    password_hash = encriptar_password(password)
    estado_activo = 1 if esta_activo else 0

    cursor.execute(
        """
        INSERT INTO Usuario (correo, nombre, password_hash, rol, esta_activo)
        VALUES (?, ?, ?, ?, ?)
        """,
        (correo, nombre, password_hash, rol, estado_activo),
    )
    print(f"[CREADO] Usuario '{nombre}' ({correo}) con rol '{rol}' creado exitosamente (ID: {cursor.lastrowid}).")


def main():
    usuarios_prueba = [
        {
            "correo": "admin@psicocam.cl",
            "nombre": "Administrador Prueba",
            "password": "Administrador1234",
            "rol": "administrador",
            "esta_activo": True,
        },
        {
            "correo": "supervisor@psicocam.cl",
            "nombre": "Supervisor Prueba",
            "password": "Supervisor1234",
            "rol": "supervisor",
            "esta_activo": True,
        },
    ]

    print(f"Conectando a la base de datos en: {DB_PATH}")
    conexion = sqlite3.connect(DB_PATH)

    try:
        cursor = conexion.cursor()
        inicializar_tabla(cursor)

        for u in usuarios_prueba:
            crear_usuario(
                cursor=cursor,
                correo=u["correo"],
                nombre=u["nombre"],
                password=u["password"],
                rol=u["rol"],
                esta_activo=u["esta_activo"],
            )

        conexion.commit()
    except Exception as error:
        conexion.rollback()
        print(f"[ERROR] No se pudieron crear los usuarios: {error}")
    finally:
        conexion.close()


if __name__ == "__main__":
    main()