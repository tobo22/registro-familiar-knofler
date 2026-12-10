// Control Familiar - app.js v10
// Solución Multi-Plataforma: Compatibilidad Total (iOS, Android, PC), Búsqueda, Filtros, CSV, Edición y Corrección "Familia Familia"

const CLAVES = {
    configuracion: 'registroFamiliar_configuracion',
    configuracionAlt: 'configuracion',
    familiares: 'registroFamiliar_familiares',
    gastos: 'registroFamiliar_gastos'
};

const CATEGORIAS = {
    gasto: [
        'Supermercado / Alimentos',
        'Servicios (Luz, Agua, Gas, Internet)',
        'Vivienda (Alquiler, Expensas, Mantenimiento)',
        'Salud y Farmacia',
        'Transporte / Combustible',
        'Educación',
        'Entretenimiento / Ocio',
        'Ropa y Calzado',
        'Otros Gastos'
    ],
    ingreso: [
        'Sueldo / Salario',
        'Honorarios / Trabajo Independiente',
        'Ventas / Negocio',
        'Inversiones / Rendimientos',
        'Regalo / Transferencia',
        'Reembolso / Devolución',
        'Otros Ingresos'
    ]
};

const $ = id => document.getElementById(id);

function obtenerStorage(clave, valorPredeterminado) {
    try {
        const datos = localStorage.getItem(clave);
        return datos ? JSON.parse(datos) : valorPredeterminado;
    } catch (e) {
        return valorPredeterminado;
    }
}

function guardarStorage(clave, datos) {
    try {
        localStorage.setItem(clave, JSON.stringify(datos));
    } catch (e) {
        console.error('Error al guardar en localStorage:', e);
    }
}

// Obtener Configuración Híbrida
function obtenerConfiguracionFamilia() {
    let conf = obtenerStorage(CLAVES.configuracion, null);
    if (!conf) conf = obtenerStorage(CLAVES.configuracionAlt, null);
    if (!conf) return { nombreFamilia: '' };
    const nom = conf.nombreFamilia || conf.familia || '';
    return { nombreFamilia: nom };
}

// Obtener Integrantes Híbridos
function obtenerIntegrantesFamilia() {
    let fams = obtenerStorage(CLAVES.familiares, null);
    if (!fams || !Array.isArray(fams) || fams.length === 0) {
        let conf = obtenerConfiguracionFamilia();
        let confObj = obtenerStorage(CLAVES.configuracionAlt, null);
        if (confObj && Array.isArray(confObj.integrantes)) {
            fams = confObj.integrantes.map((n, i) => ({
                id: (Date.now() + i).toString(),
                nombre: typeof n === 'string' ? n : (n.nombre || '')
            }));
        } else {
            fams = [];
        }
    }
    return fams;
}

// Formatear Nombre de Familia Evitando Duplicados "Familia Familia"
function obtenerTituloFamiliaFormateado() {
    const config = obtenerConfiguracionFamilia();
    const raw = (config.nombreFamilia || '').trim();
    if (!raw) return 'Control Familiar';
    if (raw.toLowerCase().startsWith('familia')) {
        return raw;
    }
    return `Familia ${raw}`;
}

