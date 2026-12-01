
const express = require('express');
const conexion = require('../../config/database');

const multer = require('multer');
const path = require('path');
const fs = require('fs');

const router = express.Router();


// =====================================
// CONFIGURACIÓN DE IMÁGENES
// =====================================

// Crear carpeta uploads si no existe
const carpetaImagenes = path.join(__dirname, '../../uploads');

if (!fs.existsSync(carpetaImagenes)) {
    fs.mkdirSync(carpetaImagenes, { recursive: true });
}

// Configurar almacenamiento
const almacenamiento = multer.diskStorage({

    destination: function (req, file, cb) {
        cb(null, carpetaImagenes);
    },

    filename: function (req, file, cb) {

        const extension = path.extname(file.originalname).toLowerCase();

        const nombreArchivo = `producto-${Date.now()}${extension}`;

        cb(null, nombreArchivo);

    }

});

// Validar formatos permitidos
const filtroImagenes = (req, file, cb) => {

    const tiposPermitidos = [
        'image/jpeg',
        'image/png',
        'image/webp'
    ];

    if (tiposPermitidos.includes(file.mimetype)) {
        cb(null, true);
    } else {
        cb(new Error('Solo se permiten imágenes JPG, PNG o WEBP'));
    }

};

// Crear middleware de Multer
const subirImagen = multer({

    storage: almacenamiento,

    fileFilter: filtroImagenes,

    limits: {
        fileSize: 5 * 1024 * 1024
    }

});


// =====================================
// OBTENER TODOS LOS PRODUCTOS
// =====================================

router.get('/', async (req, res) => {

    try {

        const [productos] = await conexion.query(
            `SELECT * 
             FROM productos
             WHERE activo = 1
             ORDER BY id DESC`
        );

        res.status(200).json(productos);

    } catch (error) {

        console.error(
            'Error al obtener productos:',
            error
        );

        res.status(500).json({
            mensaje: 'Error al obtener los productos'
        });

    }

});


// =====================================
// AGREGAR PRODUCTO
// =====================================

router.post('/', subirImagen.single('imagen'), async (req, res) => {

    try {

        const {
            nombre,
            categoria,
            precio,
            cantidad
        } = req.body;


        // ==================================
        // VALIDAR CAMPOS OBLIGATORIOS
        // ==================================

        if (
            !nombre ||
            !categoria ||
            precio === undefined ||
            precio === null ||
            cantidad === undefined ||
            cantidad === null
        ) {

            return res.status(400).json({
                mensaje: 'Todos los campos son obligatorios'
            });

        }


        // ==================================
        // VALIDAR NOMBRE Y CATEGORÍA
        // ==================================

        const nombreLimpio = String(nombre).trim();
        const categoriaLimpia = String(categoria).trim();

        const soloNumeros = /^\d+(?:[.,]\d+)?$/;

        if (
            soloNumeros.test(nombreLimpio) ||
            soloNumeros.test(categoriaLimpia)
        ) {

            return res.status(400).json({
                mensaje: 'El nombre y la categoría no pueden contener únicamente números'
            });

        }


        // ==================================
        // VALIDAR PRECIO
        // ==================================

        const precioNumerico = Number(precio);

        if (
            !Number.isFinite(precioNumerico) ||
            precioNumerico < 0
        ) {

            return res.status(400).json({
                mensaje: 'El precio no puede ser negativo y debe ser un número válido'
            });

        }


        // ==================================
        // COMPROBAR PRODUCTOS DUPLICADOS
        // ==================================

        const [productosExistentes] = await conexion.query(
            `SELECT id
             FROM productos
             WHERE LOWER(TRIM(nombre)) = LOWER(?)
             AND activo = 1`,
            [nombreLimpio]
        );


        if (productosExistentes.length > 0) {

            return res.status(409).json({
                mensaje: 'Ya existe un producto con ese nombre'
            });

        }


        // ==================================
        // INSERTAR PRODUCTO
        // ==================================

        // Obtener la ruta de la fotografía
            const imagen = req.file
            ? `/uploads/${req.file.filename}`
            : null;


        // Insertar producto
        const [resultado] = await conexion.query(
        `INSERT INTO productos
        (nombre, categoria, precio, cantidad, imagen)
        VALUES (?, ?, ?, ?, ?)`,
        [
        nombreLimpio,
        categoriaLimpia,
        precioNumerico,
        cantidad,
        imagen
        ]
        );


        // ==================================
        // REGISTRAR ENTRADA INICIAL
        // ==================================

        await conexion.query(
            `INSERT INTO entradas
            (producto_id, cantidad, fecha, observaciones)
            VALUES (?, ?, CURDATE(), ?)`,
            [
                resultado.insertId,
                cantidad,
                "Entrada inicial del producto"
            ]
        );


        // ==================================
        // RESPUESTA
        // ==================================

        res.status(201).json({
            mensaje: 'Producto agregado correctamente',
            id: resultado.insertId
        });


    } catch (error) {

        console.error('Error al agregar producto:', error);

        res.status(500).json({
            mensaje: 'Error al agregar el producto'
        });

    }

});



