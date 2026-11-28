const API_CLIMA_URL = 'https://api.open-meteo.com/v1/forecast?latitude=21.1236&longitude=-101.6822&current=temperature_2m,relative_humidity_2m,precipitation,wind_speed_10m&timezone=America%2FMexico_City';

function inicializarDatos() {
  if (!localStorage.getItem('ecoleon_usuarios')) {
    const usuariosIniciales = [
      { usuario: 'admin', password: '1234', sector: 'Centro Histórico', rol: 'admin' },
      { usuario: 'juan', password: '1234', sector: 'Jardines de Jerez', rol: 'usuario' },
      { usuario: 'carlos', password: '1234', sector: 'León Moderno', rol: 'tecnico' },
      { usuario: 'ana', password: '1234', sector: 'Campestre', rol: 'inspector' }
    ];
    localStorage.setItem('ecoleon_usuarios', JSON.stringify(usuariosIniciales));
  }

  if (!localStorage.getItem('ecoleon_reportes')) {
    const reportesIniciales = [
      {
        folio: '#REP-2026-089',
        fecha: '02/10/2026',
        autor: 'juan',
        tipo: 'Fuga en vía pública',
        colonia: 'Jardines de Jerez',
        descripcion: 'Fuga de agua potable en toma domiciliaria sobre avenida principal.',
        estado: 'En Proceso'
      },
      {
        folio: '#REP-2026-042',
        fecha: '15/08/2026',
        autor: 'juan',
        tipo: 'Baja presión severa',
        colonia: 'Jardines de Jerez',
        descripcion: 'Disminución de presión durante el turno matutino.',
        estado: 'Resuelto'
      }
    ];
    localStorage.setItem('ecoleon_reportes', JSON.stringify(reportesIniciales));
  }

  if (!localStorage.getItem('ecoleon_consumos')) {
    const consumosIniciales = [
      { periodo: 'Septiembre 2026', consumo: 12.5, meta: 15.0 },
      { periodo: 'Agosto 2026', consumo: 14.1, meta: 15.0 }
    ];
    localStorage.setItem('ecoleon_consumos', JSON.stringify(consumosIniciales));
  }

  if (!localStorage.getItem('ecoleon_servicio')) {
    const servicioInicial = {
      estado: 'Servicio Normal',
      mensaje: 'No hay cortes programados para tu zona esta semana.'
    };
    localStorage.setItem('ecoleon_servicio', JSON.stringify(servicioInicial));
  }
}

function obtenerUsuarios() {
  return JSON.parse(localStorage.getItem('ecoleon_usuarios')) || [];
}

function guardarUsuarios(lista) {
  localStorage.setItem('ecoleon_usuarios', JSON.stringify(lista));
}

function obtenerSesion() {
  const sesion = sessionStorage.getItem('ecoleon_sesion');
  return sesion ? JSON.parse(sesion) : null;
}

function cerrarSesion() {
  sessionStorage.removeItem('ecoleon_sesion');
  window.location.href = '../vistas/login.html';
}

function verificarAccesoProtegido() {
  const ruta = window.location.pathname;
  const esVistaInterna = ruta.includes('dashboard.html') || ruta.includes('reportar-fuga.html') || ruta.includes('historial.html');
  const sesion = obtenerSesion();

  if (esVistaInterna && !sesion) {
    window.location.href = '../vistas/login.html';
    return null;
  }
  return sesion;
}

function registrarUsuario(usuario, password, sector) {
  const usuarios = obtenerUsuarios();
  const usuarioLimpio = usuario.trim().toLowerCase();

  const existe = usuarios.some(u => u.usuario.toLowerCase() === usuarioLimpio);
  if (existe) {
    alert('El nombre de usuario ya está registrado. Elige otro.');
    return false;
  }

  usuarios.push({
    usuario: usuarioLimpio,
    password: password,
    sector: sector,
    rol: 'usuario'
  });

  guardarUsuarios(usuarios);
  return true;
}

