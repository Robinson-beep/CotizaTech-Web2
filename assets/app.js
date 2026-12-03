// =========================================================================
// COTIZATECH - VERSIÓN AUTOCONTENIDA PARA VERCEL (PERSISTENCIA LOCALSTORAGE)
// =========================================================================

const STORAGE_KEYS = {
    AUTH: 'cotizatech_auth_v1',
    EQUIPOS: 'cotizatech_equipos_v1',
    COTIZACIONES: 'cotizatech_cotizaciones_v1'
};

const EQUIPOS_INICIALES = [
    { id: 1, sku: 'COMP-001', categoria: 'Laptop', marca: 'Dell', modelo: 'XPS 13', precio_unitario: 1200.00, stock: 10 },
    { id: 2, sku: 'COMP-002', categoria: 'Laptop', marca: 'HP', modelo: 'Spectre x360', precio_unitario: 1100.00, stock: 15 },
    { id: 3, sku: 'COMP-003', categoria: 'Laptop', marca: 'Apple', modelo: 'MacBook Pro', precio_unitario: 2000.00, stock: 8 },
    { id: 4, sku: 'COMP-004', categoria: 'Desktop', marca: 'Lenovo', modelo: 'ThinkCentre M720', precio_unitario: 800.00, stock: 20 },
    { id: 5, sku: 'COMP-005', categoria: 'Desktop', marca: 'Acer', modelo: 'Aspire TC-895', precio_unitario: 650.00, stock: 25 },
    { id: 6, sku: 'COMP-006', categoria: 'Monitor', marca: 'Samsung', modelo: 'Odyssey G7', precio_unitario: 550.00, stock: 30 },
    { id: 7, sku: 'COMP-007', categoria: 'Monitor', marca: 'LG', modelo: 'UltraGear 27GL850-B', precio_unitario: 400.00, stock: 35 },
    { id: 8, sku: 'COMP-008', categoria: 'Printer', marca: 'Brother', modelo: 'HL-L2350DW', precio_unitario: 150.00, stock: 40 },
    { id: 9, sku: 'COMP-009', categoria: 'Printer', marca: 'Canon', modelo: 'PIXMA TR4520', precio_unitario: 120.00, stock: 45 },
    { id: 10, sku: 'COMP-010', categoria: 'Router', marca: 'TP-Link', modelo: 'Archer A7', precio_unitario: 60.00, stock: 50 }
];

let inventarioGlobal = [];
let carrito = new Map();
let modalEquipoBS = null;
let modalHistorialBS = null;

function inicializarStorage() {
    if (!localStorage.getItem(STORAGE_KEYS.EQUIPOS)) {
        localStorage.setItem(STORAGE_KEYS.EQUIPOS, JSON.stringify(EQUIPOS_INICIALES));
    }
    if (!localStorage.getItem(STORAGE_KEYS.COTIZACIONES)) {
        localStorage.setItem(STORAGE_KEYS.COTIZACIONES, JSON.stringify([]));
    }
}

function obtenerEquiposStorage() {
    return JSON.parse(localStorage.getItem(STORAGE_KEYS.EQUIPOS) || '[]');
}

function guardarEquiposStorage(lista) {
    localStorage.setItem(STORAGE_KEYS.EQUIPOS, JSON.stringify(lista));
}

function obtenerCotizacionesStorage() {
    return JSON.parse(localStorage.getItem(STORAGE_KEYS.COTIZACIONES) || '[]');
}

function guardarCotizacionesStorage(lista) {
    localStorage.setItem(STORAGE_KEYS.COTIZACIONES, JSON.stringify(lista));
}

