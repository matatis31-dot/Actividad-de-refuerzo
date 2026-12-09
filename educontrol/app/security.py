# Funciones criptográficas: encriptación de contraseñas y creación de JWT
from datetime import datetime, timedelta
from jose import jwt
from passlib.context import CryptContext

# Configuración del JWT
SECRET_KEY = "clave_super_secreta_educontrol_sena_2026"
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 60

# Configuración de bcrypt para hashear contraseñas
pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")

# Verifica si la contraseña ingresada coincide con el hash de la BD
def verificar_password(plain_password: str, hashed_password: str) -> bool:
    return pwd_context.verify(plain_password, hashed_password)

# Encripta una contraseña en texto plano
def obtener_password_hash(password: str) -> str:
    return pwd_context.hash(password)

# Genera el Token JWT firmado con fecha de expiración
def crear_access_token(data: dict) -> str:
    to_encode = data.copy()
    expire = datetime.utcnow() + timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    to_encode.update({"exp": expire})
    return jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)