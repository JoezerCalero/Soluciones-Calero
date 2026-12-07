document.getElementById('calc-form').addEventListener('submit', function(e) {
    e.preventDefault();
    calcularPresupuesto();
});

let ultimoResultado = null;

function formatearNumero(num) {
    return num < 10 ? '0' + num : '' + num;
}

function formatearMoneda(valor) {
    return 'C$ ' + valor.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function calcularPresupuesto() {
    const clienteInput = document.getElementById('cliente').value.trim();
    const cliente = clienteInput !== '' ? clienteInput : 'Cliente General';

    const costoM2 = parseFloat(document.getElementById('costo-m2').value) || 0;
    const manoObraFija = parseFloat(document.getElementById('mano-obra').value) || 0;

    const largo = parseFloat(document.getElementById('largo').value);
    const ancho = parseFloat(document.getElementById('ancho').value);
    const altura = parseFloat(document.getElementById('altura').value);
    // El select #orientacion está comentado en index.html: se usa 'auto' por defecto
    const orientacion = document.getElementById('orientacion')?.value || 'auto';
    const notasUsuario = document.getElementById('notas').value.trim();

    if (isNaN(largo) || isNaN(ancho) || isNaN(altura) || largo <= 0 || ancho <= 0 || altura <= 0) {
        alert('Por favor ingrese medidas válidas mayores a 0.');
        return;
    }

    const area = largo * ancho;
    const perimetro = 2 * (largo + ancho);

    // Cálculo flexible de Mano de Obra (por m², fija, combinada o sin costo definido)
    let totalManoObra = 0;
    let conceptoManoObra = 'Mano de obra por instalación completa de cielo raso PVC según listado de materiales';

    if (costoM2 > 0 && manoObraFija > 0) {
        totalManoObra = (area * costoM2) + manoObraFija;
        conceptoManoObra = `Mano de obra (${area.toFixed(2)} m² × C$ ${costoM2.toFixed(2)}/m² + C$ ${manoObraFija.toFixed(2)} monto fijo adicional)`;
    } else if (costoM2 > 0) {
        totalManoObra = area * costoM2;
        conceptoManoObra = `Mano de obra por instalación de ${area.toFixed(2)} m² de cielo raso PVC (a C$ ${costoM2.toFixed(2)} / m²)`;
    } else if (manoObraFija > 0) {
        totalManoObra = manoObraFija;
    }

    // Dimensiones estándar de la lámina PVC (5.90 m x 0.20 m)
    const largoLamina = 5.90;
    const anchoLamina = 0.25;

    let tramoLongitud = largo;
    let anchoTotal = ancho;

    if (orientacion === 'ancho') {
        tramoLongitud = ancho;
        anchoTotal = largo;
    } else if (orientacion === 'auto') {
        const cortesPorLaminaLargo = Math.floor(largoLamina / largo);
        const cortesPorLaminaAncho = Math.floor(largoLamina / ancho);

        if (cortesPorLaminaAncho > cortesPorLaminaLargo) {
            tramoLongitud = ancho;
            anchoTotal = largo;
        } else {
            tramoLongitud = largo;
            anchoTotal = ancho;
        }
    }

    // 1. LÁMINAS PVC
    const cortesPorLamina = Math.floor(largoLamina / tramoLongitud);
    let cantidadLaminas = 0;
    const numeroTirasNecesarias = Math.ceil(anchoTotal / anchoLamina);

    if (cortesPorLamina >= 1) {
        cantidadLaminas = Math.ceil(numeroTirasNecesarias / cortesPorLamina);
    } else {
        const laminasPorLinea = Math.ceil(tramoLongitud / largoLamina);
        cantidadLaminas = numeroTirasNecesarias * laminasPorLinea;
    }

    // 2. PERFILERÍA METÁLICA (Piezas de 3.00m)
    const cantidadAngular = Math.ceil(perimetro / 3.00);

    const separacionCanal = 0.90;
    const lineasCanal = Math.ceil(tramoLongitud / separacionCanal) + 1;
    const metrosCanalTotales = lineasCanal * anchoTotal;
    const cantidadCanalSombrero = Math.ceil(metrosCanalTotales / 3.00);

    const puntosCuelgue = lineasCanal * (Math.ceil(anchoTotal / 1.00) + 1);
    const metrosParalTotales = puntosCuelgue * altura;
    const cantidadParal = Math.max(1, Math.ceil(metrosParalTotales / 3.00));

    // 3. FIJACIONES Y TORNILLERÍA
    const factorTornillos = Math.max(1, Math.ceil(area / 2));
    const cantTornillosFina = factorTornillos * 35;
    const cantTornillosBroca = factorTornillos * 35;
    const cantClavosImpacto = Math.ceil(perimetro / 0.50);

    // Estructura agrupada por categorías (estilo plantilla MHC)
    const categorias = [
        {
            titulo: 'A. REVESTIMIENTO PVC',
            items: [
                { cant: cantidadLaminas, unidad: cantidadLaminas === 1 ? 'Unidad' : 'Unidades', desc: 'Lámina de Cielo Raso PVC de 5.90m x 0.20m' }
            ]
        },
        {
            titulo: 'B. ESTRUCTURA Y PERFILERÍA METÁLICA',
            items: [
                { cant: cantidadAngular, unidad: cantidadAngular === 1 ? 'Unidad' : 'Unidades', desc: 'Angular perimetral galvanizado (3.00m)' },
                { cant: cantidadCanalSombrero, unidad: cantidadCanalSombrero === 1 ? 'Unidad' : 'Unidades', desc: 'Canal sombrero galvanizado (3.00m)' },
                { cant: cantidadParal, unidad: cantidadParal === 1 ? 'Unidad' : 'Unidades', desc: `Paral galvanizado para refuerzo suspendido (3.00m) - Altura ${altura.toFixed(2)}m` }
            ]
        },
        {
            titulo: 'C. FIJACIÓN Y CONSUMIBLES',
            items: [
                { cant: cantTornillosFina, unidad: 'Unidades', desc: 'Tornillo arandelado de 1/2", punta fina' },
                { cant: cantTornillosBroca, unidad: 'Unidades', desc: 'Tornillo arandelado de 1/2", punta broca' },
                { cant: cantClavosImpacto, unidad: 'Unidades', desc: 'Clavo de impacto de 1"' }
            ]
        }
    ];

    // Actualizar vista previa en pantalla
    document.getElementById('res-area').innerText = area.toFixed(2) + ' m²';
    document.getElementById('res-perimetro').innerText = perimetro.toFixed(2) + ' m';
    document.getElementById('res-mo').innerText = totalManoObra > 0 ? formatearMoneda(totalManoObra) : 'A convenir';

    const tbody = document.getElementById('materials-tbody');
    tbody.innerHTML = '';

    categorias.forEach(cat => {
        cat.items.forEach(item => {
            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td class="qty">${formatearNumero(item.cant)}</td>
                <td class="unit">${item.unidad}</td>
                <td>${item.desc}</td>
            `;
            tbody.appendChild(tr);
        });
    });

    document.getElementById('btn-pdf').style.display = 'inline-flex';

    ultimoResultado = {
        cliente: cliente,
        manoObra: totalManoObra,
        conceptoManoObra: conceptoManoObra,
        largo: largo.toFixed(2),
        ancho: ancho.toFixed(2),
        altura: altura.toFixed(2),
        area: area.toFixed(2),
        notasUsuario: notasUsuario,
        categorias: categorias
    };
}

// Carga la plantilla del PDF (plantilla.html) dentro de #pdf-container mediante fetch().
// Se pide una sola vez: si #pdf-content ya existe, no vuelve a cargarla.
async function cargarPlantillaPDF() {
    if (document.getElementById('pdf-content')) {
        return; // Ya cargada en una descarga anterior
    }

    const respuesta = await fetch('plantilla.html');
    if (!respuesta.ok) {
        throw new Error(`No se pudo cargar plantilla.html (HTTP ${respuesta.status})`);
    }

    const html = await respuesta.text();
    document.getElementById('pdf-container').innerHTML = html;
}

async function descargarPDF() {
    if (!ultimoResultado) {
        alert('Primero debes realizar el cálculo.');
        return;
    }

    // 1. Cargar la plantilla ANTES de llenar los campos y generar el PDF
    try {
        await cargarPlantillaPDF();
    } catch (err) {
        console.error(err);
        alert('No se pudo cargar plantilla.html.\nSi abriste el archivo con doble clic (file://), usa Live Server para servir la página.');
        return;
    }

    // 2. Fecha en español formato "6 de diciembre de 2026"
    const hoy = new Date();
    const opcionesFecha = { day: 'numeric', month: 'long', year: 'numeric' };
    const fechaFormateada = hoy.toLocaleDateString('es-ES', opcionesFecha);

    // Llenar metadatos y resumen de mano de obra
    document.getElementById('pdf-cliente').innerText = ultimoResultado.cliente;
    document.getElementById('pdf-fecha').innerText = fechaFormateada;
    document.getElementById('pdf-proyecto').innerText = `Cielo Raso PVC (${ultimoResultado.largo}m x ${ultimoResultado.ancho}m — ${ultimoResultado.area} m²)`;
    
    const moTexto = ultimoResultado.manoObra > 0 ? formatearMoneda(ultimoResultado.manoObra) : 'A convenir';
    document.getElementById('pdf-concepto-mo').innerText = ultimoResultado.conceptoManoObra;
    document.getElementById('pdf-monto-mo').innerText = moTexto;
    document.getElementById('pdf-total-mo').innerText = moTexto;

    // Llenar tabla de materiales agrupada por categorías
    const pdfBody = document.getElementById('pdf-materials-body');
    pdfBody.innerHTML = '';

    ultimoResultado.categorias.forEach(cat => {
        const trCat = document.createElement('tr');
        trCat.className = 'mhc-cat-row';
        trCat.innerHTML = `
            <td colspan="4">${cat.titulo}</td>
        `;
        pdfBody.appendChild(trCat);

        cat.items.forEach(item => {
            const trItem = document.createElement('tr');
            trItem.innerHTML = `
                <td class="mhc-qty-cell">${formatearNumero(item.cant)}</td>
                <td class="mhc-unit-cell">${item.unidad}</td>
                <td>${item.desc}</td>
                <td></td>
            `;
            pdfBody.appendChild(trItem);
        });
    });

    // Llenar notas técnicas adaptadas según si hay monto o no
    const notasList = document.getElementById('pdf-notas-list');
    const notaManoObra = ultimoResultado.manoObra > 0
        ? `El monto de <strong>${moTexto}</strong> corresponde exclusivamente a la mano de obra; los materiales serán suministrados por el cliente o cotizados en ferretería (columna derecha disponible para anotar precios).`
        : `Los materiales detallados serán suministrados por el cliente o cotizados en ferretería (columna derecha disponible para anotar precios); el costo de mano de obra queda sujeto a convenio.`;

    notasList.innerHTML = `
        <li>${notaManoObra}</li>
        <li>Cálculo realizado para un área total de <strong>${ultimoResultado.area} m²</strong> (${ultimoResultado.largo}m x ${ultimoResultado.ancho}m) con altura de refuerzo suspendido de <strong>${ultimoResultado.altura}m</strong>.</li>
    `;

    if (ultimoResultado.notasUsuario) {
        const liExtra = document.createElement('li');
        liExtra.textContent = ultimoResultado.notasUsuario;
        notasList.appendChild(liExtra);
    }

    // Pie de firmas y footer
    document.getElementById('pdf-firma-cliente').innerText = ultimoResultado.cliente;
    document.getElementById('pdf-footer-cliente').innerText = `Cliente: ${ultimoResultado.cliente}`;

    // Exportar con html2pdf
    const elemento = document.getElementById('pdf-content');
    const nombreClienteLimpio = ultimoResultado.cliente.replace(/[^a-zA-Z0-9áéíóúÁÉÍÓÚñÑ]/g, '_');

    const opciones = {
        margin:       [8, 8, 8, 8],
        filename:     `Cotizacion_CieloRaso_PVC_${nombreClienteLimpio}.pdf`,
        image:        { type: 'jpeg', quality: 0.98 },
        html2canvas:  { scale: 2, logging: false },
        jsPDF:        { unit: 'mm', format: 'a4', orientation: 'portrait' }
    };

    const btn = document.getElementById('btn-pdf');
    const textoOriginal = btn.innerHTML;
    btn.innerHTML = '⏳ Generando PDF...';
    btn.disabled = true;

    html2pdf().set(opciones).from(elemento).save().then(() => {
        btn.innerHTML = textoOriginal;
        btn.disabled = false;
    }).catch(err => {
        console.error(err);
        alert('Ocurrió un error al generar el PDF.');
        btn.innerHTML = textoOriginal;
        btn.disabled = false;
    });
}