// =========================================================================
// COTIZATECH - CONEXIÓN EN TIEMPO REAL CON SUPABASE PARA VERCEL
// =========================================================================
const SUPABASE_URL = 'PEGA_AQUI_TU_PROJECT_URL';
const SUPABASE_KEY = 'PEGA_AQUI_TU_ANON_PUBLIC_KEY';

const HEADERS_DB = {
    'apikey': SUPABASE_KEY,
    'Authorization': `Bearer ${SUPABASE_KEY}`,
    'Content-Type': 'application/json',
    'Prefer': 'return=representation'
};

let inventarioGlobal = [];
let carrito = new Map();
let modalEquipoBS = null;
let modalHistorialBS = null;

function escaparHTML(texto) {
    return String(texto ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#039;');
}

document.addEventListener('DOMContentLoaded', () => {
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
    localStorage.removeItem('cotizatech_auth_v1');
    window.location.href = 'index.html';
}

// =========================================================================
// CRUD DE INVENTARIO EN LA NUBE (SUPABASE)
// =========================================================================
async function cargarEquipos() {
    try {
        const res = await fetch(`${SUPABASE_URL}/rest/v1/equipos?select=*&order=id.desc`, {
            headers: HEADERS_DB
        });
        if (!res.ok) throw new Error('Error al leer equipos');
        inventarioGlobal = await res.json();
        renderizarTabla(inventarioGlobal);
    } catch (err) {
        console.error(err);
        document.getElementById('tablaEquipos').innerHTML =
            '<tr><td colspan="5" class="text-center text-danger">Error conectando con la base de datos en la nube.</td></tr>';
    }
}

function renderizarTabla(arrayEquipos) {
    const tbody = document.getElementById('tablaEquipos');
    if (!tbody) return;

    if (arrayEquipos.length === 0) {
        tbody.innerHTML = '<tr><td colspan="5" class="text-center text-muted">No se encontraron equipos.</td></tr>';
        return;
    }

    tbody.innerHTML = arrayEquipos.map(eq => {
        const sinStock = Number(eq.stock) <= 0;
        return `
            <tr>
                <td class="fw-bold">${escaparHTML(eq.sku)}</td>
                <td>
                    <span class="badge bg-secondary me-2">${escaparHTML(eq.categoria)}</span>
                    ${escaparHTML(eq.marca)} ${escaparHTML(eq.modelo)}
                </td>
                <td class="text-success fw-bold">$${Number(eq.precio_unitario).toFixed(2)}</td>
                <td>${Number(eq.stock)} unid.</td>
                <td class="text-center">
                    <button class="btn btn-sm btn-success me-1" title="Agregar al carrito" ${sinStock ? 'disabled' : ''} onclick="agregarAlCarrito(${eq.id})">
                        <i class="bi bi-cart-plus"></i>
                    </button>
                    <button class="btn btn-sm btn-outline-secondary me-1" title="Editar" onclick="editarEquipo(${eq.id})">
                        <i class="bi bi-pencil-square"></i>
                    </button>
                    <button class="btn btn-sm btn-outline-danger" title="Eliminar" onclick="eliminarEquipo(${eq.id})">
                        <i class="bi bi-trash"></i>
                    </button>
                </td>
            </tr>
        `;
    }).join('');
}

function filtrarTabla() {
    const textoBuscado = (document.getElementById('buscador')?.value || '').trim().toLocaleLowerCase();
    const filtrados = inventarioGlobal.filter(eq =>
        `${eq.sku} ${eq.categoria} ${eq.marca} ${eq.modelo}`.toLocaleLowerCase().includes(textoBuscado)
    );
    renderizarTabla(filtrados);
}

function abrirModal() {
    document.getElementById('formEquipo')?.reset();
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

async function guardarEquipo(e) {
    if (e) e.preventDefault();

    const id = document.getElementById('eq_id').value;
    const payload = {
        sku: document.getElementById('eq_sku').value.trim(),
        categoria: document.getElementById('eq_categoria').value,
        marca: document.getElementById('eq_marca').value.trim(),
        modelo: document.getElementById('eq_modelo').value.trim(),
        precio_unitario: parseFloat(document.getElementById('eq_precio').value),
        stock: parseInt(document.getElementById('eq_stock').value, 10)
    };

    if (!payload.sku || !payload.categoria || !payload.marca || !payload.modelo || isNaN(payload.precio_unitario) || isNaN(payload.stock)) {
        alert('Complete todos los campos correctamente.');
        return;
    }

    const url = id
        ? `${SUPABASE_URL}/rest/v1/equipos?id=eq.${id}`
        : `${SUPABASE_URL}/rest/v1/equipos`;

    const res = await fetch(url, {
        method: id ? 'PATCH' : 'POST',
        headers: HEADERS_DB,
        body: JSON.stringify(payload)
    });

    if (!res.ok) {
        alert('Error al guardar el equipo (verifique que el SKU no esté repetido).');
        return;
    }

    await cargarEquipos();
    if (modalEquipoBS) modalEquipoBS.hide();
}

async function eliminarEquipo(id) {
    if (!confirm('¿Seguro que deseas eliminar este equipo de la base de datos?')) return;

    const res = await fetch(`${SUPABASE_URL}/rest/v1/equipos?id=eq.${id}`, {
        method: 'DELETE',
        headers: HEADERS_DB
    });

    if (!res.ok) {
        alert('No se puede eliminar este equipo porque ya tiene facturas asociadas.');
        return;
    }

    carrito.delete(Number(id));
    await cargarEquipos();
    renderizarCarrito();
}

// =========================================================================
// CARRITO DE COMPRAS Y FACTURACIÓN EN SUPABASE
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
        cuerpo.innerHTML = '<tr><td colspan="6" class="text-center text-muted">El carrito está vacío.</td></tr>';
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
                <td class="fw-bold">${escaparHTML(item.equipo.sku)}</td>
                <td>${escaparHTML(item.equipo.marca)} ${escaparHTML(item.equipo.modelo)}</td>
                <td>$${precio.toFixed(2)}</td>
                <td>
                    <input type="number" class="form-control form-control-sm" min="1" max="${item.equipo.stock}"
                           value="${item.cantidad}" onchange="actualizarCantidad(${id}, this.value)">
                </td>
                <td class="fw-bold">$${subtotal.toFixed(2)}</td>
                <td class="text-end">
                    <button class="btn btn-sm btn-outline-danger" onclick="quitarDelCarrito(${id})">
                        <i class="bi bi-x-lg"></i>
                    </button>
                </td>
            </tr>
        `;
    });

    cuerpo.innerHTML = html;
    if (totalEl) totalEl.textContent = `$${total.toFixed(2)}`;
}

async function generarFactura() {
    if (carrito.size === 0) return;

    const btnFacturar = document.getElementById('btnFacturar');
    btnFacturar.disabled = true;

    const inputCliente = document.getElementById('clienteCarrito');
    const cliente = (inputCliente && inputCliente.value.trim() !== '') ? inputCliente.value.trim() : 'Consumidor Final';

    let total = 0;
    carrito.forEach(item => {
        total += Number(item.equipo.precio_unitario) * item.cantidad;
    });

    // 1. Insertar cabecera de cotización en Supabase
    const resCot = await fetch(`${SUPABASE_URL}/rest/v1/cotizaciones`, {
        method: 'POST',
        headers: HEADERS_DB,
        body: JSON.stringify({ nombre_cliente: cliente, total })
    });

    if (!resCot.ok) {
        alert('Error al registrar la cotización.');
        btnFacturar.disabled = false;
        return;
    }

    const [ventaCreada] = await resCot.json();
    const nuevaId = ventaCreada.id;

    // 2. Insertar detalles y descontar stock en Supabase
    const filasDetalle = [];
    for (const [id, item] of carrito.entries()) {
        const precio = Number(item.equipo.precio_unitario);
        filasDetalle.push({
            cotizacion_id: nuevaId,
            equipo_id: id,
            cantidad: item.cantidad,
            precio_linea: precio * item.cantidad
        });

        const nuevoStock = Math.max(0, Number(item.equipo.stock) - item.cantidad);
        await fetch(`${SUPABASE_URL}/rest/v1/equipos?id=eq.${id}`, {
            method: 'PATCH',
            headers: HEADERS_DB,
            body: JSON.stringify({ stock: nuevoStock })
        });
    }

    await fetch(`${SUPABASE_URL}/rest/v1/detalles_cotizacion`, {
        method: 'POST',
        headers: HEADERS_DB,
        body: JSON.stringify(filasDetalle)
    });

    carrito.clear();
    if (inputCliente) inputCliente.value = '';
    await cargarEquipos();
    renderizarCarrito();

    const mensaje = document.getElementById('mensajeCarrito');
    if (mensaje) {
        mensaje.innerHTML = `
            <div class="alert alert-success mb-0">
                <div class="fw-bold mb-2">Compra registrada en base de datos.</div>
                <button type="button" class="btn btn-sm btn-outline-danger me-2" onclick="descargarFacturaPDF(${nuevaId})">
                    <i class="bi bi-file-earmark-pdf me-1"></i>Descargar factura PDF #${nuevaId}
                </button>
                <button type="button" class="btn btn-sm btn-outline-success" onclick="descargarFacturaExcel(${nuevaId})">
                    <i class="bi bi-file-earmark-excel me-1"></i>Descargar factura Excel #${nuevaId}
                </button>
            </div>
        `;
    }
}

// =========================================================================
// HISTORIAL Y EXPORTACIÓN DESDE SUPABASE
// =========================================================================
async function verHistorial() {
    const tbody = document.getElementById('tablaHistorial');
    tbody.innerHTML = '<tr><td colspan="5" class="text-center text-muted">Cargando historial...</td></tr>';
    if (modalHistorialBS) modalHistorialBS.show();

    const res = await fetch(`${SUPABASE_URL}/rest/v1/cotizaciones?select=*&order=id.desc`, {
        headers: HEADERS_DB
    });
    const cotizaciones = res.ok ? await res.json() : [];

    if (cotizaciones.length === 0) {
        tbody.innerHTML = '<tr><td colspan="5" class="text-center text-muted">No hay cotizaciones registradas.</td></tr>';
        return;
    }

    tbody.innerHTML = cotizaciones.map(c => `
        <tr>
            <td>${c.id}</td>
            <td>${escaparHTML(c.nombre_cliente)}</td>
            <td>${escaparHTML(c.fecha.replace('T', ' ').substring(0, 19))}</td>
            <td class="fw-bold">$${Number(c.total).toFixed(2)}</td>
            <td class="text-center">
                <button type="button" class="btn btn-sm btn-outline-danger me-1" onclick="descargarFacturaPDF(${c.id})">
                    <i class="bi bi-file-earmark-pdf"></i>
                </button>
                <button type="button" class="btn btn-sm btn-outline-success" onclick="descargarFacturaExcel(${c.id})">
                    <i class="bi bi-file-earmark-excel"></i>
                </button>
            </td>
        </tr>
    `).join('');
}

async function obtenerDetalleVenta(id) {
    const res = await fetch(
        `${SUPABASE_URL}/rest/v1/cotizaciones?id=eq.${id}&select=*,detalles_cotizacion(cantidad,precio_linea,equipos(sku,marca,modelo,precio_unitario))`,
        { headers: HEADERS_DB }
    );
    const data = await res.json();
    return data[0] || null;
}

async function descargarFacturaPDF(id) {
    const venta = await obtenerDetalleVenta(id);
    if (!venta) return;

    const filas = venta.detalles_cotizacion.map(d => `
        <tr>
            <td>${escaparHTML(d.equipos.sku)}</td>
            <td>${escaparHTML(d.equipos.marca)} ${escaparHTML(d.equipos.modelo)}</td>
            <td style="text-align:right">${d.cantidad}</td>
            <td style="text-align:right">$${Number(d.equipos.precio_unitario).toFixed(2)}</td>
            <td style="text-align:right">$${Number(d.precio_linea).toFixed(2)}</td>
        </tr>
    `).join('');

    const ventana = window.open('', '_blank', 'width=850,height=650');
    ventana.document.write(`
        <!doctype html><html lang="es"><head><meta charset="utf-8"><title>Factura #${venta.id}</title>
        <style>body{font-family:Arial,sans-serif;padding:30px;color:#24312a}h1{color:#005a2b}table{width:100%;border-collapse:collapse;margin-top:20px}th{background:#005a2b;color:#fff;padding:9px;text-align:left}td{padding:9px;border:1px solid #d8e0da}.total{text-align:right;font-size:18px;font-weight:bold;margin-top:20px}</style>
        </head><body><h1>CotizaTech</h1><div>Factura de compra</div>
        <p><strong>Cliente:</strong> ${escaparHTML(venta.nombre_cliente)}<br><strong>Fecha:</strong> ${escaparHTML(venta.fecha.replace('T', ' ').substring(0, 19))}<br><strong>Factura N.º:</strong> ${venta.id}</p>
        <table><thead><tr><th>SKU</th><th>Equipo</th><th style="text-align:right">Cantidad</th><th style="text-align:right">Precio unitario</th><th style="text-align:right">Subtotal</th></tr></thead><tbody>${filas}</tbody></table>
        <div class="total">Total: $${Number(venta.total).toFixed(2)}</div>
        <script>window.onload = () => window.print();<\/script></body></html>
    `);
    ventana.document.close();
}

async function descargarFacturaExcel(id) {
    const venta = await obtenerDetalleVenta(id);
    if (!venta) return;

    let csv = '\uFEFFCotizaTech - Factura de compra\n';
    csv += `Factura N.,${venta.id}\nCliente,"${venta.nombre_cliente}"\nFecha,${venta.fecha.replace('T', ' ').substring(0, 19)}\n\n`;
    csv += 'SKU,Equipo,Cantidad,Precio unitario,Subtotal\n';
    venta.detalles_cotizacion.forEach(d => {
        csv += `"${d.equipos.sku}","${d.equipos.marca} ${d.equipos.modelo}",${d.cantidad},${Number(d.equipos.precio_unitario).toFixed(2)},${Number(d.precio_linea).toFixed(2)}\n`;
    });
    csv += `,,,TOTAL,${Number(venta.total).toFixed(2)}\n`;
    descargarCSV(csv, `factura_${venta.id}.csv`);
}

async function exportarExcel() {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/cotizaciones?select=*&order=id.desc`, { headers: HEADERS_DB });
    const ventas = res.ok ? await res.json() : [];
    let csv = '\uFEFFN.,Cliente,Fecha,Total\n';
    ventas.forEach(v => {
        csv += `${v.id},"${v.nombre_cliente}",${v.fecha.replace('T', ' ').substring(0, 19)},${Number(v.total).toFixed(2)}\n`;
    });
    descargarCSV(csv, `cotizatech_ventas_${Date.now()}.csv`);
}

async function exportarPDF() {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/cotizaciones?select=*&order=id.desc`, { headers: HEADERS_DB });
    const ventas = res.ok ? await res.json() : [];
    const totalGeneral = ventas.reduce((acc, v) => acc + Number(v.total), 0);
    const filas = ventas.map(v => `
        <tr><td>${v.id}</td><td>${escaparHTML(v.nombre_cliente)}</td><td>${escaparHTML(v.fecha.replace('T', ' ').substring(0, 19))}</td><td style="text-align:right">$${Number(v.total).toFixed(2)}</td></tr>
    `).join('');

    const ventana = window.open('', '_blank', 'width=850,height=650');
    ventana.document.write(`
        <!doctype html><html lang="es"><head><meta charset="utf-8"><title>Reporte de Ventas</title>
        <style>body{font-family:Arial,sans-serif;padding:30px;color:#24312a}h1{color:#005a2b}table{width:100%;border-collapse:collapse;margin-top:20px}th{background:#005a2b;color:#fff;padding:9px;text-align:left}td{padding:9px;border:1px solid #d8e0da}.resumen{text-align:right;font-weight:bold;margin-top:18px}</style>
        </head><body><h1>CotizaTech - Reporte de ventas</h1>
        <table><thead><tr><th>N.º</th><th>Cliente</th><th>Fecha</th><th style="text-align:right">Total</th></tr></thead><tbody>${filas}</tbody></table>
        <div class="resumen">Ventas registradas: ${ventas.length} | Total: $${totalGeneral.toFixed(2)}</div>
        <script>window.onload = () => window.print();<\/script></body></html>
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
