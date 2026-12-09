# Punto de entrada principal: une todos los routers, activa CORS y crea el Admin inicial
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import RedirectResponse  # <--- 1. Agrega esta importación arriba
from app.database import engine, SessionLocal
from app import models, security
from app.routers import auth, usuarios, cursos, inscripciones

# Crea las tablas en educontrol.db si no existen
models.Base.metadata.create_all(bind=engine)

app = FastAPI(
    title="EduControl API - Gestión de Aprendices y Cursos",
    description="API REST con relación N:M, autenticación JWT y control de roles (RBAC).",
    version="1.0.0"
)

# Permitir peticiones desde el frontend HTML
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Incluimos cada módulo de rutas bajo el prefijo /api
app.include_router(auth.router, prefix="/api")
app.include_router(usuarios.router, prefix="/api")
app.include_router(cursos.router, prefix="/api")
app.include_router(inscripciones.router, prefix="/api")

# <--- 2. Pega aquí la redirección automática a Swagger
@app.get("/", include_in_schema=False)
def root():
    return RedirectResponse(url="/docs")

# Crea automáticamente el usuario Administrador por defecto al arrancar
@app.on_event("startup")
def crear_admin_inicial():
    db = SessionLocal()
    admin_existe = db.query(models.Usuario).filter(models.Usuario.rol == "ADMIN").first()
    if not admin_existe:
        admin = models.Usuario(
            nombre="Administrador Principal",
            documento="00000000",
            correo="admin@educontrol.com",
            password_hash=security.obtener_password_hash("admin123"),
            rol="ADMIN"
        )
        db.add(admin)
        db.commit()
    db.close()