function iniciarSesion(usuario, password) {
  const usuarios = obtenerUsuarios();
  const usuarioLimpio = usuario.trim().toLowerCase();

  const encontrado = usuarios.find(
    u => u.usuario.toLowerCase() === usuarioLimpio && u.password === password
  );

  if (!encontrado) {
    alert('Usuario o contraseña incorrectos.');
    return false;
  }

  const sesionActiva = {
    usuario: encontrado.usuario,
    sector: encontrado.sector,
    rol: encontrado.rol
  };

  sessionStorage.setItem('ecoleon_sesion', JSON.stringify(sesionActiva));
  return true;
}

function obtenerEtiquetaRol(rol) {
  const etiquetas = {
    usuario: 'Usuario Ciudadano',
    tecnico: 'Técnico de Cuadrilla',
    inspector: 'Inspector de Red',
    admin: 'Administrador'
  };
  return etiquetas[rol] || rol;
}

function cambiarRolUsuario(nombreUsuario, nuevoRol) {
  const usuarios = obtenerUsuarios();
  const sesion = obtenerSesion();

  if (sesion && sesion.usuario === nombreUsuario && nuevoRol !== 'admin') {
    const totalAdmins = usuarios.filter(u => u.rol === 'admin').length;
    if (totalAdmins <= 1) {
      alert('Debe existir al menos un administrador activo en el sistema.');
      renderizarTablaUsuarios();
      return;
    }
  }

  const actualizados = usuarios.map(u => {
    if (u.usuario === nombreUsuario) {
      return { ...u, rol: nuevoRol };
    }
    return u;
  });

  guardarUsuarios(actualizados);

  if (sesion && sesion.usuario === nombreUsuario) {
    sesion.rol = nuevoRol;
    sessionStorage.setItem('ecoleon_sesion', JSON.stringify(sesion));
    window.location.reload();
    return;
  }

  renderizarTablaUsuarios();
}

function eliminarUsuario(nombreUsuario) {
  const sesion = obtenerSesion();
  if (sesion && sesion.usuario === nombreUsuario) {
    alert('No puedes eliminar tu propia sesión activa.');
    return;
  }

  const usuarios = obtenerUsuarios().filter(u => u.usuario !== nombreUsuario);
  guardarUsuarios(usuarios);
  renderizarTablaUsuarios();
}

function renderizarTablaUsuarios() {
  const tbody = document.querySelector('#tabla-usuarios tbody');
  if (!tbody) return;

  const usuarios = obtenerUsuarios();
  const contador = document.getElementById('admin-total-usuarios');
  if (contador) {
    contador.textContent = usuarios.length + ' usuarios registrados';
  }

  tbody.innerHTML = '';

  usuarios.forEach(u => {
    const tr = document.createElement('tr');
    let claseBadge = 'badge-info';
    if (u.rol === 'admin') claseBadge = 'badge-danger';
    if (u.rol === 'tecnico') claseBadge = 'badge-warning';
    if (u.rol === 'inspector') claseBadge = 'badge-success';

    tr.innerHTML = `
      <td><strong>${u.usuario}</strong></td>
      <td>${u.sector}</td>
      <td><span class="badge ${claseBadge}">${obtenerEtiquetaRol(u.rol)}</span></td>
      <td>
        <select class="inline-select select-rol-usuario" data-usuario="${u.usuario}">
          <option value="usuario" ${u.rol === 'usuario' ? 'selected' : ''}>Usuario Ciudadano</option>
          <option value="tecnico" ${u.rol === 'tecnico' ? 'selected' : ''}>Técnico de Cuadrilla</option>
          <option value="inspector" ${u.rol === 'inspector' ? 'selected' : ''}>Inspector de Red</option>
          <option value="admin" ${u.rol === 'admin' ? 'selected' : ''}>Administrador</option>
        </select>
      </td>
      <td>
        <button type="button" class="btn btn-danger btn-sm btn-eliminar-usuario" data-usuario="${u.usuario}">Eliminar</button>
      </td>
    `;
    tbody.appendChild(tr);
  });

  document.querySelectorAll('.select-rol-usuario').forEach(select => {
    select.addEventListener('change', (e) => {
      const targetUser = e.target.getAttribute('data-usuario');
      const nuevoRol = e.target.value;
      cambiarRolUsuario(targetUser, nuevoRol);
    });
  });

  document.querySelectorAll('.btn-eliminar-usuario').forEach(btn => {
    btn.addEventListener('click', (e) => {
      const targetUser = e.target.getAttribute('data-usuario');
      eliminarUsuario(targetUser);
    });
  });
}

