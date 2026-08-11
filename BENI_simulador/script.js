document.addEventListener("DOMContentLoaded", () => {
    // 1. Configuración del Canvas (Olas y Boya)
    const canvas = document.getElementById("oceanCanvas");
    const ctx = canvas.getContext("2d");
    
    // 2. Elementos de la Interfaz
    const waveHeightSlider = document.getElementById("waveHeight");
    const wavePeriodSlider = document.getElementById("wavePeriod");
    const ptoDampingSlider = document.getElementById("ptoDamping");
    
    const valHeight = document.getElementById("valHeight");
    const valPeriod = document.getElementById("valPeriod");
    const valPTO = document.getElementById("valPTO");

    const ptoForceEl = document.getElementById("ptoForce");
    const accelEl = document.getElementById("acceleration");
    const powerGenEl = document.getElementById("powerGen");

    const stageAC = document.getElementById("stage-ac");
    const stageDC = document.getElementById("stage-dc");
    
    // Alertas IA
    const alertsContainer = document.getElementById("alerts-container");

    // 3. Configuración del Gráfico en Tiempo Real
    const ctxChart = document.getElementById("powerChart").getContext("2d");
    const maxDataPoints = 60; 
    
    const powerChart = new Chart(ctxChart, {
        type: 'line',
        data: {
            labels: Array(maxDataPoints).fill(''), 
            datasets: [{
                label: 'Potencia Generada (kW)',
                data: Array(maxDataPoints).fill(0),
                borderColor: '#10b981',
                backgroundColor: 'rgba(16, 185, 129, 0.15)',
                borderWidth: 2,
                fill: true,
                tension: 0.4, 
                pointRadius: 0 
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            animation: false, 
            scales: {
                y: {
                    beginAtZero: true,
                    suggestedMax: 200, 
                    title: { display: true, text: 'Potencia (kW)', color: '#64748b' }
                },
                x: { grid: { display: false } }
            },
            plugins: { legend: { display: false } }
        }
    });

    // Función de Alertas IA
    function addAlert(message, type) {
        const alertDiv = document.createElement("div");
        alertDiv.className = `alert alert-${type}`;
        const timeString = new Date().toLocaleTimeString();
        alertDiv.innerHTML = `<span class="alert-time">${timeString} - IA Predictiva</span><span>${message}</span>`;
        alertsContainer.prepend(alertDiv);
        if (alertsContainer.children.length > 4) alertsContainer.lastChild.remove();
    }

    addAlert("Sistema IA inicializado. Monitoreando turbidez y oleaje en Melinka.", "info");

    // Lógica para lanzar alertas basadas en los sliders
    let lastAlertTime = 0;

    // Variables de tiempo y físicas
    let t = 0; 
    const scale = 30; 
    const efficiency = 0.85; 
    const maxDampingForce = 50; 
    let frameCounter = 0; 

    // Función principal de animación
    function animate() {
        ctx.clearRect(0, 0, canvas.width, canvas.height);

        // Leer sliders
        const H = parseFloat(waveHeightSlider.value); 
        const A = H / 2; 
        const T = parseFloat(wavePeriodSlider.value); 
        const dampingPercent = parseFloat(ptoDampingSlider.value) / 100;

        // IA: Detectar anomalías (ejecutar check cada varios frames)
        if (frameCounter % 120 === 0) {
            const now = Date.now();
            if (now - lastAlertTime > 5000) { // Solo 1 alerta cada 5 segs máximo
                if (H >= 3.5) {
                    addAlert(`Alerta de Marejada: Olas de ${H}m. Recomendación a pescadores: Permanecer en puerto.`, "critical");
                    lastAlertTime = now;
                } else if (H >= 2.5 && H < 3.5) {
                    addAlert(`Pronóstico 48h: Aumento sostenido de oleaje y turbidez. Ajustando PTO.`, "preventive");
                    lastAlertTime = now;
                }
            }
        }

        // Actualizar UI
        valHeight.textContent = H.toFixed(1);
        valPeriod.textContent = T.toFixed(1);
        valPTO.textContent = (dampingPercent * 100).toFixed(0);

        // Matemática de olas
        const omega = (2 * Math.PI) / T;
        const wavelength = 1.56 * T * T; 
        const k = (2 * Math.PI) / wavelength;

        // --- DIBUJAR EL MAR ---
        ctx.beginPath();
        ctx.moveTo(0, canvas.height);
        for (let x = 0; x <= canvas.width; x += 5) {
            const realX = x / scale; 
            const realY = A * Math.sin(k * realX - omega * t);
            const canvasY = 150 - (realY * scale);
            ctx.lineTo(x, canvasY);
        }
        ctx.lineTo(canvas.width, canvas.height);
        ctx.fillStyle = "rgba(2, 132, 199, 0.6)"; 
        ctx.fill();

        // --- FÍSICA POINT ABSORBER ---
        const buoyRealX = (canvas.width / 2) / scale;
        const buoyY = A * Math.sin(k * buoyRealX - omega * t);
        const velocity = A * omega * Math.cos(k * buoyRealX - omega * t);
        const acceleration = -A * Math.pow(omega, 2) * Math.sin(k * buoyRealX - omega * t);
        const ptoForce = dampingPercent * maxDampingForce * velocity;
        const power = Math.abs(ptoForce * velocity * efficiency);

        // Actualizar Telemetría
        accelEl.textContent = acceleration.toFixed(2);
        ptoForceEl.textContent = Math.abs(ptoForce).toFixed(1);
        powerGenEl.textContent = power.toFixed(1);

        // Luces Etapas Eléctricas
        if (power > 0.5) {
            stageAC.style.backgroundColor = "#bbf7d0"; 
            stageDC.style.backgroundColor = "#bbf7d0";
        } else {
            stageAC.style.backgroundColor = "#e0f2fe"; 
            stageDC.style.backgroundColor = "#e0f2fe";
        }

        // --- DIBUJAR BOYA ---
        const canvasBuoyX = canvas.width / 2;
        const canvasBuoyY = 150 - (buoyY * scale);

        ctx.beginPath();
        ctx.moveTo(canvasBuoyX, canvasBuoyY);
        ctx.lineTo(canvasBuoyX, canvas.height);
        ctx.strokeStyle = "#475569";
        ctx.lineWidth = 4;
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(canvasBuoyX, canvasBuoyY, 25, 0, Math.PI * 2);
        ctx.fillStyle = "#f59e0b"; 
        ctx.fill();
        ctx.lineWidth = 3;
        ctx.strokeStyle = "#1e293b";
        ctx.stroke();

        // --- ACTUALIZAR GRÁFICO ---
        frameCounter++;
        if (frameCounter % 6 === 0) { 
            const dataArr = powerChart.data.datasets[0].data;
            dataArr.push(power); 
            dataArr.shift(); 
            const maxPowerInArray = Math.max(...dataArr);
            powerChart.options.scales.y.max = maxPowerInArray > 150 ? maxPowerInArray * 1.2 : 150;
            powerChart.update();
        }

        t += 0.05;
        requestAnimationFrame(animate);
    }

    animate();
});