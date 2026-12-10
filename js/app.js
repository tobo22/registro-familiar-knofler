const CLAVES = {
    configuracion: 'registroFamiliar_configuracion',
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

function inicializarConfiguracion() {
    const formConfig = $('form-configuracion');
    const inputFamilia = $('familia');
    const inputNuevoIntegrante = $('nombre-integrante');
    const btnAgregar = $('agregar');
    const contenedorLista = $('lista');
    const spanContador = $('contador');
    const errorMsg = $('error');
    const exitoMsg = $('exito');

    if (!formConfig || !inputFamilia) return;

    let familiares = obtenerStorage(CLAVES.familiares, []);
    let configuracion = obtenerStorage(CLAVES.configuracion, { nombreFamilia: '' });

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

        guardarStorage(CLAVES.configuracion, { nombreFamilia: nomFamilia });
        guardarStorage(CLAVES.familiares, familiares);

        if (exitoMsg) {
            exitoMsg.textContent = '¡Familia e integrantes guardados con éxito! Redirigiendo...';
        }

        setTimeout(() => {
            window.location.href = 'listado.html';
        }, 600);

        return false;
    };

    renderizarLista();
}

function inicializarFormulario() {
    const formMovimiento = $('form-movimiento');
    const selectTipo = $('tipo');
    const inputMonto = $('monto');
    const selectCategoria = $('categoria');
    const selectFamiliar = $('familiar');
    const inputFecha = $('fecha');
    const inputDescripcion = $('descripcion');
    const errorMsg = $('error');
    const exitoMsg = $('exito');

    if (!formMovimiento || !selectTipo) return;

    // Poblar integrantes
    const familiares = obtenerStorage(CLAVES.familiares, []);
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

    // CATEGORÍAS DINÁMICAS SEGÚN TIPO (GASTO vs INGRESO)
    function actualizarCategorias() {
        if (!selectCategoria) return;
        const tipoActual = selectTipo ? selectTipo.value : 'gasto';
        const listaCats = CATEGORIAS[tipoActual] || CATEGORIAS.gasto;

        selectCategoria.innerHTML = '<option value="" disabled selected>Seleccioná una categoría</option>';
        listaCats.forEach(cat => {
            const opt = document.createElement('option');
            opt.value = cat;
            opt.textContent = cat;
            selectCategoria.appendChild(opt);
        });
    }

    actualizarCategorias();
    if (selectTipo) {
        selectTipo.onchange = actualizarCategorias;
    }

    if (inputFecha && !inputFecha.value) {
        const hoy = new Date().toISOString().split('T')[0];
        inputFecha.value = hoy;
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

        const gastos = obtenerStorage(CLAVES.gastos, []);
        const nuevoMov = {
            id: Date.now().toString(),
            tipo: tipo,
            monto: montoNum,
            categoria: categoria,
            familiar: familiar,
            fecha: fecha,
            descripcion: descripcion
        };

        gastos.push(nuevoMov);
        guardarStorage(CLAVES.gastos, gastos);

        if (exitoMsg) {
            exitoMsg.textContent = '¡Movimiento guardado con éxito! Redirigiendo al resumen...';
        }

        setTimeout(() => {
            window.location.href = 'listado.html';
        }, 600);

        return false;
    };
}

function inicializarListado() {
    const contenedorTabla = $('tabla-gastos');
    const spanIngresos = $('total-ingresos');
    const spanGastos = $('total-gastos');
    const spanBalance = $('balance-total');
    const spanNombreFamilia = $('nombre-familia-titulo');

    if (!contenedorTabla && !spanIngresos) return;

    const config = obtenerStorage(CLAVES.configuracion, { nombreFamilia: 'Familia' });
    if (spanNombreFamilia && config.nombreFamilia) {
        spanNombreFamilia.textContent = `Familia ${config.nombreFamilia}`;
    }

    const gastos = obtenerStorage(CLAVES.gastos, []);

    let totalIng = 0;
    let totalGas = 0;

    gastos.forEach(m => {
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
        if (gastos.length === 0) {
            contenedorTabla.innerHTML = '<tr><td colspan="4" style="text-align:center; padding:20px; color:#64748b;">No hay movimientos registrados. Hacé clic en "+ Cargar Movimiento" para agregar el primero.</td></tr>';
        } else {
            let html = '';
            const ordenados = [...gastos].reverse();
            ordenados.forEach(m => {
                const esIng = m.tipo === 'ingreso';
                const signo = esIng ? '+' : '-';
                const colorClase = esIng ? 'color:#047857; font-weight:700;' : 'color:#b91c1c; font-weight:700;';
                html += `
                    <tr>
                        <td>${m.fecha || '-'}</td>
                        <td><strong>${m.descripcion || '-'}</strong><br><small style="color:#64748b;">${m.categoria || '-'}</small></td>
                        <td>${m.familiar || '-'}</td>
                        <td style="${colorClase}">${signo} $${parseFloat(m.monto).toLocaleString('es-AR', {minimumFractionDigits: 2})}</td>
                    </tr>
                `;
            });
            contenedorTabla.innerHTML = html;
        }
    }
}

document.addEventListener('DOMContentLoaded', () => {
    inicializarConfiguracion();
    inicializarFormulario();
    inicializarListado();
});
