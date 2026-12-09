# Rutas de matrículas y consultas de relación Muchos a Muchos (N:M)
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List
from app import models, schemas, deps
from app.routers.cursos import formatear_curso

router = APIRouter(tags=["Inscripciones"])

# Req 6: Inscribir aprendices en los cursos disponibles
@router.post("/cursos/{curso_id}/inscribir")
def inscribir_aprendiz(
    curso_id: int,
    db: Session = Depends(deps.get_db),
    current_user: models.Usuario = Depends(deps.requerir_rol(["APRENDIZ"]))
):
    curso = db.query(models.Curso).filter(models.Curso.id == curso_id).first()
    if not curso:
        raise HTTPException(status_code=404, detail="Curso no encontrado.")

    # Regla de negocio: Un aprendiz no puede inscribirse dos veces en el mismo curso
    ya_inscrito = db.query(models.Inscripcion).filter(
        models.Inscripcion.aprendiz_id == current_user.id,
        models.Inscripcion.curso_id == curso_id
    ).first()
    if ya_inscrito:
        raise HTTPException(status_code=400, detail="Ya estás inscrito en este curso.")

    # Regla de negocio: Validar que no haya alcanzado su capacidad máxima
    inscritos_actuales = db.query(models.Inscripcion).filter(models.Inscripcion.curso_id == curso_id).count()
    if inscritos_actuales >= curso.cupo_maximo:
        raise HTTPException(status_code=400, detail="El curso ha alcanzado su cupo máximo.")

    nueva_inscripcion = models.Inscripcion(aprendiz_id=current_user.id, curso_id=curso_id)
    db.add(nueva_inscripcion)
    db.commit()
    return {"mensaje": f"Inscripción exitosa al curso '{curso.nombre}'"}

# Req 7: Consultar los aprendices inscritos en un curso
@router.get("/cursos/{curso_id}/aprendices", response_model=List[schemas.UsuarioOut])
def ver_aprendices_de_curso(
    curso_id: int,
    db: Session = Depends(deps.get_db),
    current_user: models.Usuario = Depends(deps.requerir_rol(["ADMIN", "INSTRUCTOR"]))
):
    curso = db.query(models.Curso).filter(models.Curso.id == curso_id).first()
    if not curso:
        raise HTTPException(status_code=404, detail="Curso no encontrado.")

    # Regla de negocio: Un instructor solamente puede consultar sus cursos asignados
    if current_user.rol == "INSTRUCTOR" and curso.instructor_id != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="No tienes permiso para ver los aprendices de un curso que no dictas."
        )

    return [inscripcion.aprendiz for inscripcion in curso.inscripciones]

# Req 8: Consultar los cursos en los que está inscrito el aprendiz autenticado
@router.get("/mis-inscripciones", response_model=List[schemas.CursoOut])
def ver_mis_inscripciones(
    db: Session = Depends(deps.get_db),
    current_user: models.Usuario = Depends(deps.requerir_rol(["APRENDIZ"]))
):
    # Regla de negocio: Un aprendiz solamente puede consultar sus propias inscripciones
    inscripciones = db.query(models.Inscripcion).filter(
        models.Inscripcion.aprendiz_id == current_user.id
    ).all()
    
    return [formatear_curso(ins.curso) for ins in inscripciones]