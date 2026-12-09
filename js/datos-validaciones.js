const LIMITES = {
    nombreFamilia: { min: 3, max: 30 },
    contrasena:    { min: 4, max: 30 },
    persona:       { min: 2, max: 30 },
    categoria:     { min: 2, max: 30 },
    observaciones: { max: 200 },
    montoMax: 100000000,
    fechaMin: "2000-01-01"
};

//ALMACENAMIENTO 

function cargar(clave, inicial = []) {
    try {
        const dato = JSON.parse(localStorage.getItem(clave));
        if (dato === null || dato === undefined) return inicial;
        if (Array.isArray(inicial) && !Array.isArray(dato)) return inicial;
        return dato;
    } catch (error) {
        console.error("Datos dañados en " + clave, error);
        return inicial;
    }
}


function guardar(clave, valor) {
    try {
        localStorage.setItem(clave, JSON.stringify(valor));
        return true;
    } catch (error) {
        console.error("No se pudo guardar " + clave, error);
        return false;
    }
}

function depurarGastos(lista) {
    return lista
        .filter(g => g && typeof g === "object" && g.id && g.fecha &&
                     g.miembro && g.categoria && Number.isFinite(Number(g.monto)))
        .map(g => ({
            ...g,
            miembro: String(g.miembro),
            categoria: String(g.categoria),
            monto: Number(g.monto),
            observaciones: String(g.observaciones || "")
        }));
}

function depurarFamiliares(lista) {
    return lista.filter(f => f && f.id && typeof f.nombre === "string" && f.nombre.trim());
}

//LIMPIEZA DE TEXTO 


function limpiarTexto(texto) {
    return String(texto ?? "").trim().replace(/\s+/g, " ");
}


function normalizarNombre(texto) {
    return limpiarTexto(texto)
        .toLowerCase()
        .split(" ")
        .map(p => p.charAt(0).toUpperCase() + p.slice(1))
        .join(" ");
}


function nombreExistente(texto, lista) {
    const igual = lista.find(n => n.toLowerCase() === texto.toLowerCase());
    return igual || texto;
}

//FECHAS 

function hoyISO() {
    const h = new Date();
    const dos = n => String(n).padStart(2, "0");
    return `${h.getFullYear()}-${dos(h.getMonth() + 1)}-${dos(h.getDate())}`;
}


function esFechaReal(fecha) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(fecha)) return false;
    const [a, m, d] = fecha.split("-").map(Number);
    const dt = new Date(a, m - 1, d);
    return dt.getFullYear() === a && dt.getMonth() === m - 1 && dt.getDate() === d;
}

//VALIDACIONES 

function validarFecha(fecha) {
    if (!fecha) return ["Elegí una fecha."];
    if (!esFechaReal(fecha)) return ["La fecha no es válida."];
    if (fecha > hoyISO()) return ["La fecha no puede ser futura."];
    if (fecha < LIMITES.fechaMin) return ["La fecha es demasiado antigua."];
    return [];
}

function validarMonto(monto) {
    if (!Number.isFinite(monto)) return ["El monto debe ser un número."];
    if (monto <= 0) return ["El monto debe ser mayor a 0."];
    if (monto > LIMITES.montoMax) return ["El monto es demasiado grande."];
    if (Math.round(monto * 100) / 100 !== monto) return ["El monto puede tener hasta 2 decimales."];
    return [];
}

//Formato de un nombre de familiar 
function validarFormatoPersona(nombre) {
    const { min, max } = LIMITES.persona;
    if (!nombre) return ["Ingresá el nombre del familiar."];
    if (nombre.length < min || nombre.length > max)
        return [`El nombre del familiar debe tener entre ${min} y ${max} caracteres.`];
    if (!/^\p{L}[\p{L} .'-]*$/u.test(nombre))
        return ["El nombre del familiar solo puede tener letras."];
    return [];
}


function validarNombrePersona(nombre, familiares, idActual = null) {
    const errores = validarFormatoPersona(nombre);
    if (errores.length) return errores;
    const repetido = familiares.some(f =>
        f.id !== idActual && f.nombre.toLowerCase() === nombre.toLowerCase());
    return repetido ? ["Ese familiar ya existe."] : [];
}

function validarCategoria(categoria) {
    const { min, max } = LIMITES.categoria;
    if (!categoria) return ["Ingresá una categoría."];
    if (categoria.length < min || categoria.length > max)
        return [`La categoría debe tener entre ${min} y ${max} caracteres.`];
    if (!/^[\p{L}\p{N}][\p{L}\p{N} .'&-]*$/u.test(categoria))
        return ["La categoría tiene caracteres no permitidos."];
    return [];
}


function validarGasto({ fecha, miembro, categoria, monto, observaciones }) {
    const errores = [
        ...validarFecha(fecha),
        ...validarFormatoPersona(miembro),
        ...validarCategoria(categoria),
        ...validarMonto(monto)
    ];
    if ((observaciones || "").length > LIMITES.observaciones.max)
        errores.push(`Las observaciones no pueden superar los ${LIMITES.observaciones.max} caracteres.`);
    return errores;
}


function validarRegistro(nombre, contrasena, confirmar, cuentas) {
    const errores = [];
    const n = LIMITES.nombreFamilia, c = LIMITES.contrasena;

    if (!nombre) {
        errores.push("Ingresá un nombre de familia.");
    } else if (nombre.length < n.min || nombre.length > n.max) {
        errores.push(`El nombre de familia debe tener entre ${n.min} y ${n.max} caracteres.`);
    } else if (!/^[\p{L}\p{N}][\p{L}\p{N} ._'-]*$/u.test(nombre)) {
        errores.push("El nombre de familia solo puede tener letras, números y espacios.");
    } else if (cuentas.some(x => x.nombre.toLowerCase() === nombre.toLowerCase())) {
        errores.push("Ya existe una familia con ese nombre.");
    }

    if (contrasena.trim() === "" || contrasena.length < c.min || contrasena.length > c.max) {
        errores.push(`La contraseña debe tener entre ${c.min} y ${c.max} caracteres.`);
    }
    if (contrasena !== confirmar) {
        errores.push("Las contraseñas no coinciden.");
    }
    return errores;
}
