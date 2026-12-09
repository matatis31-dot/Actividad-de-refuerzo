# Definición de las tablas en la base de datos y la relación Muchos a Muchos (N:M)
from sqlalchemy import Column, Integer, String, ForeignKey, DateTime, UniqueConstraint
from sqlalchemy.orm import relationship
from datetime import datetime
from app.database import Base

# Tabla de Usuarios (ADMIN, INSTRUCTOR, APRENDIZ)
class Usuario(Base):
    __tablename__ = "usuarios"

    id = Column(Integer, primary_key=True, index=True)
    nombre = Column(String, nullable=False)
    # Regla de negocio: documento y correo únicos
    documento = Column(String, unique=True, index=True, nullable=False)
    correo = Column(String, unique=True, index=True, nullable=False)
    password_hash = Column(String, nullable=False)
    rol = Column(String, nullable=False)  # "ADMIN", "INSTRUCTOR", "APRENDIZ"

    # Relación 1:N -> Un instructor dicta varios cursos
    cursos_dictados = relationship("Curso", back_populates="instructor")
    # Relación con la tabla intermedia de inscripciones
    inscripciones = relationship("Inscripcion", back_populates="aprendiz")


# Tabla de Cursos
class Curso(Base):
    __tablename__ = "cursos"

    id = Column(Integer, primary_key=True, index=True)
    nombre = Column(String, nullable=False)
    # Regla de negocio: código del curso único
    codigo = Column(String, unique=True, index=True, nullable=False)
    duracion_horas = Column(Integer, nullable=False)
    cupo_maximo = Column(Integer, nullable=False)
    
    # Clave foránea del instructor asignado
    instructor_id = Column(Integer, ForeignKey("usuarios.id"), nullable=True)

    # Relaciones
    instructor = relationship("Usuario", back_populates="cursos_dictados")
    inscripciones = relationship("Inscripcion", back_populates="curso")


# Tabla Intermedia (Asociación) para la relación Muchos a Muchos (N:M)
class Inscripcion(Base):
    __tablename__ = "inscripciones"

    id = Column(Integer, primary_key=True, index=True)
    aprendiz_id = Column(Integer, ForeignKey("usuarios.id"), nullable=False)
    curso_id = Column(Integer, ForeignKey("cursos.id"), nullable=False)
    fecha_inscripcion = Column(DateTime, default=datetime.utcnow)

    # Regla de negocio: impide que un aprendiz se inscriba 2 veces en el mismo curso
    __table_args__ = (
        UniqueConstraint("aprendiz_id", "curso_id", name="uq_aprendiz_curso"),
    )

    aprendiz = relationship("Usuario", back_populates="inscripciones")
    curso = relationship("Curso", back_populates="inscripciones")