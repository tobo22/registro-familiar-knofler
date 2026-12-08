const CLAVES = {
    cuentas: "registroFamiliar_cuentas",
    sesion: "registroFamiliar_sesion"
};

const $ = id => document.getElementById(id);

function cargar(clave, inicial = []) {
    return JSON.parse(localStorage.getItem(clave)) || inicial;
}

function guardarCuentas(cuentas) {
    localStorage.setItem(CLAVES.cuentas, JSON.stringify(cuentas));
}

function nuevoId() {
    return Date.now().toString() + Math.random().toString(16).slice(2);
}

let sesion = cargar(CLAVES.sesion, null);

let claveDatos = sesion
    ? "registroFamiliar_" + sesion.id
    : null;

let gastos = claveDatos
    ? cargar(claveDatos + "_gastos")
    : [];

let familiares = claveDatos
    ? cargar(claveDatos + "_familiares")
    : [];

function guardarDatos() {
    if (!claveDatos) return;

    localStorage.setItem(
        claveDatos + "_gastos",
        JSON.stringify(gastos)
    );

    localStorage.setItem(
        claveDatos + "_familiares",
        JSON.stringify(familiares)
    );
}

//login/
if ($("form-login")) {

    if (sesion) {
        location.href = "html/listado.html";
    }

    $("form-login").addEventListener("submit", function(e) {
        e.preventDefault();

        const nombre = $("nombre-familia-login").value.trim();
        const contrasena = $("contrasena-login").value;

        const cuentas = cargar(CLAVES.cuentas);

        const cuenta = cuentas.find(c =>
            c.nombre.toLowerCase() === nombre.toLowerCase() &&
            c.contrasena === contrasena
        );

        if (!cuenta) {
            $("mensaje-login").textContent =
                "Nombre de familia o contraseña incorrectos.";
            return;
        }

        localStorage.setItem(
            CLAVES.sesion,
            JSON.stringify({
                id: cuenta.id,
                nombre: cuenta.nombre
            })
        );

        location.href = "html/listado.html";
    });
}

//registro//
if ($("form-registro")) {

    $("form-registro").addEventListener("submit", function(e) {
        e.preventDefault();

        const nombre = $("nombre-familia-registro").value.trim();
        const contrasena = $("contrasena-registro").value;
        const confirmar = $("confirmar-contrasena").value;

        let cuentas = cargar(CLAVES.cuentas);

        if (!nombre) {
            $("mensaje-registro").textContent =
                "Ingresá un nombre de familia.";
            return;
        }

        if (contrasena.length < 4) {
            $("mensaje-registro").textContent =
                "La contraseña debe tener al menos 4 caracteres.";
            return;
        }

        if (contrasena !== confirmar) {
            $("mensaje-registro").textContent =
                "Las contraseñas no coinciden.";
            return;
        }

        const existe = cuentas.some(c =>
            c.nombre.toLowerCase() === nombre.toLowerCase()
        );

        if (existe) {
            $("mensaje-registro").textContent =
                "Ya existe una familia con ese nombre.";
            return;
        }

        const nuevaCuenta = {
            id: nuevoId(),
            nombre: nombre,
            contrasena: contrasena
        };

        cuentas.push(nuevaCuenta);

        guardarCuentas(cuentas);

        localStorage.setItem(
            CLAVES.sesion,
            JSON.stringify({
                id: nuevaCuenta.id,
                nombre: nuevaCuenta.nombre
            })
        );

        location.href = "html/listado.html";
    });
}

//verificar sesssion//
function exigirSesion() {
    if (!sesion || !sesion.id) {
        location.href = "html/index.html";
        return false;
    }

    return true;
}

//cerrar//
function cerrarSesion() {
    localStorage.removeItem(CLAVES.sesion);
    location.href = "html/index.html";
}

if ($("btn-cerrar-sesion")) {
    $("btn-cerrar-sesion").addEventListener(
        "click",
        cerrarSesion
    );
}