// =====================================
// MODIFICAR PRODUCTO
// =====================================

router.put('/:id', subirImagen.single('imagen'), async (req, res) => {

    try {

        const { id } = req.params;

        const {
            nombre,
            categoria,
            precio,
            cantidad
        } = req.body;


        // ==================================
        // VALIDAR CAMPOS
        // ==================================

        if (
            !nombre ||
            !categoria ||
            precio === undefined ||
            precio === null ||
            cantidad === undefined ||
            cantidad === null
        ) {

            return res.status(400).json({
                mensaje: 'Todos los campos son obligatorios'
            });

        }


        // ==================================
        // VALIDAR NOMBRE Y CATEGORÍA
        // ==================================

        const nombreLimpio = String(nombre).trim();
        const categoriaLimpia = String(categoria).trim();

        const soloNumeros = /^\d+(?:[.,]\d+)?$/;

        if (
            soloNumeros.test(nombreLimpio) ||
            soloNumeros.test(categoriaLimpia)
        ) {

            return res.status(400).json({
                mensaje: 'El nombre y la categoría no pueden contener únicamente números'
            });

        }


        // ==================================
        // VALIDAR PRECIO
        // ==================================

        const precioNumerico = Number(precio);

        if (
            !Number.isFinite(precioNumerico) ||
            precioNumerico < 0
        ) {

            return res.status(400).json({
                mensaje: 'El precio no puede ser negativo y debe ser un número válido'
            });

        }


        // ==================================
        // COMPROBAR QUE EL PRODUCTO EXISTE
        // ==================================

        const [productos] = await conexion.query(
            'SELECT * FROM productos WHERE id = ?',
            [id]
        );


        if (productos.length === 0) {

            return res.status(404).json({
                mensaje: 'El producto no existe'
            });

        }


        // ==================================
        // COMPROBAR NOMBRES DUPLICADOS
        // ==================================

        const [productosExistentes] = await conexion.query(
            `SELECT id
             FROM productos
             WHERE LOWER(TRIM(nombre)) = LOWER(?)
             AND id != ?
             AND activo = 1`,
            [nombreLimpio, id]
        );


        if (productosExistentes.length > 0) {

            return res.status(409).json({
                mensaje: 'Ya existe otro producto con ese nombre'
            });

        }


        // ==================================
        // ACTUALIZAR PRODUCTO
        // ==================================

 
        // Mantener la fotografía anterior si no se seleccionó otra
        const imagen = req.file
        ? `/uploads/${req.file.filename}`
        : productos[0].imagen;


        await conexion.query(
        `UPDATE productos
        SET nombre = ?,
         categoria = ?,
         precio = ?,
         cantidad = ?,
         imagen = ?
         WHERE id = ?`,
        [
        nombreLimpio,
        categoriaLimpia,
        precioNumerico,
        cantidad,
        imagen,
        id
        ]
    );

        // ==================================
        // RESPUESTA
        // ==================================

        res.status(200).json({
            mensaje: 'Producto modificado correctamente'
        });


    } catch (error) {

        console.error(
            'Error al modificar producto:',
            error
        );

        res.status(500).json({
            mensaje: 'Error al modificar el producto'
        });

    }

});

// =====================================
// ELIMINAR PRODUCTO
// =====================================

router.delete('/:id', async (req, res) => {

    try {

        const { id } = req.params;


        // ==================================
        // COMPROBAR QUE EL PRODUCTO EXISTE
        // ==================================

        const [productos] = await conexion.query(
            'SELECT * FROM productos WHERE id = ?',
            [id]
        );


        if (productos.length === 0) {

            return res.status(404).json({
                mensaje: 'El producto no existe'
            });

        }


        // ==================================
        // ELIMINAR PRODUCTO
        // ==================================

       await conexion.query(
        'UPDATE productos SET activo = 0 WHERE id = ?',
         [id]
        );

        // ==================================
        // RESPUESTA
        // ==================================

        res.status(200).json({
            mensaje: 'Producto eliminado correctamente'
        });


    } catch (error) {

        console.error(
            'Error al eliminar producto:',
            error
        );

        res.status(500).json({
            mensaje: 'Error al eliminar el producto'
        });

    }

});

module.exports = router;