# Esquemas Pydantic para validar los datos de entrada (JSON) y salida
from pydantic import BaseModel, EmailStr, Field
from typing import Optional
from datetime import datetime

# --- USUARIOS ---
class UsuarioBase(BaseModel):
    nombre: str = Field(..., min_length=2, example="Mabel Chaparro")
    documento: str = Field(..., min_length=5, example="1001234567")
    correo: EmailStr = Field(..., example="mabel@sena.edu.co")

class UsuarioCreate(UsuarioBase):
    password: str = Field(..., min_length=4, example="123456")

class UsuarioOut(UsuarioBase):
    id: int
    rol: str

    class Config:
        from_attributes = True

# --- CURSOS ---
class CursoCreate(BaseModel):
    nombre: str = Field(..., example="Desarrollo Backend con FastAPI")
    codigo: str = Field(..., example="ADSO-101")
    duracion_horas: int = Field(..., gt=0, example=40)
    cupo_maximo: int = Field(..., gt=0, example=25)

class CursoOut(BaseModel):
    id: int
    nombre: str
    codigo: str
    duracion_horas: int
    cupo_maximo: int
    instructor_id: Optional[int]
    instructor: Optional[UsuarioOut] = None
    cupos_ocupados: int = 0

    class Config:
        from_attributes = True

# --- TOKEN JWT ---
class Token(BaseModel):
    access_token: str
    token_type: str
    rol: str
    nombre: str
    id: int