# Dependencias reutilizables: sesión de BD, validación de Token JWT y control de Roles
from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from jose import JWTError, jwt
from sqlalchemy.orm import Session
from app.database import SessionLocal
from app.security import SECRET_KEY, ALGORITHM
from app import models

# HTTPBearer habilita una casilla única en Swagger UI para pegar el token JWT directamente
security_scheme = HTTPBearer()

# Dependencia para abrir y cerrar la conexión a la BD en cada petición
def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

# Dependencia que extrae el token pegado en el encabezado Authorization, lo valida y devuelve el usuario
def get_current_user(
    credentials: HTTPAuthorizationCredentials = Depends(security_scheme), 
    db: Session = Depends(get_db)
) -> models.Usuario:
    token = credentials.credentials  # Extraemos la cadena del token JWT
    credenciales_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Token inválido, expirado o no proporcionado",
        headers={"WWW-Authenticate": "Bearer"},
    )
    try:
        # Decodificamos el payload del JWT
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        correo: str = payload.get("sub")
        if correo is None:
            raise credenciales_exception
    except JWTError:
        # Falla si el token expiró, fue alterado o tiene formato inválido
        raise credenciales_exception

    usuario = db.query(models.Usuario).filter(models.Usuario.correo == correo).first()
    if usuario is None:
        raise credenciales_exception
    return usuario

# Dependencia de autorización por Rol (RBAC)
def requerir_rol(roles_permitidos: list[str]):
    def verificador_rol(current_user: models.Usuario = Depends(get_current_user)):
        if current_user.rol not in roles_permitidos:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=f"Acceso denegado. Se requiere rol: {', '.join(roles_permitidos)}",
            )
        return current_user
    return verificador_rol