from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker, DeclarativeBase

engine = create_engine(
    "sqlite:///./educontrol.db",
    connect_args={"check_same_thread": False},  # necesario en SQLite con FastAPI
)
SessionLocal = sessionmaker(bind=engine, autoflush=False)

class Base(DeclarativeBase):
    pass

def get_db():
    db = SessionLocal()
    try:
        yield db          # se inyecta en cada endpoint
    finally:
        db.close()        # siempre se cierra la sesión