function obtenerReportes() {
  return JSON.parse(localStorage.getItem('ecoleon_reportes')) || [];
}

function agregarReporte(tipo, colonia, descripcion) {
  const reportes = obtenerReportes();
  const sesion = obtenerSesion();
  const fechaActual = new Date().toLocaleDateString('es-MX');
  const nuevoFolio = '#REP-2026-' + String(Math.floor(Math.random() * 900) + 100);

  const nuevoReporte = {
    folio: nuevoFolio,
    fecha: fechaActual,
    autor: sesion ? sesion.usuario : 'anonimo',
    tipo: tipo,
    colonia: colonia,
    descripcion: descripcion,
    estado: 'En Proceso'
  };

  reportes.unshift(nuevoReporte);
  localStorage.setItem('ecoleon_reportes', JSON.stringify(reportes));
}

function cambiarEstadoReporte(folio, nuevoEstado) {
  const reportes = obtenerReportes().map(rep => {
    if (rep.folio === folio) {
      return { ...rep, estado: nuevoEstado };
    }
    return rep;
  });
  localStorage.setItem('ecoleon_reportes', JSON.stringify(reportes));
  cargarTablaHistorial();
}

function cargarTablaHistorial() {
  const tablaBody = document.querySelector('#tabla-reportes tbody');
  if (!tablaBody) return;

  const sesion = obtenerSesion();
  const puedeEditarEstado = sesion && (sesion.rol === 'tecnico' || sesion.rol === 'admin');
  const colAccion = document.getElementById('col-accion-tecnica');

  if (colAccion && puedeEditarEstado) {
    colAccion.classList.remove('hidden');
  }

  const reportes = obtenerReportes();
  tablaBody.innerHTML = '';

  reportes.forEach(rep => {
    const tr = document.createElement('tr');

    let badgeClass = 'badge-warning';
    if (rep.estado === 'Resuelto') badgeClass = 'badge-success';
    if (rep.estado === 'Pendiente') badgeClass = 'badge-danger';

    let celdaAccion = '';
    if (puedeEditarEstado) {
      celdaAccion = `
        <td>
          <select class="inline-select select-estado-reporte" data-folio="${rep.folio}">
            <option value="Pendiente" ${rep.estado === 'Pendiente' ? 'selected' : ''}>Pendiente</option>
            <option value="En Proceso" ${rep.estado === 'En Proceso' ? 'selected' : ''}>En Proceso</option>
            <option value="Resuelto" ${rep.estado === 'Resuelto' ? 'selected' : ''}>Resuelto</option>
          </select>
        </td>
      `;
    }

    tr.innerHTML = `
      <td><strong>${rep.folio}</strong></td>
      <td>${rep.fecha}</td>
      <td>${rep.autor || 'usuario'}</td>
      <td>${rep.tipo}</td>
      <td>${rep.colonia}</td>
      <td>${rep.descripcion || 'Sin detalles'}</td>
      <td><span class="badge ${badgeClass}">${rep.estado}</span></td>
      ${celdaAccion}
    `;
    tablaBody.appendChild(tr);
  });

  if (puedeEditarEstado) {
    document.querySelectorAll('.select-estado-reporte').forEach(select => {
      select.addEventListener('change', (e) => {
        const folio = e.target.getAttribute('data-folio');
        const nuevoEstado = e.target.value;
        cambiarEstadoReporte(folio, nuevoEstado);
      });
    });
  }
}

function obtenerConsumos() {
  return JSON.parse(localStorage.getItem('ecoleon_consumos')) || [];
}