// --------------------------------------------------------------------------
// 1. PÁGINA: CONFIGURACIÓN DE LA FAMILIA (configuracion.html)
// --------------------------------------------------------------------------
function inicializarConfiguracion() {
    const formConfig = $('form-configuracion') || $('formulario');
    const inputFamilia = $('familia');
    const inputNuevoIntegrante = $('nombre-integrante');
    const btnAgregar = $('agregar');
    const contenedorLista = $('lista');
    const spanContador = $('contador');
    const errorMsg = $('error');
    const exitoMsg = $('exito');

    if (!formConfig || !inputFamilia) return;

    let familiares = obtenerIntegrantesFamilia();
    let configuracion = obtenerConfiguracionFamilia();

    if (configuracion.nombreFamilia) {
        inputFamilia.value = configuracion.nombreFamilia;
    }

    function renderizarLista() {
        if (!contenedorLista) return;
        contenedorLista.innerHTML = '';

        if (familiares.length === 0) {
            contenedorLista.innerHTML = '<p class="ayuda" style="font-style:italic;">No hay integrantes cargados aún.</p>';
        } else {
            familiares.forEach((item, index) => {
                const div = document.createElement('div');
                div.className = 'integrante-item';
                div.innerHTML = `
                    <span>${item.nombre}</span>
                    <button type="button" class="btn-eliminar" data-index="${index}">Eliminar</button>
                `;
                contenedorLista.appendChild(div);
            });
        }

        if (spanContador) {
            spanContador.textContent = `${familiares.length} ${familiares.length === 1 ? 'persona' : 'personas'}`;
        }

        document.querySelectorAll('.btn-eliminar').forEach(btn => {
            btn.onclick = (e) => {
                const idx = parseInt(e.target.getAttribute('data-index'), 10);
                familiares.splice(idx, 1);
                guardarStorage(CLAVES.familiares, familiares);
                renderizarLista();
            };
        });
    }

    function agregarIntegrante() {
        if (errorMsg) errorMsg.textContent = '';
        if (exitoMsg) exitoMsg.textContent = '';
        if (inputNuevoIntegrante) inputNuevoIntegrante.classList.remove('campo-error');

        let nombre = inputNuevoIntegrante ? inputNuevoIntegrante.value.trim() : '';

        if (!nombre) {
            nombre = (prompt('Ingresá el nombre del integrante:') || '').trim();
        }

        if (!nombre) {
            if (errorMsg) errorMsg.textContent = 'Por favor, ingresá un nombre para el integrante.';
            if (inputNuevoIntegrante) inputNuevoIntegrante.classList.add('campo-error');
            return;
        }

        if (nombre.length < 2) {
            if (errorMsg) errorMsg.textContent = 'El nombre del integrante debe tener al menos 2 caracteres.';
            if (inputNuevoIntegrante) inputNuevoIntegrante.classList.add('campo-error');
            return;
        }

        const existe = familiares.some(f => f.nombre.toLowerCase() === nombre.toLowerCase());
        if (existe) {
            if (errorMsg) errorMsg.textContent = `Ya existe un integrante llamado "${nombre}".`;
            if (inputNuevoIntegrante) inputNuevoIntegrante.classList.add('campo-error');
            return;
        }

        familiares.push({ id: Date.now().toString(), nombre: nombre });
        guardarStorage(CLAVES.familiares, familiares);
        if (inputNuevoIntegrante) inputNuevoIntegrante.value = '';
        renderizarLista();
    }

    if (btnAgregar) btnAgregar.onclick = agregarIntegrante;

    if (inputNuevoIntegrante) {
        inputNuevoIntegrante.onkeypress = (e) => {
            if (e.key === 'Enter') {
                e.preventDefault();
                agregarIntegrante();
            }
        };
    }

    formConfig.onsubmit = (e) => {
        e.preventDefault();
        if (errorMsg) errorMsg.textContent = '';
        if (exitoMsg) exitoMsg.textContent = '';
        if (inputFamilia) inputFamilia.classList.remove('campo-error');

        const nomFamilia = inputFamilia ? inputFamilia.value.trim() : '';

        if (!nomFamilia || nomFamilia.length < 2) {
            if (errorMsg) errorMsg.textContent = 'Ingresá un nombre válido para la familia (mínimo 2 caracteres).';
            if (inputFamilia) inputFamilia.classList.add('campo-error');
            return false;
        }

        if (familiares.length === 0) {
            if (errorMsg) errorMsg.textContent = 'Debés agregar al menos 1 integrante a la familia para continuar.';
            if (inputNuevoIntegrante) inputNuevoIntegrante.classList.add('campo-error');
            return false;
        }

        // Guardar en ambas claves para compatibilidad total
        const datosConfig = { nombreFamilia: nomFamilia, familia: nomFamilia, fechaCreacion: new Date().toISOString() };
        guardarStorage(CLAVES.configuracion, datosConfig);
        guardarStorage(CLAVES.configuracionAlt, datosConfig);
        guardarStorage(CLAVES.familiares, familiares);

        if (exitoMsg) {
            exitoMsg.textContent = '¡Familia e integrantes guardados con éxito! Redirigiendo...';
        }

        setTimeout(() => {
            window.location.href = 'listado.html';
        }, 500);

        return false;
    };

    renderizarLista();
}

