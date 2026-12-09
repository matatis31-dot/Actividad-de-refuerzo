# Rutas de autenticación: Registro de aprendices e Inicio de sesión (JWT)
from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import OAuth2PasswordRequestForm
from sqlalchemy.orm import Session
from app import models, schemas, security, deps

router = APIRouter(prefix="/auth", tags=["Autenticación"])

# Req 1: Registrar aprendices con nombre, documento, correo y contraseña
@router.post("/registro-aprendiz", response_model=schemas.UsuarioOut)
def registrar_aprendiz(usuario: schemas.UsuarioCreate, db: Session = Depends(deps.get_db)):
    # Regla de negocio: correo y documento únicos
    existe = db.query(models.Usuario).filter(
        (models.Usuario.correo == usuario.correo) | 
        (models.Usuario.documento == usuario.documento)
    ).first()
    if existe:
        raise HTTPException(status_code=400, detail="El correo o documento ya está registrado.")

    nuevo_aprendiz = models.Usuario(
        nombre=usuario.nombre,
        documento=usuario.documento,
        correo=usuario.correo,
        password_hash=security.obtener_password_hash(usuario.password),
        rol="APRENDIZ"
    )
    db.add(nuevo_aprendiz)
    db.commit()
    db.refresh(nuevo_aprendiz)
    return nuevo_aprendiz

# Req 3: Inicio de sesión mediante JWT
@router.post("/login", response_model=schemas.Token)
def login(form_data: OAuth2PasswordRequestForm = Depends(), db: Session = Depends(deps.get_db)):
    usuario = db.query(models.Usuario).filter(models.Usuario.correo == form_data.username).first()
    if not usuario or not security.verificar_password(form_data.password, usuario.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Correo o contraseña incorrectos"
        )

    access_token = security.crear_access_token(data={"sub": usuario.correo, "rol": usuario.rol})
    return {
        "access_token": access_token,
        "token_type": "bearer",
        "rol": usuario.rol,
        "nombre": usuario.nombre,
        "id": usuario.id
    }