function cargarTablaConsumos() {
  const tbody = document.querySelector('#tabla-consumos tbody');
  if (!tbody) return;

  const consumos = obtenerConsumos();
  tbody.innerHTML = '';

  consumos.forEach(item => {
    const tr = document.createElement('tr');
    const esEficiente = Number(item.consumo) <= Number(item.meta);
    const badgeClass = esEficiente ? 'badge-success' : 'badge-warning';
    const textoEstatus = esEficiente ? 'Eficiente' : 'Sobre Meta';

    tr.innerHTML = `
      <td>${item.periodo}</td>
      <td>${item.consumo} m³</td>
      <td>${item.meta} m³</td>
      <td><span class="badge ${badgeClass}">${textoEstatus}</span></td>
    `;
    tbody.appendChild(tr);
  });
}

async function consultarApiClima() {
  const contenedor = document.getElementById('clima-datos');
  const estado = document.getElementById('clima-estado');
  if (!contenedor || !estado) return;

  estado.textContent = 'Consultando API JSON de Open-Meteo...';
  contenedor.innerHTML = '';

  try {
    const respuesta = await fetch(API_CLIMA_URL);
    if (!respuesta.ok) {
      throw new Error('Error HTTP: ' + respuesta.status);
    }

    const data = await respuesta.json();
    const actual = data.current;

    const recomendacion = actual.precipitation > 0
      ? 'Precipitación activa: se recomienda activar captación pluvial y suspender riego.'
      : 'Sin lluvia registrada: mantener monitoreo de presión y riego controlado.';

    estado.innerHTML = `<span class="badge badge-success">JSON Conectado</span> Última lectura: ${actual.time.replace('T', ' ')} hrs — ${recomendacion}`;

    contenedor.innerHTML = `
      <div class="sub-form">
        <h4>Temperatura Actual</h4>
        <p style="font-size: 1.4rem; font-weight: 800; color: var(--primary-color);">${actual.temperature_2m} °C</p>
      </div>
      <div class="sub-form">
        <h4>Humedad Relativa</h4>
        <p style="font-size: 1.4rem; font-weight: 800; color: var(--secondary-color);">${actual.relative_humidity_2m} %</p>
      </div>
      <div class="sub-form">
        <h4>Precipitación</h4>
        <p style="font-size: 1.4rem; font-weight: 800; color: var(--text-dark);">${actual.precipitation} mm</p>
      </div>
      <div class="sub-form">
        <h4>Velocidad del Viento</h4>
        <p style="font-size: 1.4rem; font-weight: 800; color: var(--text-dark);">${actual.wind_speed_10m} km/h</p>
      </div>
    `;
  } catch (error) {
    estado.innerHTML = `<span class="badge badge-danger">Error de conexión</span> No se pudo obtener el JSON de la API: ${error.message}`;
  }
}

function cargarDashboard(sesion) {
  const saludo = document.getElementById('saludo-usuario');
  if (!saludo) return;

  saludo.textContent = 'Bienvenido, ' + sesion.usuario;
  document.getElementById('sector-usuario').textContent = sesion.sector;
  document.getElementById('badge-rol').textContent = obtenerEtiquetaRol(sesion.rol);

  const reportes = obtenerReportes();
  const resueltos = reportes.filter(r => r.estado === 'Resuelto').length;
  const enProceso = reportes.filter(r => r.estado !== 'Resuelto').length;

  document.getElementById('dash-total-reportes').textContent = reportes.length;
  document.getElementById('dash-detalle-reportes').textContent = resueltos + ' resuelto(s) / ' + enProceso + ' pendiente(s)';

  const consumos = obtenerConsumos();
  if (consumos.length > 0) {
    document.getElementById('dash-consumo-valor').textContent = consumos[0].consumo + ' m³';
    document.getElementById('dash-consumo-meta').textContent = 'Meta recomendada: ' + consumos[0].meta + ' m³';
  }

  const servicio = JSON.parse(localStorage.getItem('ecoleon_servicio'));
  if (servicio) {
    const badgeServicio = document.getElementById('dash-servicio-badge');
    badgeServicio.textContent = servicio.estado;
    badgeServicio.className = 'badge';
    if (servicio.estado === 'Servicio Normal') {
      badgeServicio.classList.add('badge-success');
    } else if (servicio.estado === 'Baja Presión') {
      badgeServicio.classList.add('badge-warning');
    } else {
      badgeServicio.classList.add('badge-danger');
    }
    document.getElementById('dash-servicio-detalle').textContent = servicio.mensaje;
  }

  if (sesion.rol === 'usuario') {
    document.getElementById('panel-usuario').classList.remove('hidden');
  } else if (sesion.rol === 'tecnico') {
    document.getElementById('panel-tecnico').classList.remove('hidden');
  } else if (sesion.rol === 'inspector') {
    document.getElementById('panel-inspector').classList.remove('hidden');
  } else if (sesion.rol === 'admin') {
    document.getElementById('panel-admin').classList.remove('hidden');
    renderizarTablaUsuarios();
  }

  consultarApiClima();
}

