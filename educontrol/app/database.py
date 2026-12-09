# Importamos las herramientas de SQLAlchemy para conectar con SQLite
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker, declarative_base

# La base de datos educontrol.db está en la raíz del proyecto (un nivel arriba de app/)
SQLALCHEMY_DATABASE_URL = "sqlite:///./educontrol.db"

# Creamos el motor de base de datos
engine = create_engine(
    SQLALCHEMY_DATABASE_URL, connect_args={"check_same_thread": False}
)

# Fábrica de sesiones para interactuar con la BD en cada petición
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

# Clase base para nuestros modelos
Base = declarative_base()