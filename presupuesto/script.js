document.getElementById('calc-form').addEventListener('submit', function(e) {
    e.preventDefault();
    calcularPresupuesto();
});

let ultimoResultado = null;

function calcularPresupuesto() {
    const largo = parseFloat(document.getElementById('largo').value);
    const ancho = parseFloat(document.getElementById('ancho').value);
    const altura = parseFloat(document.getElementById('altura').value);
    const orientacion = document.getElementById('orientacion').value;

    if (isNaN(largo) || isNaN(ancho) || isNaN(altura) || largo <= 0 || ancho <= 0 || altura <= 0) {
        alert('Por favor ingrese valores válidos mayores a 0.');
        return;
    }

    const area = largo * ancho;
    const perimetro = 2 * (largo + ancho);

    // Dimensiones estándar de la lámina PVC (5.90 m x 0.20 m)
    const largoLamina = 5.90;
    const anchoLamina = 0.20;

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

    // 1. CÁLCULO DE LÁMINAS PVC
    const cortesPorLamina = Math.floor(largoLamina / tramoLongitud);
    let cantidadLaminas = 0;
    const numeroTirasNecesarias = Math.ceil(anchoTotal / anchoLamina);

    if (cortesPorLamina >= 1) {
        cantidadLaminas = Math.ceil(numeroTirasNecesarias / cortesPorLamina);
    } else {
        const laminasPorLinea = Math.ceil(tramoLongitud / largoLamina);
        cantidadLaminas = numeroTirasNecesarias * laminasPorLinea;
    }

    // 2. CÁLCULO DE ANGULAR PERIMETRAL (Piezas de 3.00m)
    const cantidadAngular = Math.ceil(perimetro / 3.00);

    // 3. CÁLCULO DE CANAL SOMBRERO (Estructura cada 0.90m)
    const separacionCanal = 0.90;
    const lineasCanal = Math.ceil(tramoLongitud / separacionCanal) + 1;
    const metrosCanalTotales = lineasCanal * anchoTotal;
    const cantidadCanalSombrero = Math.ceil(metrosCanalTotales / 3.00);

    // 4. CÁLCULO DE PARAL (Refuerzos suspendidos)
    const puntosCuelgue = lineasCanal * (Math.ceil(anchoTotal / 1.00) + 1);
    const metrosParalTotales = puntosCuelgue * altura;
    const cantidadParal = Math.max(1, Math.ceil(metrosParalTotales / 3.00));

    // 5. FIJACIONES Y TORNILLERÍA
    const factorTornillos = Math.max(1, Math.ceil(area / 2));
    const cantTornillosFina = factorTornillos * 35;
    const cantTornillosBroca = factorTornillos * 35;
    const cantClavosImpacto = Math.ceil(perimetro / 0.50);

    const materiales = [
        { cant: cantidadLaminas, desc: 'Lámina PVC 5.90m x 0.20m' },
        { cant: cantidadAngular, desc: 'Angular Perimetral (3.00m)' },
        { cant: cantidadCanalSombrero, desc: 'Canal Sombrero (3.00m)' },
        { cant: cantidadParal, desc: 'Paral / Refuerzo Suspendido (3.00m)' },
        { cant: cantTornillosFina, desc: 'Tornillos Arandelado Punta Fina 1/2"' },
        { cant: cantTornillosBroca, desc: 'Tornillos Arandelado Punta Broca 1/2"' },
        { cant: cantClavosImpacto, desc: 'Clavo de Impacto 1"' }
    ];

    // Actualizar interfaz web
    document.getElementById('res-area').innerText = area.toFixed(2) + ' m²';
    document.getElementById('res-perimetro').innerText = perimetro.toFixed(2) + ' m';

    const tbody = document.getElementById('materials-tbody');
    tbody.innerHTML = '';

    materiales.forEach(item => {
        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td class="qty">${item.cant}</td>
            <td>${item.desc}</td>
        `;
        tbody.appendChild(tr);
    });

    document.getElementById('btn-pdf').style.display = 'inline-flex';

    ultimoResultado = {
        largo: largo.toFixed(2),
        ancho: ancho.toFixed(2),
        altura: altura.toFixed(2),
        area: area.toFixed(2),
        materiales: materiales
    };
}

function descargarPDF() {
    if (!ultimoResultado) {
        alert('Primero debes realizar el cálculo de materiales.');
        return;
    }

    document.getElementById('pdf-largo').innerText = ultimoResultado.largo;
    document.getElementById('pdf-ancho').innerText = ultimoResultado.ancho;
    document.getElementById('pdf-altura').innerText = ultimoResultado.altura;
    document.getElementById('pdf-area-val').innerText = ultimoResultado.area;

    const hoy = new Date();
    document.getElementById('pdf-fecha').innerText = 'Fecha: ' + hoy.toLocaleDateString('es-ES');

    const pdfBody = document.getElementById('pdf-materials-body');
    pdfBody.innerHTML = '';

    ultimoResultado.materiales.forEach(item => {
        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td class="pdf-qty">${item.cant}</td>
            <td>${item.desc}</td>
        `;
        pdfBody.appendChild(tr);
    });

    // Rellenar filas vacías para mantener formato de hoja impresa
    const lineasTotales = 15;
    const vacias = lineasTotales - ultimoResultado.materiales.length;
    for (let i = 0; i < vacias; i++) {
        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td style="padding: 10px;"></td>
            <td style="padding: 10px;"></td>
        `;
        pdfBody.appendChild(tr);
    }

    const elemento = document.getElementById('pdf-content');
    
    const opciones = {
        margin:       10,
        filename:     `Presupuesto_CieloRaso_${ultimoResultado.largo}x${ultimoResultado.ancho}m.pdf`,
        image:        { type: 'jpeg', quality: 0.98 },
        html2canvas:  { scale: 2, logging: false },
        jsPDF:        { unit: 'mm', format: 'a4', orientation: 'portrait' }
    };

    const btn = document.getElementById('btn-pdf');
    const textoOriginal = btn.innerHTML;
    btn.innerHTML = '⏳ Generando y descargando PDF...';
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