document.addEventListener('DOMContentLoaded', () => {
  inicializarDatos();
  const sesion = verificarAccesoProtegido();

  const btnLogout = document.getElementById('btn-logout');
  if (btnLogout) {
    btnLogout.addEventListener('click', (e) => {
      e.preventDefault();
      cerrarSesion();
    });
  }

  const btnActualizarClima = document.getElementById('btn-actualizar-clima');
  if (btnActualizarClima) {
    btnActualizarClima.addEventListener('click', consultarApiClima);
  }

  const formRegistro = document.getElementById('form-registro');
  if (formRegistro) {
    formRegistro.addEventListener('submit', (e) => {
      e.preventDefault();
      const usuario = document.getElementById('usuario-reg').value;
      const password = document.getElementById('pass-reg').value;
      const sector = document.getElementById('sector-reg').value;

      if (registrarUsuario(usuario, password, sector)) {
        alert('Cuenta creada correctamente con el rol de Usuario.');
        window.location.href = '../vistas/login.html';
      }
    });
  }

  const formLogin = document.getElementById('form-login');
  if (formLogin) {
    formLogin.addEventListener('submit', (e) => {
      e.preventDefault();
      const usuario = document.getElementById('usuario-login').value;
      const password = document.getElementById('password-login').value;

      if (iniciarSesion(usuario, password)) {
        window.location.href = '../vistas/dashboard.html';
      }
    });
  }

  const formReporte = document.getElementById('form-reporte');
  if (formReporte) {
    formReporte.addEventListener('submit', (e) => {
      e.preventDefault();
      const tipoSelect = document.getElementById('tipo-incidencia');
      const tipoTexto = tipoSelect.options[tipoSelect.selectedIndex].text;
      const colonia = document.getElementById('colonia').value;
      const descripcion = document.getElementById('descripcion').value;

      agregarReporte(tipoTexto, colonia, descripcion);
      alert('Reporte registrado con éxito.');
      window.location.href = '../vistas/historial.html';
    });
  }

  const formEstadoServicio = document.getElementById('form-estado-servicio');
  if (formEstadoServicio) {
    formEstadoServicio.addEventListener('submit', (e) => {
      e.preventDefault();
      const estado = document.getElementById('nuevo-estado-servicio').value;
      const mensaje = document.getElementById('nuevo-mensaje-servicio').value;
      localStorage.setItem('ecoleon_servicio', JSON.stringify({ estado: estado, mensaje: mensaje }));
      alert('Estado del servicio actualizado en todo el sistema.');
      window.location.reload();
    });
  }

  const formRegistrarConsumo = document.getElementById('form-registrar-consumo');
  if (formRegistrarConsumo) {
    formRegistrarConsumo.addEventListener('submit', (e) => {
      e.preventDefault();
      const periodo = document.getElementById('periodo-consumo').value;
      const consumo = parseFloat(document.getElementById('valor-consumo').value);
      const meta = parseFloat(document.getElementById('meta-consumo').value);

      const consumos = obtenerConsumos();
      consumos.unshift({ periodo: periodo, consumo: consumo, meta: meta });
      localStorage.setItem('ecoleon_consumos', JSON.stringify(consumos));
      alert('Lectura de consumo registrada.');
      window.location.reload();
    });
  }

  if (sesion) {
    cargarDashboard(sesion);
  }
  cargarTablaConsumos();
  cargarTablaHistorial();
});