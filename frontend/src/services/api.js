// # Configuración centralizada para consumir los endpoints de FastAPI con autenticación JWT #
const API_URL = "http://127.0.0.1:8000/api";

// # Función auxiliar que construye las cabeceras HTTP incluyendo el Token Bearer si existe #
export function getAuthHeaders() {
  const token = localStorage.getItem("token");
  return {
    "Content-Type": "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

// # Petición genérica que maneja errores HTTP (400, 401, 403, 404) enviados por FastAPI #
export async function apiFetch(endpoint, options = {}) {
  const response = await fetch(`${API_URL}${endpoint}`, {
    ...options,
    headers: {
      ...getAuthHeaders(),
      ...(options.headers || {}),
    },
  });

  // # Intentamos parsear la respuesta JSON del servidor #
  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    // # Lanzamos el mensaje exacto de error ('detail') que devuelve FastAPI #
    throw new Error(data.detail || `Error HTTP ${response.status}`);
  }

  return data;
}

// # Función especial para Login (OAuth2PasswordRequestForm exige x-www-form-urlencoded) #
export async function loginRequest(correo, password) {
  const formData = new URLSearchParams();
  formData.append("username", correo); // # FastAPI OAuth2 lee el correo en 'username' #
  formData.append("password", password);

  const response = await fetch(`${API_URL}/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: formData,
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.detail || "Credenciales incorrectas");
  }
  return data;
}