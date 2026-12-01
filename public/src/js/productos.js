const formulario = document.getElementById("formProducto");
const contenedorProductos = document.getElementById("productos");

const btnFiltro = document.getElementById("btnFiltro");
const menuFiltro = document.getElementById("menuFiltro");
const buscador = document.getElementById("buscar");

// ======================================
// VISTA PREVIA DE IMAGEN DEL PRODUCTO
// ======================================

const imagenProducto = document.getElementById("imagenProducto");

const vistaPreviaImagen = document.getElementById("vistaPreviaImagen");

const contenedorVistaPrevia = document.getElementById("contenedorVistaPrevia");


imagenProducto.addEventListener("change", function() {

    const archivo = imagenProducto.files[0];

    // Si no se seleccionó una imagen
    if (!archivo) {

        contenedorVistaPrevia.style.display = "none";

        vistaPreviaImagen.src = "";

        return;

    }

    // Validar que sea una imagen
    if (!archivo.type.startsWith("image/")) {

        alert("Selecciona un archivo de imagen válido.");

        imagenProducto.value = "";

        return;

    }

    // Mostrar vista previa
    const lector = new FileReader();

    lector.onload = function(event) {

        vistaPreviaImagen.src = event.target.result;

        contenedorVistaPrevia.style.display = "block";

    };

    lector.readAsDataURL(archivo);

});


// ======================================
// DATOS DE LOS PRODUCTOS
// ======================================

let listaProductos = [];

// ======================================
// CARGAR PRODUCTOS DESDE MYSQL
// ======================================

async function cargarProductos() {

    try {

        const respuesta = await fetch('/api/productos');

        const productos = await respuesta.json();


        if (!respuesta.ok) {

            alert(productos.mensaje);

            return;

        }


        // Guardamos los productos obtenidos
        listaProductos = productos;


        // Mostramos los productos
        mostrarProductos(listaProductos);


        // Actualizamos las categorías
        crearCategorias();


    } catch (error) {

        console.error('Error al cargar productos:', error);

        alert('No se pudieron cargar los productos');

    }

}

// ======================================
// MOSTRAR PRODUCTOS
// ======================================


function mostrarProductos(productos) {

    contenedorProductos.innerHTML = "";

    productos.forEach(function(producto) {

        const tarjeta = document.createElement("div");

        tarjeta.classList.add("producto");

        tarjeta.innerHTML = `

            ${
                producto.imagen
                ? `<img src="${producto.imagen}" alt="${producto.nombre}">`
                : `
                    <div class="imagen-sin-producto">
                        <i class="fa-solid fa-image"></i>
                        <p>Sin fotografía</p>
                    </div>
                `
            }

            <div class="informacion-producto">

                <p>${producto.nombre}</p>

                <p>cant: ${producto.cantidad}</p>

                <p>categoría: ${producto.categoria}</p>

                <p>precio: $${Number(producto.precio).toLocaleString("es-CO")}</p>

            </div>

        `;

        contenedorProductos.appendChild(tarjeta);

    });

}



// ======================================
// CREAR CATEGORÍAS DEL FILTRO
// ======================================

function crearCategorias() {

    // Limpiamos el menú
    menuFiltro.innerHTML = "";

    // Lista donde guardaremos las categorías
    const categorias = [];

    // Recorremos todos los productos
    listaProductos.forEach(function(producto) {

        // Evitamos categorías repetidas
        if (!categorias.includes(producto.categoria)) {

            categorias.push(producto.categoria);

        }

    });


    // Creamos un botón para cada categoría
    categorias.forEach(function(categoria) {

        const boton = document.createElement("button");

        boton.classList.add("categoria");

        boton.textContent = categoria;


        // Al hacer clic en una categoría
        boton.addEventListener("click", function() {

            filtrarProductos(categoria);

            menuFiltro.classList.remove("mostrar");

        });


        menuFiltro.appendChild(boton);

    });

}

// ======================================
// BUSCAR PRODUCTOS
// ======================================

buscador.addEventListener("input", function() {

    const texto = buscador.value.toLowerCase().trim();

    const productosFiltrados = listaProductos.filter(function(producto) {

        return (
            producto.nombre.toLowerCase().includes(texto) ||
            producto.categoria.toLowerCase().includes(texto)
        );

    });

    mostrarProductos(productosFiltrados);

});

// ======================================
// FILTRAR PRODUCTOS
// ======================================

function filtrarProductos(categoria) {

    const productosFiltrados = listaProductos.filter(function(producto) {

        return producto.categoria === categoria;

    });

    mostrarProductos(productosFiltrados);

}


// ======================================
// ABRIR / CERRAR FILTRO
// ======================================

btnFiltro.addEventListener("click", function(event) {

    // Evita que el clic se propague a otros elementos
    event.stopPropagation();

    // Abre o cierra el menú
    menuFiltro.classList.toggle("mostrar");

});


// ======================================
// CERRAR FILTRO AL HACER CLIC AFUERA
// ======================================

document.addEventListener("click", function(event) {

    if (
        !menuFiltro.contains(event.target) &&
        !btnFiltro.contains(event.target)
    ) {

        menuFiltro.classList.remove("mostrar");

    }

});


// ======================================
// CREAR NUEVO PRODUCTO
// ======================================