function escaparHTML(texto) {
    return String(texto ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#039;');
}

function obtenerFechaActual() {
    const ahora = new Date();
    const pad = n => String(n).padStart(2, '0');
    return `${ahora.getFullYear()}-${pad(ahora.getMonth() + 1)}-${pad(ahora.getDate())} ${pad(ahora.getHours())}:${pad(ahora.getMinutes())}:${pad(ahora.getSeconds())}`;
}

document.addEventListener('DOMContentLoaded', () => {
    inicializarStorage();

    if (document.getElementById('tablaEquipos')) {
        const elModalEq = document.getElementById('modalEquipo');
        const elModalHist = document.getElementById('modalHistorial');
        if (elModalEq && window.bootstrap) modalEquipoBS = new bootstrap.Modal(elModalEq);
        if (elModalHist && window.bootstrap) modalHistorialBS = new bootstrap.Modal(elModalHist);

        cargarEquipos();
        renderizarCarrito();
    }
});

function cerrarSesion() {
    localStorage.removeItem(STORAGE_KEYS.AUTH);
    window.location.href = 'index.html';
}

// =========================================================================
// CRUD DE INVENTARIO
// =========================================================================
function cargarEquipos() {
    inventarioGlobal = obtenerEquiposStorage();
    renderizarTabla(inventarioGlobal);
}

function renderizarTabla(arrayEquipos) {
    const tbody = document.getElementById('tablaEquipos');
    if (!tbody) return;

    if (arrayEquipos.length === 0) {
        tbody.innerHTML = '<tr><td colspan="5" class="text-center text-muted py-4">No se encontraron equipos en el inventario.</td></tr>';
        return;
    }

    let html = '';
    arrayEquipos.forEach(eq => {
        const sinStock = Number(eq.stock) <= 0;
        html += `
            <tr>
                <td><span class="mono-code fw-bold">${escaparHTML(eq.sku)}</span></td>
                <td>
                    <div class="fw-semibold text-dark">${escaparHTML(eq.marca)} ${escaparHTML(eq.modelo)}</div>
                    <span class="badge bg-light text-secondary border" style="font-size: 0.7rem;">${escaparHTML(eq.categoria)}</span>
                </td>
                <td class="text-success fw-bold" style="font-family: 'JetBrains Mono', monospace;">$${Number(eq.precio_unitario).toFixed(2)}</td>
                <td><span class="small fw-semibold ${sinStock ? 'text-danger' : 'text-muted'}">${Number(eq.stock)} unid.</span></td>
                <td class="text-end text-nowrap">
                    <button class="btn btn-sm btn-success me-1 rounded-2" title="Agregar al carrito" ${sinStock ? 'disabled' : ''} onclick="agregarAlCarrito(${eq.id})">
                        <i class="bi bi-cart-plus"></i>
                    </button>
                    <button class="btn btn-sm btn-outline-secondary me-1 rounded-2" title="Editar" onclick="editarEquipo(${eq.id})">
                        <i class="bi bi-pencil-square"></i>
                    </button>
                    <button class="btn btn-sm btn-outline-danger rounded-2" title="Eliminar" onclick="eliminarEquipo(${eq.id})">
                        <i class="bi bi-trash"></i>
                    </button>
                </td>
            </tr>
        `;
    });
    tbody.innerHTML = html;
}

function filtrarTabla() {
    const input = document.getElementById('buscador');
    const textoBuscado = (input ? input.value : '').trim().toLocaleLowerCase();
    const equiposFiltrados = inventarioGlobal.filter(eq => {
        const descripcion = `${eq.sku} ${eq.categoria} ${eq.marca} ${eq.modelo}`.toLocaleLowerCase();
        return descripcion.includes(textoBuscado);
    });
    renderizarTabla(equiposFiltrados);
}

function abrirModal() {
    const form = document.getElementById('formEquipo');
    if (form) form.reset();
    document.getElementById('eq_id').value = '';
    document.getElementById('tituloModal').textContent = 'Registrar Nuevo Equipo';
    if (modalEquipoBS) modalEquipoBS.show();
}

function editarEquipo(id) {
    const eq = inventarioGlobal.find(item => Number(item.id) === Number(id));
    if (!eq) return;

    document.getElementById('eq_id').value = eq.id;
    document.getElementById('eq_sku').value = eq.sku;
    document.getElementById('eq_categoria').value = eq.categoria;
    document.getElementById('eq_marca').value = eq.marca;
    document.getElementById('eq_modelo').value = eq.modelo;
    document.getElementById('eq_precio').value = eq.precio_unitario;
    document.getElementById('eq_stock').value = eq.stock;

    document.getElementById('tituloModal').textContent = 'Editar Equipo';
    if (modalEquipoBS) modalEquipoBS.show();
}

function guardarEquipo(e) {
    if (e) e.preventDefault();

    const id = document.getElementById('eq_id').value;
    const sku = document.getElementById('eq_sku').value.trim();
    const categoria = document.getElementById('eq_categoria').value;
    const marca = document.getElementById('eq_marca').value.trim();
    const modelo = document.getElementById('eq_modelo').value.trim();
    const precio_unitario = parseFloat(document.getElementById('eq_precio').value);
    const stock = parseInt(document.getElementById('eq_stock').value, 10);

    if (!sku || !categoria || !marca || !modelo || isNaN(precio_unitario) || isNaN(stock)) {
        alert('Complete todos los campos del equipo correctamente.');
        return;
    }

    let lista = obtenerEquiposStorage();

    if (id) {
        lista = lista.map(item => Number(item.id) === Number(id)
            ? { ...item, sku, categoria, marca, modelo, precio_unitario, stock }
            : item
        );
    } else {
        if (lista.some(item => item.sku.toLowerCase() === sku.toLowerCase())) {
            alert('Ya existe un equipo con ese SKU.');
            return;
        }
        const nuevoId = lista.length > 0 ? Math.max(...lista.map(i => Number(i.id))) + 1 : 1;
        lista.unshift({ id: nuevoId, sku, categoria, marca, modelo, precio_unitario, stock });
    }

    guardarEquiposStorage(lista);
    cargarEquipos();
    if (modalEquipoBS) modalEquipoBS.hide();
}

function eliminarEquipo(id) {
    if (!confirm('¿Seguro que deseas eliminar este equipo del inventario?')) return;
    const lista = obtenerEquiposStorage().filter(item => Number(item.id) !== Number(id));
    guardarEquiposStorage(lista);
    carrito.delete(Number(id));
    cargarEquipos();
    renderizarCarrito();
}

// =========================================================================
// CARRITO DE COMPRAS Y GENERACIÓN DE FACTURA
// =========================================================================
function agregarAlCarrito(id) {
    const equipo = inventarioGlobal.find(eq => Number(eq.id) === Number(id));
    if (!equipo || Number(equipo.stock) <= 0) return;

    const existente = carrito.get(Number(id));
    if (existente) {
        if (existente.cantidad + 1 > Number(equipo.stock)) {
            alert(`Stock máximo disponible: ${equipo.stock} unidades.`);
            return;
        }
        existente.cantidad += 1;
    } else {
        carrito.set(Number(id), { equipo, cantidad: 1 });
    }
    renderizarCarrito();
}

function actualizarCantidad(id, cantidadIngresada) {
    const item = carrito.get(Number(id));
    if (!item) return;

    let cantidad = parseInt(cantidadIngresada, 10);
    if (isNaN(cantidad) || cantidad < 1) cantidad = 1;
    if (cantidad > Number(item.equipo.stock)) {
        alert(`Solo hay ${item.equipo.stock} unidades en stock.`);
        cantidad = Number(item.equipo.stock);
    }
    item.cantidad = cantidad;
    renderizarCarrito();
}

function quitarDelCarrito(id) {
    carrito.delete(Number(id));
    renderizarCarrito();
}

function renderizarCarrito() {
    const cuerpo = document.getElementById('tablaCarrito');
    const totalEl = document.getElementById('totalCarrito');
    const btnFacturar = document.getElementById('btnFacturar');
    if (!cuerpo) return;

    if (carrito.size === 0) {
        cuerpo.innerHTML = '<tr><td colspan="6" class="text-center text-muted py-4">El carrito está vacío.</td></tr>';
        if (totalEl) totalEl.textContent = '$0.00';
        if (btnFacturar) btnFacturar.disabled = true;
        return;
    }

    if (btnFacturar) btnFacturar.disabled = false;

    let total = 0;
    let html = '';

    carrito.forEach((item, id) => {
        const precio = Number(item.equipo.precio_unitario);
        const subtotal = precio * item.cantidad;
        total += subtotal;

        html += `
            <tr>
                <td><span class="mono-code">${escaparHTML(item.equipo.sku)}</span></td>
                <td class="small fw-semibold">${escaparHTML(item.equipo.marca)} ${escaparHTML(item.equipo.modelo)}</td>
                <td class="small">$${precio.toFixed(2)}</td>
                <td>
                    <input type="number" class="form-control form-control-sm" min="1" max="${item.equipo.stock}"
                           value="${item.cantidad}" onchange="actualizarCantidad(${id}, this.value)">
                </td>
                <td class="fw-bold small">$${subtotal.toFixed(2)}</td>
                <td class="text-end">
                    <button class="btn btn-sm btn-outline-danger py-0 px-1" onclick="quitarDelCarrito(${id})">
                        <i class="bi bi-x"></i>
                    </button>
                </td>
            </tr>
        `;
    });

    cuerpo.innerHTML = html;
    if (totalEl) totalEl.textContent = `$${total.toFixed(2)}`;
}

function generarFactura() {
    if (carrito.size === 0) {
        alert('Agrega al menos un equipo al carrito.');
        return;
    }

    const inputCliente = document.getElementById('clienteCarrito');
    const cliente = (inputCliente && inputCliente.value.trim() !== '') ? inputCliente.value.trim() : 'Consumidor Final';

    let equipos = obtenerEquiposStorage();
    let detalles = [];
    let total = 0;

    carrito.forEach((item, id) => {
        const eqDB = equipos.find(e => Number(e.id) === Number(id));
        if (eqDB) {
            eqDB.stock = Math.max(0, Number(eqDB.stock) - item.cantidad);
            const subtotal = Number(eqDB.precio_unitario) * item.cantidad;
            total += subtotal;
            detalles.push({
                sku: eqDB.sku,
                equipo: `${eqDB.marca} ${eqDB.modelo}`,
                cantidad: item.cantidad,
                precio_unitario: Number(eqDB.precio_unitario),
                subtotal
            });
        }
    });

    guardarEquiposStorage(equipos);

    const cotizaciones = obtenerCotizacionesStorage();
    const nuevoId = cotizaciones.length > 0 ? Math.max(...cotizaciones.map(c => Number(c.id))) + 1 : 1;

    const nuevaVenta = {
        id: nuevoId,
        nombre_cliente: cliente,
        fecha: obtenerFechaActual(),
        total,
        detalles
    };

    cotizaciones.unshift(nuevaVenta);
    guardarCotizacionesStorage(cotizaciones);

    carrito.clear();
    if (inputCliente) inputCliente.value = '';
    cargarEquipos();
    renderizarCarrito();

    const mensaje = document.getElementById('mensajeCarrito');
    if (mensaje) {
        mensaje.innerHTML = `
            <div class="alert alert-success mb-0 rounded-3">
                <div class="fw-bold mb-2 small"><i class="bi bi-check-circle-fill me-1"></i>Compra registrada (#${nuevoId}).</div>
                <div class="d-flex gap-2 flex-wrap">
                    <button type="button" class="btn btn-sm btn-outline-danger" onclick="descargarFacturaPDF(${nuevoId})">
                        <i class="bi bi-file-earmark-pdf me-1"></i>Factura PDF
                    </button>
                    <button type="button" class="btn btn-sm btn-outline-success" onclick="descargarFacturaExcel(${nuevoId})">
                        <i class="bi bi-file-earmark-excel me-1"></i>Factura Excel
                    </button>
                </div>
            </div>
        `;
    }
}

// =========================================================================
// HISTORIAL Y EXPORTACIÓN DE REPORTES
// =========================================================================
function verHistorial() {
    const cotizaciones = obtenerCotizacionesStorage();
    const tbody = document.getElementById('tablaHistorial');
    if (tbody) {
        if (cotizaciones.length === 0) {
            tbody.innerHTML = '<tr><td colspan="5" class="text-center text-muted py-4">No hay cotizaciones registradas.</td></tr>';
        } else {
            tbody.innerHTML = cotizaciones.map(c => `
                <tr>
                    <td><span class="mono-code">#${c.id}</span></td>
                    <td class="fw-semibold">${escaparHTML(c.nombre_cliente)}</td>
                    <td class="small text-muted">${escaparHTML(c.fecha)}</td>
                    <td class="fw-bold text-success">$${Number(c.total).toFixed(2)}</td>
                    <td class="text-center">
                        <button type="button" class="btn btn-sm btn-outline-danger me-1" onclick="descargarFacturaPDF(${c.id})" title="Factura PDF">
                            <i class="bi bi-file-earmark-pdf"></i>
                        </button>
                        <button type="button" class="btn btn-sm btn-outline-success" onclick="descargarFacturaExcel(${c.id})" title="Factura Excel">
                            <i class="bi bi-file-earmark-excel"></i>
                        </button>
                    </td>
                </tr>
            `).join('');
        }
    }
    if (modalHistorialBS) modalHistorialBS.show();
}

function descargarFacturaPDF(id) {
    const venta = obtenerCotizacionesStorage().find(c => Number(c.id) === Number(id));
    if (!venta) return;

    const filas = venta.detalles.map(d => `
        <tr>
            <td>${escaparHTML(d.sku)}</td>
            <td>${escaparHTML(d.equipo)}</td>
            <td style="text-align:right">${d.cantidad}</td>
            <td style="text-align:right">$${Number(d.precio_unitario).toFixed(2)}</td>
            <td style="text-align:right">$${Number(d.subtotal).toFixed(2)}</td>
        </tr>
    `).join('');

    const ventana = window.open('', '_blank', 'width=850,height=650');
    ventana.document.write(`
        <!doctype html>
        <html lang="es"><head><meta charset="utf-8"><title>Factura #${venta.id}</title>
        <style>
            body{font-family:Arial,sans-serif;padding:30px;color:#24312a}
            h1{color:#005a2b;margin-bottom:4px}
            table{width:100%;border-collapse:collapse;margin-top:20px}
            th{background:#005a2b;color:#fff;padding:9px;text-align:left}
            td{padding:9px;border:1px solid #d8e0da}
            .total{text-align:right;font-size:18px;font-weight:bold;margin-top:20px}
        </style></head><body>
        <h1>CotizaTech</h1><div>Factura de compra</div>
        <p><strong>Cliente:</strong> ${escaparHTML(venta.nombre_cliente)}<br>
        <strong>Fecha:</strong> ${escaparHTML(venta.fecha)}<br>
        <strong>Factura N.º:</strong> ${venta.id}</p>
        <table><thead><tr><th>SKU</th><th>Equipo</th><th style="text-align:right">Cantidad</th><th style="text-align:right">Precio unitario</th><th style="text-align:right">Subtotal</th></tr></thead>
        <tbody>${filas}</tbody></table>
        <div class="total">Total: $${Number(venta.total).toFixed(2)}</div>
        <script>window.onload = () => window.print();<\/script>
        </body></html>
    `);
    ventana.document.close();
}

function descargarFacturaExcel(id) {
    const venta = obtenerCotizacionesStorage().find(c => Number(c.id) === Number(id));
    if (!venta) return;

    let csv = '\uFEFFCotizaTech - Factura de compra\n';
    csv += `Factura N.,${venta.id}\nCliente,"${venta.nombre_cliente}"\nFecha,${venta.fecha}\n\n`;
    csv += 'SKU,Equipo,Cantidad,Precio unitario,Subtotal\n';
    venta.detalles.forEach(d => {
        csv += `"${d.sku}","${d.equipo}",${d.cantidad},${Number(d.precio_unitario).toFixed(2)},${Number(d.subtotal).toFixed(2)}\n`;
    });
    csv += `,,,TOTAL,${Number(venta.total).toFixed(2)}\n`;

    descargarCSV(csv, `factura_${venta.id}.csv`);
}

function exportarExcel() {
    const ventas = obtenerCotizacionesStorage();
    let csv = '\uFEFFN.,Cliente,Fecha,Total\n';
    ventas.forEach(v => {
        csv += `${v.id},"${v.nombre_cliente}",${v.fecha},${Number(v.total).toFixed(2)}\n`;
    });
    descargarCSV(csv, `cotizatech_ventas_${Date.now()}.csv`);
}

function exportarPDF() {
    const ventas = obtenerCotizacionesStorage();
    const totalGeneral = ventas.reduce((acc, v) => acc + Number(v.total), 0);
    const filas = ventas.map(v => `
        <tr>
            <td>${v.id}</td>
            <td>${escaparHTML(v.nombre_cliente)}</td>
            <td>${escaparHTML(v.fecha)}</td>
            <td style="text-align:right">$${Number(v.total).toFixed(2)}</td>
        </tr>
    `).join('');

    const ventana = window.open('', '_blank', 'width=850,height=650');
    ventana.document.write(`
        <!doctype html>
        <html lang="es"><head><meta charset="utf-8"><title>Reporte de Ventas</title>
        <style>
            body{font-family:Arial,sans-serif;padding:30px;color:#24312a}
            h1{color:#005a2b}
            table{width:100%;border-collapse:collapse;margin-top:20px}
            th{background:#005a2b;color:#fff;padding:9px;text-align:left}
            td{padding:9px;border:1px solid #d8e0da}
            .resumen{text-align:right;font-weight:bold;margin-top:18px}
        </style></head><body>
        <h1>CotizaTech - Reporte de ventas</h1>
        <table><thead><tr><th>N.º</th><th>Cliente</th><th>Fecha</th><th style="text-align:right">Total</th></tr></thead>
        <tbody>${filas}</tbody></table>
        <div class="resumen">Ventas registradas: ${ventas.length} | Total: $${totalGeneral.toFixed(2)}</div>
        <script>window.onload = () => window.print();<\/script>
        </body></html>
    `);
    ventana.document.close();
}

function descargarCSV(contenido, nombreArchivo) {
    const blob = new Blob([contenido], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const enlace = document.createElement('a');
    enlace.href = url;
    enlace.download = nombreArchivo;
    enlace.click();
    URL.revokeObjectURL(url);
}