// --------------------------------------------------------------------------
// 2. PÁGINA: FORMULARIO DE REGISTRO DE MOVIMIENTO (formulario.html)
// --------------------------------------------------------------------------
function inicializarFormulario() {
    const formMovimiento = $('form-movimiento') || $('form-gasto');
    const selectTipo = $('tipo');
    const inputMonto = $('monto');
    const selectCategoria = $('categoria');
    const selectFamiliar = $('familiar');
    const inputFecha = $('fecha');
    const inputDescripcion = $('descripcion') || $('concepto');
    const errorMsg = $('error');
    const exitoMsg = $('exito');
    const tituloForm = $('titulo-formulario');
    const btnGuardar = $('btn-guardar-movimiento');

    if (!formMovimiento || !selectTipo) return;

    const urlParams = new URLSearchParams(window.location.search);
    const idEditar = urlParams.get('id');

    const familiares = obtenerIntegrantesFamilia();
    let gastos = obtenerStorage(CLAVES.gastos, []);

    if (selectFamiliar) {
        selectFamiliar.innerHTML = '<option value="" disabled selected>Seleccioná un integrante</option>';
        if (familiares.length === 0) {
            selectFamiliar.innerHTML += '<option value="" disabled>No hay integrantes (configurá tu familia primero)</option>';
        } else {
            familiares.forEach(f => {
                const opt = document.createElement('option');
                opt.value = f.nombre;
                opt.textContent = f.nombre;
                selectFamiliar.appendChild(opt);
            });
        }
    }

    function actualizarCategorias(catSeleccionada = '') {
        if (!selectCategoria) return;
        const tipoActual = selectTipo ? selectTipo.value : 'gasto';
        const listaCats = CATEGORIAS[tipoActual] || CATEGORIAS.gasto;

        selectCategoria.innerHTML = '<option value="" disabled selected>Seleccioná una categoría</option>';
        listaCats.forEach(cat => {
            const opt = document.createElement('option');
            opt.value = cat;
            opt.textContent = cat;
            if (cat === catSeleccionada) opt.selected = true;
            selectCategoria.appendChild(opt);
        });
    }

    actualizarCategorias();
    if (selectTipo) {
        selectTipo.onchange = () => actualizarCategorias();
    }

    if (inputFecha && !inputFecha.value) {
        const hoy = new Date().toISOString().split('T')[0];
        inputFecha.value = hoy;
    }

    // Modo edición si viene con ?id=...
    let movEditar = null;
    if (idEditar) {
        movEditar = gastos.find(g => g.id === idEditar);
        if (movEditar) {
            if (tituloForm) tituloForm.textContent = 'Editar movimiento';
            if (btnGuardar) btnGuardar.textContent = 'Guardar Cambios';
            if (selectTipo) selectTipo.value = movEditar.tipo || 'gasto';
            actualizarCategorias(movEditar.categoria);
            if (inputMonto) inputMonto.value = movEditar.monto;
            if (selectFamiliar) selectFamiliar.value = movEditar.familiar || movEditar.miembro || '';
            if (inputFecha) inputFecha.value = movEditar.fecha;
            if (inputDescripcion) inputDescripcion.value = movEditar.descripcion || movEditar.concepto || '';
        }
    }

    formMovimiento.onsubmit = (e) => {
        e.preventDefault();
        if (errorMsg) errorMsg.textContent = '';
        if (exitoMsg) exitoMsg.textContent = '';
        [selectTipo, inputMonto, selectCategoria, selectFamiliar, inputFecha, inputDescripcion].forEach(el => {
            if (el) el.classList.remove('campo-error');
        });

        const tipo = selectTipo ? selectTipo.value : '';
        const montoVal = inputMonto ? inputMonto.value.trim() : '';
        const montoNum = parseFloat(montoVal);
        const categoria = selectCategoria ? selectCategoria.value : '';
        const familiar = selectFamiliar ? selectFamiliar.value : '';
        const fecha = inputFecha ? inputFecha.value : '';
        const descripcion = inputDescripcion ? inputDescripcion.value.trim() : '';

        if (!tipo || (tipo !== 'gasto' && tipo !== 'ingreso')) {
            if (errorMsg) errorMsg.textContent = 'Por favor, seleccioná el tipo de movimiento (Gasto o Ingreso).';
            if (selectTipo) selectTipo.classList.add('campo-error');
            return false;
        }

        if (!montoVal || isNaN(montoNum) || montoNum <= 0) {
            if (errorMsg) errorMsg.textContent = 'El monto debe ser un número válido mayor a 0.';
            if (inputMonto) inputMonto.classList.add('campo-error');
            return false;
        }

        if (!categoria) {
            if (errorMsg) errorMsg.textContent = 'Por favor, seleccioná una categoría.';
            if (selectCategoria) selectCategoria.classList.add('campo-error');
            return false;
        }

        if (!familiar) {
            if (errorMsg) errorMsg.textContent = 'Por favor, seleccioná la persona asignada a este movimiento.';
            if (selectFamiliar) selectFamiliar.classList.add('campo-error');
            return false;
        }

        if (!fecha) {
            if (errorMsg) errorMsg.textContent = 'Por favor, seleccioná una fecha válida.';
            if (inputFecha) inputFecha.classList.add('campo-error');
            return false;
        }

        if (!descripcion || descripcion.length < 3) {
            if (errorMsg) errorMsg.textContent = 'La descripción debe incluir al menos 3 caracteres.';
            if (inputDescripcion) inputDescripcion.classList.add('campo-error');
            return false;
        }

        if (movEditar) {
            movEditar.tipo = tipo;
            movEditar.monto = montoNum;
            movEditar.categoria = categoria;
            movEditar.familiar = familiar;
            movEditar.miembro = familiar;
            movEditar.fecha = fecha;
            movEditar.descripcion = descripcion;
            movEditar.concepto = descripcion;
        } else {
            const nuevoMov = {
                id: Date.now().toString(),
                tipo: tipo,
                monto: montoNum,
                categoria: categoria,
                familiar: familiar,
                miembro: familiar,
                fecha: fecha,
                descripcion: descripcion,
                concepto: descripcion
            };
            gastos.push(nuevoMov);
        }

        guardarStorage(CLAVES.gastos, gastos);

        if (exitoMsg) {
            exitoMsg.textContent = '¡Movimiento guardado con éxito! Redirigiendo al resumen...';
        }

        setTimeout(() => {
            window.location.href = 'listado.html';
        }, 500);

        return false;
    };
}

