# Rutas de gestión de usuarios e instructores (Exclusivo ADMIN)
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List
from app import models, schemas, security, deps

router = APIRouter(prefix="/admin", tags=["Usuarios e Instructores (Admin)"])

# Req 2: Crear cuentas de instructores mediante el administrador
@router.post("/instructores", response_model=schemas.UsuarioOut)
def crear_instructor(
    instructor: schemas.UsuarioCreate,
    db: Session = Depends(deps.get_db),
    current_user: models.Usuario = Depends(deps.requerir_rol(["ADMIN"]))
):
    existe = db.query(models.Usuario).filter(
        (models.Usuario.correo == instructor.correo) | 
        (models.Usuario.documento == instructor.documento)
    ).first()
    if existe:
        raise HTTPException(status_code=400, detail="El correo o documento ya está registrado.")

    nuevo_instructor = models.Usuario(
        nombre=instructor.nombre,
        documento=instructor.documento,
        correo=instructor.correo,
        password_hash=security.obtener_password_hash(instructor.password),
        rol="INSTRUCTOR"
    )
    db.add(nuevo_instructor)
    db.commit()
    db.refresh(nuevo_instructor)
    return nuevo_instructor

# Listar todos los usuarios del sistema (solo ADMIN)
@router.get("/usuarios", response_model=List[schemas.UsuarioOut])
def listar_usuarios(
    db: Session = Depends(deps.get_db),
    current_user: models.Usuario = Depends(deps.requerir_rol(["ADMIN"]))
):
    return db.query(models.Usuario).all()