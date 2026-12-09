// # Componente principal de EduControl: maneja Login, Registro, JWT y Paneles por Rol #
import { useState, useEffect } from "react";
import { apiFetch, loginRequest } from "./services/api";

export default function App() {
  // # Estados de sesión del usuario autenticado (guardados en localStorage) #
  const [token, setToken] = useState(localStorage.getItem("token") || "");
  const [rol, setRol] = useState(localStorage.getItem("rol") || "");
  const [nombreUsuario, setNombreUsuario] = useState(localStorage.getItem("nombre") || "");

  // # Estado para mostrar mensajes de éxito (verde) o error (rojo) en pantalla #
  const [alerta, setAlerta] = useState({ texto: "", tipo: "" });

  // # Estados para almacenar los registros traídos desde la base de datos #
  const [cursos, setCursos] = useState([]);
  const [usuarios, setUsuarios] = useState([]); // # Lista de todos los registros (solo ADMIN) #
  const [misInscripciones, setMisInscripciones] = useState([]); // # Cursos del APRENDIZ #
  const [aprendicesCurso, setAprendicesCurso] = useState([]); // # Aprendices inscritos en un curso #
  const [cursoSeleccionado, setCursoSeleccionado] = useState(null);

  // # Estados de formularios: Login y Registro de Aprendiz #
  const [loginData, setLoginData] = useState({ correo: "", password: "" });
  const [regData, setRegData] = useState({ nombre: "", documento: "", correo: "", password: "" });

  // # Estados de formularios exclusivos del ADMIN #
  const [instData, setInstData] = useState({ nombre: "", documento: "", correo: "", password: "" });
  const [cursoData, setCursoData] = useState({ nombre: "", codigo: "", duracion_horas: "", cupo_maximo: "" });
  const [asignacion, setAsignacion] = useState({ cursoId: "", instructorId: "" });

  // # Función para mostrar notificaciones temporales #
  const notificar = (texto, tipo = "success") => {
    setAlerta({ texto, tipo });
    setTimeout(() => setAlerta({ texto: "", tipo: "" }), 5000);
  };

  // # Cargar automáticamente los datos del dashboard cada vez que cambia el token o el rol #
  useEffect(() => {
    if (token) {
      cargarDatosSegunRol();
    }
  }, [token, rol]);

  // # Consulta los endpoints permitidos según el rol del usuario autenticado #
  const cargarDatosSegunRol = async () => {
    try {
      // # 1. Todos los roles consultan /api/cursos (el backend filtra si es INSTRUCTOR) #
      const listaCursos = await apiFetch("/cursos");
      setCursos(listaCursos);

      // # 2. Si es ADMIN, cargamos todos los usuarios registrados (Instructores y Aprendices) #
      if (rol === "ADMIN") {
        const listaUsuarios = await apiFetch("/admin/usuarios");
        setUsuarios(listaUsuarios);
      }

      // # 3. Si es APRENDIZ, cargamos sus inscripciones propias #
      if (rol === "APRENDIZ") {
        const inscritas = await apiFetch("/mis-inscripciones");
        setMisInscripciones(inscritas);
      }
    } catch (error) {
      notificar(error.message, "danger");
      // # Si el token expiró o es inválido (401), cerramos sesión automáticamente #
      if (error.message.includes("Token") || error.message.includes("401")) {
        cerrarSesion();
      }
    }
  };

  // # ================= ACCIONES DE AUTENTICACIÓN ================= #

  // # Req 1: Registrar nuevo aprendiz #
  const handleRegistroAprendiz = async (e) => {
    e.preventDefault();
    try {
      await apiFetch("/auth/registro-aprendiz", {
        method: "POST",
        body: JSON.stringify(regData),
      });
      notificar("Aprendiz registrado exitosamente. Ahora inicia sesión.", "success");
      setRegData({ nombre: "", documento: "", correo: "", password: "" });
    } catch (error) {
      notificar(error.message, "danger");
    }
  };

  // # Req 3: Iniciar sesión y guardar el Token JWT #
  const handleLogin = async (e) => {
    e.preventDefault();
    try {
      const data = await loginRequest(loginData.correo, loginData.password);
      localStorage.setItem("token", data.access_token);
      localStorage.setItem("rol", data.rol);
      localStorage.setItem("nombre", data.nombre);

      setToken(data.access_token);
      setRol(data.rol);
      setNombreUsuario(data.nombre);
      setLoginData({ correo: "", password: "" });
      notificar(`Bienvenido ${data.nombre} (Rol: ${data.rol})`, "success");
    } catch (error) {
      notificar(error.message, "danger");
    }
  };

  // # Cerrar sesión y limpiar el almacenamiento local #
  const cerrarSesion = () => {
    localStorage.clear();
    setToken("");
    setRol("");
    setNombreUsuario("");
    setCursos([]);
    setUsuarios([]);
    setMisInscripciones([]);
    setCursoSeleccionado(null);
  };

  // # ================= ACCIONES DEL ADMINISTRADOR ================= #

  // # Req 2: Crear cuenta de Instructor #
  const handleCrearInstructor = async (e) => {
    e.preventDefault();
    try {
      await apiFetch("/admin/instructores", {
        method: "POST",
        body: JSON.stringify(instData),
      });
      notificar("Instructor creado correctamente.", "success");
      setInstData({ nombre: "", documento: "", correo: "", password: "" });
      cargarDatosSegunRol();
    } catch (error) {
      notificar(error.message, "danger");
    }
  };

  // # Req 4: Crear nuevo Curso #
  const handleCrearCurso = async (e) => {
    e.preventDefault();
    try {
      await apiFetch("/cursos", {
        method: "POST",
        body: JSON.stringify({
          ...cursoData,
          duracion_horas: parseInt(cursoData.duracion_horas),
          cupo_maximo: parseInt(cursoData.cupo_maximo),
        }),
      });
      notificar("Curso creado correctamente.", "success");
      setCursoData({ nombre: "", codigo: "", duracion_horas: "", cupo_maximo: "" });
      cargarDatosSegunRol();
    } catch (error) {
      notificar(error.message, "danger");
    }
  };

  // # Req 5: Asignar un Instructor a un Curso #
  const handleAsignarInstructor = async (e) => {
    e.preventDefault();
    if (!asignacion.cursoId || !asignacion.instructorId) return;
    try {
      await apiFetch(`/cursos/${asignacion.cursoId}/asignar-instructor/${asignacion.instructorId}`, {
        method: "PUT",
      });
      notificar("Instructor asignado al curso.", "success");
      cargarDatosSegunRol();
    } catch (error) {
      notificar(error.message, "danger");
    }
  };

  // # ================= ACCIONES DE INSCRIPCIÓN Y CONSULTA ================= #

  // # Req 6: Inscribir Aprendiz autenticado en un curso disponible #
  const handleInscribirse = async (cursoId) => {
    try {
      const res = await apiFetch(`/cursos/${cursoId}/inscribir`, { method: "POST" });
      notificar(res.mensaje, "success");
      cargarDatosSegunRol();
    } catch (error) {
      notificar(error.message, "danger");
    }
  };

  // # Req 7: Ver aprendices matriculados en un curso (ADMIN o INSTRUCTOR asignado) #
  const handleVerAprendices = async (curso) => {
    try {
      const lista = await apiFetch(`/cursos/${curso.id}/aprendices`);
      setAprendicesCurso(lista);
      setCursoSeleccionado(curso);
    } catch (error) {
      notificar(error.message, "danger");
    }
  };

  // # Filtramos solo los usuarios con rol INSTRUCTOR para el selector de asignación #
  const listaInstructores = usuarios.filter((u) => u.rol === "INSTRUCTOR");

  return (
    <div className="bg-light min-vh-100">
      {/* # BARRA DE NAVEGACIÓN SUPERIOR # */}
      <nav className="navbar navbar-dark bg-primary px-4 shadow-sm">
        <span className="navbar-brand fw-bold">🎓 EduControl - React + FastAPI</span>
        {token && (
          <div className="d-flex align-items-center gap-3 text-white">
            <span className="badge bg-warning text-dark fs-6">{rol}</span>
            <span>{nombreUsuario}</span>
            <button className="btn btn-sm btn-outline-light" onClick={cerrarSesion}>
              Cerrar Sesión
            </button>
          </div>
        )}
      </nav>

      <div className="container py-4">
        {/* # ALERTA DINÁMICA DE RESPUESTAS DEL SERVIDOR # */}
        {alerta.texto && (
          <div className={`alert alert-${alerta.tipo} shadow-sm`} role="alert">
            {alerta.texto}
          </div>
        )}

        {/* # ==================== VISTA 1: LOGIN Y REGISTRO (SIN TOKEN) ==================== # */}
        {!token ? (
          <div className="row justify-content-center mt-4">
            {/* # Formulario de Inicio de Sesión # */}
            <div className="col-md-5 mb-4">
              <div className="card shadow-sm">
                <div className="card-header bg-dark text-white fw-bold">Iniciar Sesión (JWT)</div>
                <div className="card-body">
                  <form onSubmit={handleLogin}>
                    <div className="mb-3">
                      <label className="form-label">Correo</label>
                      <input
                        type="email"
                        className="form-control"
                        placeholder="admin@educontrol.com"
                        value={loginData.correo}
                        onChange={(e) => setLoginData({ ...loginData, correo: e.target.value })}
                        required
                      />
                    </div>
                    <div className="mb-3">
                      <label className="form-label">Contraseña</label>
                      <input
                        type="password"
                        className="form-control"
                        placeholder="admin123"
                        value={loginData.password}
                        onChange={(e) => setLoginData({ ...loginData, password: e.target.value })}
                        required
                      />
                    </div>
                    <button type="submit" className="btn btn-primary w-100">
                      Ingresar al Sistema
                    </button>
                  </form>
                  <div className="mt-3 p-2 bg-light border rounded small">
                    <strong>Admin por defecto:</strong> admin@educontrol.com / admin123
                  </div>
                </div>
              </div>
            </div>

            {/* # Formulario de Registro de Aprendiz # */}
            <div className="col-md-5 mb-4">
              <div className="card shadow-sm">
                <div className="card-header bg-success text-white fw-bold">
                  Registro de Nuevo Aprendiz
                </div>
                <div className="card-body">
                  <form onSubmit={handleRegistroAprendiz}>
                    <div className="mb-2">
                      <label className="form-label">Nombre Completo</label>
                      <input
                        type="text"
                        className="form-control"
                        value={regData.nombre}
                        onChange={(e) => setRegData({ ...regData, nombre: e.target.value })}
                        required
                      />
                    </div>
                    <div className="mb-2">
                      <label className="form-label">Documento</label>
                      <input
                        type="text"
                        className="form-control"
                        value={regData.documento}
                        onChange={(e) => setRegData({ ...regData, documento: e.target.value })}
                        required
                      />
                    </div>
                    <div className="mb-2">
                      <label className="form-label">Correo</label>
                      <input
                        type="email"
                        className="form-control"
                        value={regData.correo}
                        onChange={(e) => setRegData({ ...regData, correo: e.target.value })}
                        required
                      />
                    </div>
                    <div className="mb-3">
                      <label className="form-label">Contraseña</label>
                      <input
                        type="password"
                        className="form-control"
                        value={regData.password}
                        onChange={(e) => setRegData({ ...regData, password: e.target.value })}
                        required
                      />
                    </div>
                    <button type="submit" className="btn btn-success w-100">
                      Registrar Aprendiz
                    </button>
                  </form>
                </div>
              </div>
            </div>
          </div>
        ) : (
          /* # ==================== VISTA 2: DASHBOARD SEGÚN ROL AUTENTICADO ==================== # */
          <div>
            {/* # VISOR DEL TOKEN JWT ACTUAL (Útil para verificar sesión y copiar el token) # */}
            <div className="card mb-4 border-secondary">
              <div className="card-body py-2 d-flex justify-content-between align-items-center flex-wrap gap-2">
                <small className="text-muted text-truncate" style={{ maxWidth: "80%" }}>
                  <strong>🔑 Token JWT Activo:</strong> {token}
                </small>
                <button
                  className="btn btn-sm btn-outline-secondary"
                  onClick={() => {
                    navigator.clipboard.writeText(token);
                    notificar("Token JWT copiado al portapapeles", "info");
                  }}
                >
                  Copiar Token
                </button>
              </div>
            </div>

            {/* # -------------------- PANEL EXCLUSIVO DEL ROL: ADMIN -------------------- # */}
            {rol === "ADMIN" && (
              <>
                <div className="row mb-4">
                  {/* # 1. Crear Instructor # */}
                  <div className="col-md-4 mb-3">
                    <div className="card shadow-sm h-100">
                      <div className="card-header bg-secondary text-white fw-bold">
                        1. Crear Instructor
                      </div>
                      <div className="card-body">
                        <form onSubmit={handleCrearInstructor}>
                          <input
                            type="text"
                            className="form-control mb-2"
                            placeholder="Nombre completo"
                            value={instData.nombre}
                            onChange={(e) => setInstData({ ...instData, nombre: e.target.value })}
                            required
                          />
                          <input
                            type="text"
                            className="form-control mb-2"
                            placeholder="Documento"
                            value={instData.documento}
                            onChange={(e) => setInstData({ ...instData, documento: e.target.value })}
                            required
                          />
                          <input
                            type="email"
                            className="form-control mb-2"
                            placeholder="Correo"
                            value={instData.correo}
                            onChange={(e) => setInstData({ ...instData, correo: e.target.value })}
                            required
                          />
                          <input
                            type="password"
                            className="form-control mb-2"
                            placeholder="Contraseña"
                            value={instData.password}
                            onChange={(e) => setInstData({ ...instData, password: e.target.value })}
                            required
                          />
                          <button type="submit" className="btn btn-secondary w-100">
                            Guardar Instructor
                          </button>
                        </form>
                      </div>
                    </div>
                  </div>

                  {/* # 2. Crear Curso # */}
                  <div className="col-md-4 mb-3">
                    <div className="card shadow-sm h-100">
                      <div className="card-header bg-primary text-white fw-bold">
                        2. Crear Curso
                      </div>
                      <div className="card-body">
                        <form onSubmit={handleCrearCurso}>
                          <input
                            type="text"
                            className="form-control mb-2"
                            placeholder="Nombre del curso"
                            value={cursoData.nombre}
                            onChange={(e) => setCursoData({ ...cursoData, nombre: e.target.value })}
                            required
                          />
                          <input
                            type="text"
                            className="form-control mb-2"
                            placeholder="Código único (ej: ADSO-01)"
                            value={cursoData.codigo}
                            onChange={(e) => setCursoData({ ...cursoData, codigo: e.target.value })}
                            required
                          />
                          <input
                            type="number"
                            className="form-control mb-2"
                            placeholder="Duración (horas)"
                            value={cursoData.duracion_horas}
                            onChange={(e) =>
                              setCursoData({ ...cursoData, duracion_horas: e.target.value })
                            }
                            required
                          />
                          <input
                            type="number"
                            className="form-control mb-2"
                            placeholder="Cupo máximo"
                            value={cursoData.cupo_maximo}
                            onChange={(e) =>
                              setCursoData({ ...cursoData, cupo_maximo: e.target.value })
                            }
                            required
                          />
                          <button type="submit" className="btn btn-primary w-100">
                            Crear Curso
                          </button>
                        </form>
                      </div>
                    </div>
                  </div>

                  {/* # 3. Asignar Instructor a Curso # */}
                  <div className="col-md-4 mb-3">
                    <div className="card shadow-sm h-100">
                      <div className="card-header bg-dark text-white fw-bold">
                        3. Asignar Instructor
                      </div>
                      <div className="card-body">
                        <form onSubmit={handleAsignarInstructor}>
                          <label className="form-label">Curso:</label>
                          <select
                            className="form-select mb-2"
                            value={asignacion.cursoId}
                            onChange={(e) =>
                              setAsignacion({ ...asignacion, cursoId: e.target.value })
                            }
                            required
                          >
                            <option value="">-- Selecciona un curso --</option>
                            {cursos.map((c) => (
                              <option key={c.id} value={c.id}>
                                {c.codigo} - {c.nombre}
                              </option>
                            ))}
                          </select>

                          <label className="form-label">Instructor:</label>
                          <select
                            className="form-select mb-3"
                            value={asignacion.instructorId}
                            onChange={(e) =>
                              setAsignacion({ ...asignacion, instructorId: e.target.value })
                            }
                            required
                          >
                            <option value="">-- Selecciona un instructor --</option>
                            {listaInstructores.map((inst) => (
                              <option key={inst.id} value={inst.id}>
                                {inst.nombre} ({inst.documento})
                              </option>
                            ))}
                          </select>

                          <button type="submit" className="btn btn-dark w-100">
                            Asignar Instructor
                          </button>
                        </form>
                      </div>
                    </div>
                  </div>
                </div>

                {/* # TABLA DE TODOS LOS USUARIOS REGISTRADOS EN LA BD (SOLO ADMIN) # */}
                <div className="card shadow-sm mb-4">
                  <div className="card-header bg-dark text-white fw-bold">
                    📋 Usuarios Registrados en el Sistema ({usuarios.length})
                  </div>
                  <div className="card-body table-responsive">
                    <table className="table table-sm table-striped align-middle">
                      <thead>
                        <tr>
                          <th>ID</th>
                          <th>Nombre</th>
                          <th>Documento</th>
                          <th>Correo</th>
                          <th>Rol</th>
                        </tr>
                      </thead>
                      <tbody>
                        {usuarios.map((u) => (
                          <tr key={u.id}>
                            <td>{u.id}</td>
                            <td>{u.nombre}</td>
                            <td>{u.documento}</td>
                            <td>{u.correo}</td>
                            <td>
                              <span
                                className={`badge ${
                                  u.rol === "ADMIN"
                                    ? "bg-danger"
                                    : u.rol === "INSTRUCTOR"
                                    ? "bg-primary"
                                    : "bg-success"
                                }`}
                              >
                                {u.rol}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </>
            )}

            {/* # -------------------- TABLA DE CURSOS (PARA TODOS LOS ROLES) -------------------- # */}
            <div className="card shadow-sm mb-4">
              <div className="card-header bg-white fw-bold d-flex justify-content-between align-items-center">
                <span>
                  {rol === "INSTRUCTOR"
                    ? "📚 Mis Cursos Asignados"
                    : rol === "APRENDIZ"
                    ? "📚 Cursos Disponibles para Inscripción"
                    : "📚 Todos los Cursos Registrados"}
                </span>
                <button className="btn btn-sm btn-outline-primary" onClick={cargarDatosSegunRol}>
                  🔄 Actualizar Datos
                </button>
              </div>
              <div className="card-body table-responsive">
                <table className="table table-hover align-middle">
                  <thead className="table-light">
                    <tr>
                      <th>Código</th>
                      <th>Nombre del Curso</th>
                      <th>Duración</th>
                      <th>Instructor</th>
                      <th>Cupos</th>
                      <th>Acciones</th>
                    </tr>
                  </thead>
                  <tbody>
                    {cursos.length === 0 ? (
                      <tr>
                        <td colSpan="6" className="text-center text-muted">
                          No hay cursos disponibles para mostrar.
                        </td>
                      </tr>
                    ) : (
                      cursos.map((c) => {
                        const sinCupo = c.cupos_ocupados >= c.cupo_maximo;
                        // # Verificamos si el aprendiz ya está inscrito en este curso #
                        const yaInscrito = misInscripciones.some((ins) => ins.id === c.id);

                        return (
                          <tr key={c.id}>
                            <td>
                              <span className="badge bg-dark">{c.codigo}</span>
                            </td>
                            <td className="fw-semibold">{c.nombre}</td>
                            <td>{c.duracion_horas} hrs</td>
                            <td>{c.instructor ? c.instructor.nombre : "Sin asignar"}</td>
                            <td>
                              <span className={`badge ${sinCupo ? "bg-danger" : "bg-secondary"}`}>
                                {c.cupos_ocupados} / {c.cupo_maximo}
                              </span>
                            </td>
                            <td>
                              {/* # Acción para APRENDIZ: Inscribirse # */}
                              {rol === "APRENDIZ" && (
                                <button
                                  className="btn btn-sm btn-success"
                                  disabled={sinCupo || yaInscrito}
                                  onClick={() => handleInscribirse(c.id)}
                                >
                                  {yaInscrito
                                    ? "Ya Inscrito"
                                    : sinCupo
                                    ? "Cupo Lleno"
                                    : "Inscribirme"}
                                </button>
                              )}

                              {/* # Acción para ADMIN e INSTRUCTOR: Ver Aprendices del curso # */}
                              {(rol === "ADMIN" || rol === "INSTRUCTOR") && (
                                <button
                                  className="btn btn-sm btn-info"
                                  onClick={() => handleVerAprendices(c)}
                                >
                                  Ver Aprendices ({c.cupos_ocupados})
                                </button>
                              )}
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* # -------------------- PANEL APRENDIZ: MIS INSCRIPCIONES -------------------- # */}
            {rol === "APRENDIZ" && (
              <div className="card shadow-sm mb-4 border-success">
                <div className="card-header bg-success text-white fw-bold">
                  ✅ Mis Cursos Inscritos ({misInscripciones.length})
                </div>
                <div className="card-body">
                  {misInscripciones.length === 0 ? (
                    <p className="text-muted mb-0">Aún no te has inscrito en ningún curso.</p>
                  ) : (
                    <ul className="list-group">
                      {misInscripciones.map((curso) => (
                        <li
                          key={curso.id}
                          className="list-group-item d-flex justify-content-between align-items-center"
                        >
                          <div>
                            <span className="badge bg-dark me-2">{curso.codigo}</span>
                            <strong>{curso.nombre}</strong> — Duración: {curso.duracion_horas} hrs
                          </div>
                          <span className="text-muted small">
                            Instructor: {curso.instructor ? curso.instructor.nombre : "Pendiente"}
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            )}

            {/* # -------------------- PANEL VER APRENDICES DE UN CURSO -------------------- # */}
            {cursoSeleccionado && (rol === "ADMIN" || rol === "INSTRUCTOR") && (
              <div className="card shadow-sm border-info mb-4">
                <div className="card-header bg-info text-dark fw-bold d-flex justify-content-between">
                  <span>
                    👥 Aprendices Matriculados en: {cursoSeleccionado.codigo} -{" "}
                    {cursoSeleccionado.nombre}
                  </span>
                  <button
                    className="btn-close"
                    onClick={() => setCursoSeleccionado(null)}
                  ></button>
                </div>
                <div className="card-body">
                  {aprendicesCurso.length === 0 ? (
                    <p className="text-muted mb-0">
                      Este curso todavía no tiene aprendices inscritos.
                    </p>
                  ) : (
                    <table className="table table-sm mb-0">
                      <thead>
                        <tr>
                          <th>ID</th>
                          <th>Nombre del Aprendiz</th>
                          <th>Documento</th>
                          <th>Correo</th>
                        </tr>
                      </thead>
                      <tbody>
                        {aprendicesCurso.map((ap) => (
                          <tr key={ap.id}>
                            <td>{ap.id}</td>
                            <td>{ap.nombre}</td>
                            <td>{ap.documento}</td>
                            <td>{ap.correo}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}