function escapar(valor) {
    return String(valor).replace(/[&<>"']/g, c => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[c]);
}


//tabla//

if ($("tabla-gastos")) {

    if (!exigirSesion()) throw new Error("Sesión no iniciada");

    function obtenerNombres() {
        return [...new Set([
            ...familiares.map(f => f.nombre),
            ...gastos.map(g => g.miembro)
        ])].sort();
    }

    function obtenerCategorias() {
        return [...new Set(gastos.map(g => g.categoria))].sort();
    }

    function actualizarFiltros() {
        const familiarAnterior = $("filtro-familiar").value;
        const categoriaAnterior = $("filtro-categoria").value;

        $("filtro-familiar").innerHTML =
            '<option value="">Todos</option>' +
            obtenerNombres().map(n =>
                `<option value="${escapar(n)}">${escapar(n)}</option>`
            ).join("");

        $("filtro-categoria").innerHTML =
            '<option value="">Todas</option>' +
            obtenerCategorias().map(c =>
                `<option value="${escapar(c)}">${escapar(c)}</option>`
            ).join("");

        $("filtro-familiar").value = familiarAnterior;
        $("filtro-categoria").value = categoriaAnterior;
    }

    function gastosFiltrados() {
        const busqueda = $("busqueda").value.toLowerCase();
        const familiar = $("filtro-familiar").value;
        const categoria = $("filtro-categoria").value;

        return gastos.filter(g => {
            const coincide =
                !busqueda ||
                [g.miembro, g.categoria]
                    .some(v => v.toLowerCase().includes(busqueda));

            return coincide &&
                (!familiar || g.miembro === familiar) &&
                (!categoria || g.categoria === categoria);
        });
    }

    function mostrarGastos() {
        const lista = gastosFiltrados();

        $("tabla-gastos").innerHTML = lista.map(g => `
            <tr>
                <td>${escapar(g.fecha)}</td>
                <td>${escapar(g.miembro)}</td>
                <td>${escapar(g.categoria)}</td>
                <td>${Number(g.monto).toFixed(2)}</td>
                <td>
                    <button data-editar="${escapar(g.id)}">
                        Modificar
                    </button>
                    <button data-eliminar="${escapar(g.id)}">
                        Eliminar
                    </button>
                </td>
            </tr>
        `).join("");

        $("sin-gastos").textContent =
            lista.length ? "" : "No hay gastos registrados.";

        document.querySelectorAll("[data-editar]").forEach(b => {
            b.addEventListener("click", () => {
                location.href = "formulario.html?id=" +
                    encodeURIComponent(b.dataset.editar);
            });
        });

        document.querySelectorAll("[data-eliminar]").forEach(b => {
            b.addEventListener("click", () => {
                if (!confirm("¿Eliminar este gasto?")) return;

                gastos = gastos.filter(g => g.id !== b.dataset.eliminar);

                guardarDatos();
                actualizarInterfaz();
            });
        });

        const total = lista.reduce(
            (suma, g) => suma + Number(g.monto), 0
        );

        $("estadisticas").textContent =
            `Cantidad: ${lista.length} | Total: $${total.toFixed(2)}`;
    }

    function mostrarFamiliares() {
        $("lista-familiares").innerHTML = familiares.map(f => `
            <li>
                ${escapar(f.nombre)}

                <button data-modificar-familiar="${escapar(f.id)}">
                    Modificar
                </button>

                <button data-eliminar-familiar="${escapar(f.id)}">
                    Eliminar
                </button>

                <button data-ver-familiar="${escapar(f.nombre)}">
                    Ver gastos
                </button>
            </li>
        `).join("");

        document.querySelectorAll("[data-modificar-familiar]").forEach(b => {
            b.addEventListener("click", () => {
                const familiar = familiares.find(
                    f => f.id === b.dataset.modificarFamiliar
                );

                const anterior = familiar.nombre;
                const nuevo = prompt("Nuevo nombre:", anterior);

                if (!nuevo || !nuevo.trim()) return;

                const nombre = nuevo.trim();

                if (familiares.some(f =>
                    f.id !== familiar.id &&
                    f.nombre.toLowerCase() === nombre.toLowerCase()
                )) {
                    alert("Ese familiar ya existe.");
                    return;
                }

                familiar.nombre = nombre;

                gastos = gastos.map(g =>
                    g.miembro === anterior
                        ? { ...g, miembro: nombre }
                        : g
                );

                guardarDatos();
                actualizarInterfaz();
            });
        });

        document.querySelectorAll("[data-eliminar-familiar]").forEach(b => {
            b.addEventListener("click", () => {
                const familiar = familiares.find(
                    f => f.id === b.dataset.eliminarFamiliar
                );

                if (!confirm("¿Eliminar familiar? Sus gastos se conservarán."))
                    return;

                familiares = familiares.filter(
                    f => f.id !== familiar.id
                );

                guardarDatos();
                actualizarInterfaz();
            });
        });

        document.querySelectorAll("[data-ver-familiar]").forEach(b => {
            b.addEventListener("click", () => {
                $("filtro-familiar").value = b.dataset.verFamiliar;
                $("busqueda").value = "";
                mostrarGastos();
            });
        });
    }

    $("form-familiar").addEventListener("submit", e => {
        e.preventDefault();

        const nombre = $("nombre-familiar").value.trim();

        if (!nombre) return;

        if (familiares.some(f =>
            f.nombre.toLowerCase() === nombre.toLowerCase()
        )) {
            alert("Ese familiar ya existe.");
            return;
        }

        familiares.push({
            id: nuevoId(),
            nombre
        });

        $("form-familiar").reset();

        guardarDatos();
        actualizarInterfaz();
    });

    function actualizarInterfaz() {
        actualizarFiltros();
        mostrarGastos();
        mostrarFamiliares();
    }

    ["busqueda", "filtro-familiar", "filtro-categoria"].forEach(id => {
        $(id).addEventListener("input", mostrarGastos);
        $(id).addEventListener("change", mostrarGastos);
    });

    $("btn-limpiar-filtros").addEventListener("click", () => {
        $("busqueda").value = "";
        $("filtro-familiar").value = "";
        $("filtro-categoria").value = "";

        actualizarInterfaz();
    });

    $("btn-nuevo-gasto").addEventListener("click", () => {
        location.href = "html/formulario.html";
    });

    $("btn-exportar").addEventListener("click", () => {
        const filas = [
            ["Fecha", "Familiar", "Categoría", "Monto"],
            ...gastosFiltrados().map(g => [
                g.fecha, g.miembro, g.categoria, g.monto
            ])
        ];

        const csv = filas.map(f =>
            f.map(v => `"${String(v).replace(/"/g, '""')}"`).join(";")
        ).join("\r\n");

        const blob = new Blob(["\uFEFF" + csv], {
            type: "text/csv;charset=utf-8;"
        });

        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");

        a.href = url;
        a.download = "gastos_familiares.csv";
        a.click();

        URL.revokeObjectURL(url);
    });

    actualizarInterfaz();
}
//guardar datos//

if ($("form-gasto")) {

    if (!exigirSesion()) throw new Error("Sesión no iniciada");

    const parametros = new URLSearchParams(location.search);
    const idEditar = parametros.get("id");

    const gastoEditar = gastos.find(g => g.id === idEditar);

    const nombres = obtenerNombresParaFormulario();
    const categorias = obtenerCategoriasParaFormulario();

    $("opciones-familiares").innerHTML = nombres.map(n =>
        `<option value="${escapar(n)}"></option>`
    ).join("");

    $("opciones-categorias").innerHTML = categorias.map(c =>
        `<option value="${escapar(c)}"></option>`
    ).join("");

    if (gastoEditar) {
        $("titulo-formulario").textContent = "Modificar gasto";

        $("gasto-id").value = gastoEditar.id;
        $("fecha").value = gastoEditar.fecha;
        $("miembro").value = gastoEditar.miembro;
        $("categoria").value = gastoEditar.categoria;
        $("monto").value = gastoEditar.monto;
        $("observaciones").value = gastoEditar.observaciones || "";
    } else {
        $("fecha").value = new Date().toISOString().slice(0, 10);
    }

    $("form-gasto").addEventListener("submit", e => {
        e.preventDefault();

        const fecha = $("fecha").value;
        const miembro = $("miembro").value.trim();
        const categoria = $("categoria").value.trim();
        const monto = Number($("monto").value);
        const observaciones = $("observaciones").value.trim();
        const id = $("gasto-id").value;

        if (!fecha || !miembro || !categoria ||
            !Number.isFinite(monto) || monto <= 0) {
            $("mensaje-formulario").textContent =
                "Completá todos los campos correctamente.";
            return;
        }

        if (!familiares.some(f =>
            f.nombre.toLowerCase() === miembro.toLowerCase()
        )) {
            familiares.push({
                id: nuevoId(),
                nombre: miembro
            });
        }

        const gasto = {
            id: id || nuevoId(),
            fecha,
            miembro,
            categoria,
            monto,
            observaciones
        };

        if (id) {
            const indice = gastos.findIndex(g => g.id === id);
            if (indice !== -1) gastos[indice] = gasto;
        } else {
            gastos.push(gasto);
        }

        guardarDatos();

        location.href = "html/listado.html";
    });

    $("btn-cancelar-form").addEventListener("click", () => {
        location.href = "html/listado.html";
    });
}

function obtenerNombresParaFormulario() {
    return [...new Set([
        ...familiares.map(f => f.nombre),
        ...gastos.map(g => g.miembro)
    ])];
}

function obtenerCategoriasParaFormulario() {
    return [...new Set(gastos.map(g => g.categoria))];
}