# Rutas de gestión y consulta de cursos
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List
from app import models, schemas, deps

router = APIRouter(prefix="/cursos", tags=["Cursos"])

# Función auxiliar para incluir el conteo de cupos ocupados
def formatear_curso(curso: models.Curso) -> dict:
    return {
        "id": curso.id,
        "nombre": curso.nombre,
        "codigo": curso.codigo,
        "duracion_horas": curso.duracion_horas,
        "cupo_maximo": curso.cupo_maximo,
        "instructor_id": curso.instructor_id,
        "instructor": curso.instructor,
        "cupos_ocupados": len(curso.inscripciones),
    }

# Req 4: Registrar cursos (Solamente el administrador puede crear cursos)
@router.post("", response_model=schemas.CursoOut)
def crear_curso(
    curso: schemas.CursoCreate,
    db: Session = Depends(deps.get_db),
    current_user: models.Usuario = Depends(deps.requerir_rol(["ADMIN"]))
):
    if db.query(models.Curso).filter(models.Curso.codigo == curso.codigo).first():
        raise HTTPException(status_code=400, detail="El código del curso ya existe.")

    nuevo_curso = models.Curso(**curso.model_dump())
    db.add(nuevo_curso)
    db.commit()
    db.refresh(nuevo_curso)
    return formatear_curso(nuevo_curso)

# Req 5: Asignar instructores a los cursos (Solamente el administrador)
@router.put("/{curso_id}/asignar-instructor/{instructor_id}", response_model=schemas.CursoOut)
def asignar_instructor(
    curso_id: int,
    instructor_id: int,
    db: Session = Depends(deps.get_db),
    current_user: models.Usuario = Depends(deps.requerir_rol(["ADMIN"]))
):
    curso = db.query(models.Curso).filter(models.Curso.id == curso_id).first()
    if not curso:
        raise HTTPException(status_code=404, detail="Curso no encontrado.")

    instructor = db.query(models.Usuario).filter(
        models.Usuario.id == instructor_id,
        models.Usuario.rol == "INSTRUCTOR"
    ).first()
    if not instructor:
        raise HTTPException(status_code=404, detail="Instructor no encontrado.")

    curso.instructor_id = instructor.id
    db.commit()
    db.refresh(curso)
    return formatear_curso(curso)

# Consultar cursos según el rol del usuario autenticado
@router.get("", response_model=List[schemas.CursoOut])
def listar_cursos(
    db: Session = Depends(deps.get_db),
    current_user: models.Usuario = Depends(deps.get_current_user)
):
    # Regla de negocio: Un instructor solamente puede consultar los cursos asignados
    if current_user.rol == "INSTRUCTOR":
        cursos = db.query(models.Curso).filter(models.Curso.instructor_id == current_user.id).all()
    else:
        cursos = db.query(models.Curso).all()
    
    return [formatear_curso(c) for c in cursos]