// --------------------------------------------------------------------------
// 3. PÁGINA: LISTADO DE BALANCE, BÚSQUEDA, FILTROS Y EXPORTACIÓN (listado.html)
// --------------------------------------------------------------------------
function inicializarListado() {
    const contenedorTabla = $('tabla-gastos');
    const spanIngresos = $('total-ingresos');
    const spanGastos = $('total-gastos');
    const spanBalance = $('balance-total');
    const spanNombreFamilia = $('nombre-familia-titulo');

    const inputBusqueda = $('busqueda');
    const selectFiltroFamiliar = $('filtro-familiar');
    const selectFiltroCategoria = $('filtro-categoria');
    const selectFiltroTipo = $('filtro-tipo');
    const btnLimpiar = $('btn-limpiar-filtros');
    const btnExportar = $('btn-exportar');

    if (!contenedorTabla && !spanIngresos) return;

    if (spanNombreFamilia) {
        spanNombreFamilia.textContent = obtenerTituloFamiliaFormateado();
    }

    let gastos = obtenerStorage(CLAVES.gastos, []);
    let familiares = obtenerIntegrantesFamilia();

    // Normalización al leer registros existentes
    gastos = gastos.map(g => ({
        ...g,
        familiar: g.familiar || g.miembro || 'Integrante',
        descripcion: g.descripcion || g.concepto || 'Movimiento'
    }));

    if (selectFiltroFamiliar) {
        const nombresFams = [...new Set([
            ...familiares.map(f => f.nombre),
            ...gastos.map(g => g.familiar)
        ])].filter(Boolean).sort();

        selectFiltroFamiliar.innerHTML = '<option value="">Todos los integrantes</option>' +
            nombresFams.map(n => `<option value="${n}">${n}</option>`).join('');
    }

    if (selectFiltroCategoria) {
        const catsExistentes = [...new Set(gastos.map(g => g.categoria))].filter(Boolean).sort();
        selectFiltroCategoria.innerHTML = '<option value="">Todas las categorías</option>' +
            catsExistentes.map(c => `<option value="${c}">${c}</option>`).join('');
    }

    function obtenerGastosFiltrados() {
        const busq = inputBusqueda ? inputBusqueda.value.toLowerCase().trim() : '';
        const fam = selectFiltroFamiliar ? selectFiltroFamiliar.value : '';
        const cat = selectFiltroCategoria ? selectFiltroCategoria.value : '';
        const tip = selectFiltroTipo ? selectFiltroTipo.value : '';

        return gastos.filter(g => {
            const coincideTexto = !busq || 
                (g.descripcion && g.descripcion.toLowerCase().includes(busq)) ||
                (g.familiar && g.familiar.toLowerCase().includes(busq)) ||
                (g.categoria && g.categoria.toLowerCase().includes(busq));

            const coincideFam = !fam || g.familiar === fam;
            const coincideCat = !cat || g.categoria === cat;
            const coincideTip = !tip || g.tipo === tip;

            return coincideTexto && coincideFam && coincideCat && coincideTip;
        });
    }

    function renderizarTablaYTotales() {
        const listaFiltrada = obtenerGastosFiltrados();

        let totalIng = 0;
        let totalGas = 0;

        listaFiltrada.forEach(m => {
            if (m.tipo === 'ingreso') {
                totalIng += (parseFloat(m.monto) || 0);
            } else {
                totalGas += (parseFloat(m.monto) || 0);
            }
        });

        const balance = totalIng - totalGas;

        if (spanIngresos) spanIngresos.textContent = `$${totalIng.toLocaleString('es-AR', {minimumFractionDigits: 2})}`;
        if (spanGastos) spanGastos.textContent = `$${totalGas.toLocaleString('es-AR', {minimumFractionDigits: 2})}`;
        if (spanBalance) spanBalance.textContent = `$${balance.toLocaleString('es-AR', {minimumFractionDigits: 2})}`;

        if (contenedorTabla) {
            if (listaFiltrada.length === 0) {
                contenedorTabla.innerHTML = '<tr><td colspan="5" style="text-align:center; padding:20px; color:#64748b;">No hay movimientos registrados o coincidentes con los filtros.</td></tr>';
            } else {
                let html = '';
                const ordenados = [...listaFiltrada].reverse();
                ordenados.forEach(m => {
                    const esIng = m.tipo === 'ingreso';
                    const signo = esIng ? '+' : '-';
                    const colorClase = esIng ? 'color:#047857; font-weight:700;' : 'color:#b91c1c; font-weight:700;';
                    html += `
                        <tr>
                            <td style="white-space:nowrap;">${m.fecha || '-'}</td>
                            <td><strong>${m.descripcion || '-'}</strong><br><small style="color:#64748b;">${m.categoria || '-'}</small></td>
                            <td>${m.familiar || '-'}</td>
                            <td style="${colorClase} white-space:nowrap;">${signo} $${parseFloat(m.monto).toLocaleString('es-AR', {minimumFractionDigits: 2})}</td>
                            <td style="white-space:nowrap;">
                                <button type="button" class="btn-accion-tabla editar" data-editar="${m.id}">Editar</button>
                                <button type="button" class="btn-accion-tabla eliminar" data-eliminar="${m.id}">Borrar</button>
                            </td>
                        </tr>
                    `;
                });
                contenedorTabla.innerHTML = html;

                // Eventos Editar y Borrar
                contenedorTabla.querySelectorAll('[data-editar]').forEach(btn => {
                    btn.onclick = (e) => {
                        const id = e.target.getAttribute('data-editar');
                        window.location.href = `formulario.html?id=${encodeURIComponent(id)}`;
                    };
                });

                contenedorTabla.querySelectorAll('[data-eliminar]').forEach(btn => {
                    btn.onclick = (e) => {
                        const id = e.target.getAttribute('data-eliminar');
                        if (confirm('¿Estás seguro/a de eliminar este movimiento?')) {
                            gastos = gastos.filter(g => g.id !== id);
                            guardarStorage(CLAVES.gastos, gastos);
                            renderizarTablaYTotales();
                        }
                    };
                });
            }
        }
    }

    [inputBusqueda, selectFiltroFamiliar, selectFiltroCategoria, selectFiltroTipo].forEach(el => {
        if (el) {
            el.oninput = renderizarTablaYTotales;
            el.onchange = renderizarTablaYTotales;
        }
    });

    if (btnLimpiar) {
        btnLimpiar.onclick = () => {
            if (inputBusqueda) inputBusqueda.value = '';
            if (selectFiltroFamiliar) selectFiltroFamiliar.value = '';
            if (selectFiltroCategoria) selectFiltroCategoria.value = '';
            if (selectFiltroTipo) selectFiltroTipo.value = '';
            renderizarTablaYTotales();
        };
    }

    if (btnExportar) {
        btnExportar.onclick = () => {
            const listaExportar = obtenerGastosFiltrados();
            if (listaExportar.length === 0) {
                alert('No hay datos para exportar.');
                return;
            }

            const filas = [
                ['Fecha', 'Tipo', 'Integrante', 'Categoría', 'Monto', 'Descripción'],
                ...listaExportar.map(g => [
                    g.fecha || '',
                    g.tipo === 'ingreso' ? 'Ingreso' : 'Gasto',
                    g.familiar || '',
                    g.categoria || '',
                    g.monto || 0,
                    g.descripcion || ''
                ])
            ];

            const csvContent = filas.map(f =>
                f.map(val => `"${String(val).replace(/"/g, '""')}"`).join(';')
            ).join('\r\n');

            const blob = new Blob(['\uFEFF' + csvContent], { type: 'text/csv;charset=utf-8;' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `movimientos_familiares_${new Date().toISOString().split('T')[0]}.csv`;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            URL.revokeObjectURL(url);
        };
    }

    renderizarTablaYTotales();
}

document.addEventListener('DOMContentLoaded', () => {
    if ($('form-configuracion') || $('familia')) {
        inicializarConfiguracion();
    }
    if ($('form-movimiento') || $('monto')) {
        inicializarFormulario();
    }
    if ($('tabla-gastos') || $('total-ingresos')) {
        inicializarListado();
    }
});
