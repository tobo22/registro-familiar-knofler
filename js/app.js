// CLAVES DE ALMACENAMIENTO PARA UNA SOLA FAMILIA
const CLAVES = {
    configuracion: "configuracion",
    familiares: "registroFamiliar_familiares",
    gastos: "registroFamiliar_gastos" // se mantienen movimientos (ingresos + gastos)
};

const $ = id => document.getElementById(id);

function cargar(clave, inicial = []) {
    const datos = localStorage.getItem(clave);
    return datos ? JSON.parse(datos) : inicial;
}

function nuevoId() {
    return Date.now().toString() + Math.random().toString(16).slice(2);
}


let configuracion = cargar(CLAVES.configuracion, null);
let familiares = cargar(CLAVES.familiares, []);
let gastos = cargar(CLAVES.gastos, []);

// Migración: los registros antiguos sin tipo se consideran gastos
gastos = gastos.map(g => ({
    ...g,
    tipo: g.tipo === "ingreso" ? "ingreso" : "gasto"
}));


if (familiares.length === 0 && configuracion && Array.isArray(configuracion.integrantes)) {
    familiares = configuracion.integrantes.map((integrante, indice) => ({
        id: nuevoId() + indice,
        nombre: typeof integrante === "string" ? integrante : integrante.nombre
    }));
}