formulario.addEventListener("submit", async function(event) {

    event.preventDefault();

    const nombre = document.getElementById("nombre").value.trim();
    const categoria = document.getElementById("categoria").value.trim();
    const precio = document.getElementById("precio").value;
    const cantidad = document.getElementById("cantidad").value;

    const archivo = imagenProducto.files[0];

    // Validar campos
    if (!nombre || !categoria || precio === "" || cantidad === "") {
        alert("Todos los campos son obligatorios");
        return;
    }

    // Validar cantidad
    if (Number(cantidad) < 0) {
        alert("La cantidad no puede ser negativa");
        return;
    }

    // Validar fotografía
    if (archivo) {

        const tiposPermitidos = [
            "image/jpeg",
            "image/png",
            "image/webp"
        ];

        if (!tiposPermitidos.includes(archivo.type)) {
            alert("Selecciona una imagen JPG, PNG o WEBP");
            return;
        }

        if (archivo.size > 5 * 1024 * 1024) {
            alert("La imagen no puede superar los 5 MB");
            return;
        }

    }

    try {

        // Crear formulario para enviar datos y fotografía
        const datosFormulario = new FormData();

        datosFormulario.append("nombre", nombre);
        datosFormulario.append("categoria", categoria);
        datosFormulario.append("precio", precio);
        datosFormulario.append("cantidad", cantidad);

        if (archivo) {
            datosFormulario.append("imagen", archivo);
        }

        // Enviar al servidor
        const respuesta = await fetch("/api/productos", {
            method: "POST",
            body: datosFormulario
        });

        const datos = await respuesta.json();

        if (!respuesta.ok) {
            alert(datos.mensaje || "No se pudo agregar el producto");
            return;
        }

        alert(datos.mensaje);

        formulario.reset();

        // Limpiar vista previa
        vistaPreviaImagen.src = "";
        contenedorVistaPrevia.style.display = "none";

        // Actualizar lista de productos
        await cargarProductos();

    } catch (error) {

        console.error("Error al agregar producto:", error);

        alert("No se pudo conectar con el servidor");

    }

});

// ======================================
// CARGA INICIAL
// ======================================

cargarProductos();

//CERRAR SESION

const btnCerrarSesion = document.getElementById('btnCerrarSesion');

if (btnCerrarSesion) {

    btnCerrarSesion.addEventListener('click', async (evento) => {

        evento.preventDefault();

        try {

            const respuesta = await fetch('/api/usuarios/logout', {
                method: 'POST'
            });

            const datos = await respuesta.json();

            if (!respuesta.ok) {
                alert(datos.mensaje);
                return;
            }

            window.location.href = 'login.html';

        } catch (error) {

            console.error('Error al cerrar sesión:', error);

            alert('No se pudo cerrar la sesión');

        }

    });

    // ======================================
// NOTIFICACIONES
// ======================================

const btnNotificaciones =
    document.getElementById("btnNotificaciones");

const panelNotificaciones =
    document.getElementById("panelNotificaciones");


// ======================================
// ABRIR / CERRAR NOTIFICACIONES
// ======================================

btnNotificaciones.addEventListener("click", function(event) {

    event.stopPropagation();

    panelNotificaciones.classList.toggle("mostrar");

});


// ======================================
// CERRAR AL HACER CLIC AFUERA
// ======================================

document.addEventListener("click", function(event) {

    if (
        !panelNotificaciones.contains(event.target) &&
        !btnNotificaciones.contains(event.target)
    ) {

        panelNotificaciones.classList.remove("mostrar");

    }

});

// ======================================
// CARGAR ALERTAS
// ======================================

async function cargarAlertas() {

    try {

        const respuesta = await fetch("/api/alertas");

        if (!respuesta.ok) {

            throw new Error("No se pudieron obtener las alertas");

        }

        const alertas = await respuesta.json();

        console.log("Alertas recibidas:", alertas);

        mostrarAlertas(alertas);

    } catch (error) {

        console.error(
            "Error al cargar alertas:",
            error
        );

    }

}

// ======================================
// MOSTRAR ALERTAS
// ======================================

function mostrarAlertas(alertas) {

    const contadorAlertas =
        document.getElementById("contadorAlertas");

    const listaAlertas =
        document.getElementById("listaAlertas");


    // ==================================
    // ACTUALIZAR CONTADOR
    // ==================================

    contadorAlertas.textContent = alertas.length;


    // ==================================
    // SI NO HAY ALERTAS
    // ==================================

    if (alertas.length === 0) {

        listaAlertas.innerHTML = `
            <p class="sin-alertas">
                No hay alertas.
            </p>
        `;

        return;

    }


    // ==================================
    // CREAR NOTIFICACIONES
    // ==================================

    listaAlertas.innerHTML = "";


    alertas.forEach(function(alerta) {

        const notificacion =
            document.createElement("div");

        notificacion.classList.add(
            "item-alerta"
        );


        let mensaje = "";


        // Stock bajo

        if (
            alerta.cantidad <=
            alerta.stock_minimo
        ) {

            mensaje += `
                <strong>⚠️ Stock bajo</strong>
                <p>
                    ${alerta.nombre}
                    tiene ${alerta.cantidad}
                    unidades.
                </p>
            `;

        }


        // Vencimiento cercano

        if (alerta.fecha_vencimiento) {

            const fechaVencimiento =
                new Date(
                    alerta.fecha_vencimiento
                );

            const hoy = new Date();

            const diferencia =
                fechaVencimiento - hoy;

            const dias =
                Math.ceil(
                    diferencia /
                    (1000 * 60 * 60 * 24)
                );


            if (dias <= 7) {

                mensaje += `
                    <strong>📅 Vencimiento cercano</strong>
                    <p>
                        ${alerta.nombre}
                        vence en aproximadamente
                        ${dias} días.
                    </p>
                `;

            }

        }


        notificacion.innerHTML = mensaje;

        listaAlertas.appendChild(
            notificacion
        );

    });

}

// ======================================
// CARGAR ALERTAS AL INICIAR
// ======================================

cargarAlertas();

}