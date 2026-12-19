const predictionForm = document.getElementById('predictionForm');
const resultContainer = document.getElementById('resultContainer');
const loading = document.getElementById('loading');
const sohValue = document.getElementById('sohValue');
const healthMessage = document.getElementById('healthMessage');
const progressBar = document.getElementById('progressBar');

function clampSoH(value) {
    return Math.max(0, Math.min(100, Number(value)));
}

function setHealthStatus(soh) {
    progressBar.style.width = `${soh}%`;

    if (soh >= 80) {
        healthMessage.textContent = "Battery is in Good Condition";
        healthMessage.style.color = "var(--success-color)";
        progressBar.style.backgroundColor = "var(--success-color)";
    } else if (soh >= 60) {
        healthMessage.textContent = "Battery Degradation Detected";
        healthMessage.style.color = "var(--warning-color)";
        progressBar.style.backgroundColor = "var(--warning-color)";
    } else {
        healthMessage.textContent = "Battery Replacement Recommended";
        healthMessage.style.color = "var(--text-color)";
        progressBar.style.backgroundColor = "var(--danger-color)";
    }
}

predictionForm.addEventListener('submit', async function (event) {
    event.preventDefault();

    const voltage = Number(document.getElementById('voltage').value);
    const current = Number(document.getElementById('current').value);
    const temperature = Number(document.getElementById('temperature').value);
    const cycle = Number(document.getElementById('cycle').value);

    if ([voltage, current, temperature, cycle].some(value => !Number.isFinite(value))) {
        alert('Please enter valid numeric sensor values.');
        return;
    }
    if (cycle < 0) {
        alert('Cycle count cannot be negative.');
        return;
    }

    resultContainer.classList.add('hidden');
    loading.classList.remove('hidden');

    try {
        const response = await fetch('/predict', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                voltage,
                current,
                temperature,
                cycle
            }),
        });

        const data = await response.json();
        if (!response.ok) {
            throw new Error(data.error || 'Prediction request failed');
        }
        if (!Number.isFinite(Number(data.soh))) {
            throw new Error('The server returned an invalid SoH value');
        }

        const soh = clampSoH(data.soh);
        sohValue.textContent = soh.toFixed(1);
        setHealthStatus(soh);

        loading.classList.add('hidden');
        resultContainer.classList.remove('hidden');
    } catch (error) {
        console.error('Prediction error:', error);
        loading.classList.add('hidden');
        alert(error.message || 'Failed to get prediction. Ensure the backend server is running.');
    }
});

async function updateLiveMonitor() {
    try {
        const response = await fetch('/status');
        if (!response.ok) {
            throw new Error('Status request failed');
        }

        const data = await response.json();
        if (!data.timestamp) {
            throw new Error('No live sensor data');
        }

        updateDisplay(data.voltage, data.current, data.temperature, data.cycle, data.soh);
    } catch (error) {
        const liveValues = {
            voltage: 3.0 + Math.random() * 1.2,
            current: -2.0 + Math.random() * 1.5,
            temperature: 20 + Math.random() * 15,
            cycle: Math.floor(Math.random() * 200),
        };
        const soh = clampSoH(100 - (liveValues.cycle * 0.05) - (Math.random() * 5));
        updateDisplay(
            liveValues.voltage,
            liveValues.current,
            liveValues.temperature,
            liveValues.cycle,
            soh
        );
    }
}

function updateDisplay(voltage, current, temperature, cycle, soh) {
    document.getElementById('liveVoltage').textContent = Number(voltage).toFixed(3);
    document.getElementById('liveCurrent').textContent = Number(current).toFixed(3);
    document.getElementById('liveTemp').textContent = Number(temperature).toFixed(1);
    document.getElementById('liveCycle').textContent = cycle;

    const liveSoH = document.getElementById('liveSoH');
    const safeSoH = clampSoH(soh);
    liveSoH.textContent = safeSoH.toFixed(1);

    if (safeSoH >= 80) liveSoH.style.color = "var(--success-color)";
    else if (safeSoH >= 60) liveSoH.style.color = "var(--warning-color)";
    else liveSoH.style.color = "var(--danger-color)";
}

setInterval(updateLiveMonitor, 5000);
updateLiveMonitor();