function guardarDatos() {
    localStorage.setItem(CLAVES.familiares, JSON.stringify(familiares));
    localStorage.setItem(CLAVES.gastos, JSON.stringify(gastos));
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


// configuracion inicial de la familia
if ($("formulario")) {
    const listaIntegrantes = $("lista");
    const botonAgregarIntegrante = $("agregar");
    const contadorIntegrantes = $("contador");
    const mensajeError = $("error");

    if (configuracion && configuracion.familia) {
        $("familia").value = configuracion.familia;
    }

    function actualizarListaConfiguracion() {
        listaIntegrantes.innerHTML = "";

        familiares.forEach((familiar, indice) => {
            const elemento = document.createElement("div");
            elemento.className = "integrante";

            const avatar = document.createElement("div");
            avatar.className = "avatar";
            avatar.textContent = familiar.nombre.charAt(0).toUpperCase();

            const texto = document.createElement("span");
            texto.className = "nombre-integrante";
            texto.textContent = familiar.nombre;

            const eliminar = document.createElement("button");
            eliminar.type = "button";
            eliminar.className = "eliminar";
            eliminar.textContent = "×";
            eliminar.setAttribute("aria-label", "Eliminar " + familiar.nombre);

            eliminar.addEventListener("click", () => {
                familiares.splice(indice, 1);
                actualizarListaConfiguracion();
            });

            elemento.append(avatar, texto, eliminar);
            listaIntegrantes.appendChild(elemento);
        });

        contadorIntegrantes.textContent = familiares.length +
            (familiares.length === 1 ? " persona" : " personas");
    }

    botonAgregarIntegrante.addEventListener("click", () => {
        const nombre = prompt("Ingresá el nombre del integrante:");
        if (nombre === null) return;

        const nombreLimpio = nombre.trim();

        if (nombreLimpio === "") {
            alert("Ingresá un nombre válido.");
            return;
        }

        const existe = familiares.some(f =>
            f.nombre.toLowerCase() === nombreLimpio.toLowerCase()
        );

        if (existe) {
            alert("Ese integrante ya está agregado.");
            return;
        }

        familiares.push({ id: nuevoId(), nombre: nombreLimpio });
        actualizarListaConfiguracion();
        mensajeError.style.display = "none";
    });

    $("formulario").addEventListener("submit", evento => {
        evento.preventDefault();

        const nombreFamilia = $("familia").value.trim();

        if (!nombreFamilia) {
            mensajeError.textContent = "Ingresá el nombre de tu familia.";
            mensajeError.style.display = "block";
            return;
        }

        if (familiares.length === 0) {
            mensajeError.textContent = "Agregá al menos un integrante para continuar.";
            mensajeError.style.display = "block";
            return;
        }

        configuracion = {
            familia: nombreFamilia,
            integrantes: familiares.map(f => f.nombre),
            fechaCreacion: configuracion && configuracion.fechaCreacion
                ? configuracion.fechaCreacion
                : new Date().toISOString()
        };

        localStorage.setItem(CLAVES.configuracion, JSON.stringify(configuracion));
        guardarDatos();
        window.location.href = "html/listado.html";
    });

    actualizarListaConfiguracion();
}


// la tabla de movimientos (ingresos + gastos)
if ($("tabla-gastos")) {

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
        const tipoAnterior = $("filtro-tipo") ? $("filtro-tipo").value : "";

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
        if ($("filtro-tipo")) $("filtro-tipo").value = tipoAnterior;
    }

    function gastosFiltrados() {
        const busqueda = $("busqueda").value.toLowerCase();
        const familiar = $("filtro-familiar").value;
        const categoria = $("filtro-categoria").value;
        const tipo = $("filtro-tipo") ? $("filtro-tipo").value : "";

        return gastos.filter(g => {
            const coincide =
                !busqueda ||
                [g.miembro, g.categoria]
                    .some(v => v.toLowerCase().includes(busqueda));

            return coincide &&
                (!familiar || g.miembro === familiar) &&
                (!categoria || g.categoria === categoria) &&
                (!tipo || g.tipo === tipo);
        });
    }

    function mostrarGastos() {
        const lista = gastosFiltrados();

        $("tabla-gastos").innerHTML = lista.map(g => {
            const tipoTexto = g.tipo === "ingreso" ? "Ingreso" : "Gasto";
            const claseTipo = g.tipo === "ingreso" ? "ingreso" : "gasto";
            return `
            <tr>
                <td>${escapar(g.fecha)}</td>
                <td class="${claseTipo}">${tipoTexto}</td>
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
        `;
        }).join("");

        $("sin-gastos").textContent =
            lista.length ? "" : "No hay movimientos registrados.";

        document.querySelectorAll("[data-editar]").forEach(b => {
            b.addEventListener("click", () => {
                location.href = "formulario.html?id=" +
                    encodeURIComponent(b.dataset.editar);
            });
        });

        document.querySelectorAll("[data-eliminar]").forEach(b => {
            b.addEventListener("click", () => {
                if (!confirm("¿Eliminar este movimiento?")) return;

                gastos = gastos.filter(g => g.id !== b.dataset.eliminar);

                guardarDatos();
                actualizarInterfaz();
            });
        });

        // Totales (sobre la lista filtrada)
        let totalIngresos = 0;
        let totalGastos = 0;

        lista.forEach(g => {
            const monto = Number(g.monto);
            if (g.tipo === "ingreso") totalIngresos += monto;
            else totalGastos += monto;
        });

        const balance = totalIngresos - totalGastos;

        $("estadisticas").textContent =
            `Cantidad: ${lista.length} | Ingresos: $${totalIngresos.toFixed(2)} | Gastos: $${totalGastos.toFixed(2)} | Balance: $${balance.toFixed(2)}`;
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
                    Ver movimientos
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

                if (!confirm("¿Eliminar familiar? Sus movimientos se conservarán."))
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
                if ($("filtro-tipo")) $("filtro-tipo").value = "";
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

    if ($("filtro-tipo")) {
        $("filtro-tipo").addEventListener("change", mostrarGastos);
    }

    $("btn-limpiar-filtros").addEventListener("click", () => {
        $("busqueda").value = "";
        $("filtro-familiar").value = "";
        $("filtro-categoria").value = "";
        if ($("filtro-tipo")) $("filtro-tipo").value = "";

        actualizarInterfaz();
    });

    $("btn-nuevo-gasto").addEventListener("click", () => {
        location.href = "formulario.html";
    });

    $("btn-exportar").addEventListener("click", () => {
        const filas = [
            ["Fecha", "Tipo", "Familiar", "Categoría", "Monto", "Observaciones"],
            ...gastosFiltrados().map(g => [
                g.fecha,
                g.tipo === "ingreso" ? "Ingreso" : "Gasto",
                g.miembro,
                g.categoria,
                g.monto,
                g.observaciones || ""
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
        a.download = "movimientos_familiares.csv";
        a.click();

        URL.revokeObjectURL(url);
    });

    actualizarInterfaz();
}


// este es el formulario para agregar o modificar movimientos
if ($("form-gasto")) {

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
        $("titulo-formulario").textContent = "Modificar movimiento";

        $("gasto-id").value = gastoEditar.id;
        $("tipo").value = gastoEditar.tipo || "gasto";
        $("fecha").value = gastoEditar.fecha;
        $("miembro").value = gastoEditar.miembro;
        $("categoria").value = gastoEditar.categoria;
        $("monto").value = gastoEditar.monto;
        $("observaciones").value = gastoEditar.observaciones || "";
    } else {
        $("fecha").value = new Date().toISOString().slice(0, 10);
        $("tipo").value = "gasto";
    }

    $("form-gasto").addEventListener("submit", e => {
        e.preventDefault();

        const tipo = $("tipo").value;
        const fecha = $("fecha").value;
        const miembro = $("miembro").value.trim();
        const categoria = $("categoria").value.trim();
        const monto = Number($("monto").value);
        const observaciones = $("observaciones").value.trim();
        const id = $("gasto-id").value;

        if (!fecha || !miembro || !categoria ||
            !Number.isFinite(monto) || monto <= 0 ||
            (tipo !== "ingreso" && tipo !== "gasto")) {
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
            tipo,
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

        location.href = "listado.html";
    });

    $("btn-cancelar-form").addEventListener("click", () => {
        location.href = "listado.html";
    });
}


// funciones auxiliares del formulario
function obtenerNombresParaFormulario() {
    return [...new Set([
        ...familiares.map(f => f.nombre),
        ...gastos.map(g => g.miembro)
    ])];
}

function obtenerCategoriasParaFormulario() {
    return [...new Set(gastos.map(g => g.categoria))];
}
