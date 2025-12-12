// Tab Navigation
document.addEventListener('DOMContentLoaded', function() {
    initTabs();
    initUploads();
    initAnalysis();
    initMonitoring();
});

// Tab switching functionality
function initTabs() {
    const tabBtns = document.querySelectorAll('.tab-btn');
    const tabContents = document.querySelectorAll('.tab-content');

    tabBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            const tabName = btn.dataset.tab;

            // Remove active class from all tabs
            tabBtns.forEach(b => b.classList.remove('active'));
            tabContents.forEach(c => c.classList.remove('active'));

            // Add active class to clicked tab
            btn.classList.add('active');
            document.getElementById(tabName).classList.add('active');
        });
    });
}

// Upload functionality
function initUploads() {
    // Ahrefs Upload
    document.getElementById('ahrefs-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        await handleUpload('ahrefs', '/upload/ahrefs/backlinks', 'ahrefs-file', 'ahrefs-status');
    });

    // Semrush Upload
    document.getElementById('semrush-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        await handleUpload('semrush', '/upload/semrush/backlinks', 'semrush-file', 'semrush-status');
    });

    // GSC and PageSpeed are API-based, no file upload needed
}

async function handleUpload(name, endpoint, fileInputId, statusId) {
    const fileInput = document.getElementById(fileInputId);
    const statusDiv = document.getElementById(statusId);
    const file = fileInput.files[0];

    if (!file) {
        showStatus(statusDiv, 'Välj en fil först', 'error');
        return;
    }

    showStatus(statusDiv, `Laddar upp ${file.name}...`, 'loading');

    const formData = new FormData();
    formData.append('file', file);

    try {
        const response = await fetch(endpoint, {
            method: 'POST',
            body: formData
        });

        const result = await response.json();

        if (response.ok) {
            showStatus(statusDiv,
                `✓ Upload lyckades! ${result.rows_inserted || result.message || 'Data laddad'}`,
                'success');
            fileInput.value = '';
        } else {
            showStatus(statusDiv,
                `✗ Fel: ${result.detail || result.error || 'Upload misslyckades'}`,
                'error');
        }
    } catch (error) {
        showStatus(statusDiv, `✗ Nätverksfel: ${error.message}`, 'error');
    }
}

// Analysis functionality
function initAnalysis() {
    // Run Recommendations
    document.getElementById('run-recommendations').addEventListener('click', async () => {
        await runAnalysis(
            'recommendations',
            '/algos/recommendations/run',
            'recommendations-status',
            'recommendations-result'
        );
    });

    // Get Coverage Report
    document.getElementById('get-coverage').addEventListener('click', async () => {
        await getReport(
            '/report/priority-coverage',
            'coverage-status',
            'coverage-result'
        );
    });

    // Run Anchor Policy (if endpoint exists)
    document.getElementById('run-anchor').addEventListener('click', async () => {
        await runAnalysis(
            'anchor-policy',
            '/algos/anchor-policy/run',
            'anchor-status',
            'anchor-result'
        );
    });

    // Run CWV Impact (if endpoint exists)
    document.getElementById('run-cwv').addEventListener('click', async () => {
        await runAnalysis(
            'cwv-impact',
            '/algos/cwv-impact/run',
            'cwv-status',
            'cwv-result'
        );
    });
}

async function runAnalysis(name, endpoint, statusId, resultId) {
    const statusDiv = document.getElementById(statusId);
    const resultDiv = document.getElementById(resultId);

    showStatus(statusDiv, `Kör ${name} analys...`, 'loading');
    resultDiv.classList.remove('show');

    try {
        const response = await fetch(endpoint, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            }
        });

        const result = await response.json();

        if (response.ok) {
            showStatus(statusDiv, '✓ Analys klar!', 'success');
            displayResult(resultDiv, result);
        } else {
            showStatus(statusDiv,
                `✗ Fel: ${result.detail || result.error || 'Analys misslyckades'}`,
                'error');
        }
    } catch (error) {
        showStatus(statusDiv, `✗ Nätverksfel: ${error.message}`, 'error');
    }
}

async function getReport(endpoint, statusId, resultId) {
    const statusDiv = document.getElementById(statusId);
    const resultDiv = document.getElementById(resultId);

    showStatus(statusDiv, 'Hämtar rapport...', 'loading');
    resultDiv.classList.remove('show');

    try {
        const response = await fetch(endpoint);
        const result = await response.json();

        if (response.ok) {
            showStatus(statusDiv, '✓ Rapport hämtad!', 'success');
            displayResult(resultDiv, result);
        } else {
            showStatus(statusDiv,
                `✗ Fel: ${result.detail || result.error || 'Kunde inte hämta rapport'}`,
                'error');
        }
    } catch (error) {
        showStatus(statusDiv, `✗ Nätverksfel: ${error.message}`, 'error');
    }
}

function displayResult(resultDiv, data) {
    resultDiv.innerHTML = `<pre>${JSON.stringify(data, null, 2)}</pre>`;
    resultDiv.classList.add('show');
}

// Monitoring functionality
function initMonitoring() {
    document.getElementById('check-health').addEventListener('click', async () => {
        await checkHealth();
    });

    // Auto-load health on tab switch
    const monitoringTab = document.querySelector('[data-tab="monitoring"]');
    monitoringTab.addEventListener('click', () => {
        setTimeout(checkHealth, 300);
    });
}

async function checkHealth() {
    const healthDiv = document.getElementById('health-result');
    const metricsDiv = document.getElementById('metrics-display');
    const dbDiv = document.getElementById('db-status');

    healthDiv.innerHTML = '<p style="text-align: center; color: #6c757d;">Laddar...</p>';
    healthDiv.classList.add('show');

    try {
        // Check main health endpoint
        const healthResponse = await fetch('/health');
        const healthData = await healthResponse.json();

        displayHealthStatus(healthDiv, healthData);

        // Try to get additional metrics if available
        try {
            const metricsResponse = await fetch('/api/metrics');
            if (metricsResponse.ok) {
                const metricsData = await metricsResponse.json();
                displayMetrics(metricsDiv, metricsData);
            }
        } catch (e) {
            console.log('Metrics endpoint not available');
        }

        // Display database info
        displayDatabaseStatus(dbDiv, healthData);

    } catch (error) {
        healthDiv.innerHTML = `<p style="color: #dc3545;">✗ Fel vid hälsokontroll: ${error.message}</p>`;
    }
}

function displayHealthStatus(div, data) {
    let html = '<div>';

    // Overall status
    const overallClass = data.status === 'healthy' ? 'healthy' : 'error';
    html += `
        <div class="health-item">
            <span class="health-label">Övergripande status:</span>
            <span class="health-value ${overallClass}">${data.status.toUpperCase()}</span>
        </div>
    `;

    // Individual checks
    if (data.checks) {
        Object.entries(data.checks).forEach(([key, value]) => {
            const statusClass = value === 'ok' || value === 'healthy' ? 'healthy' : 'error';
            html += `
                <div class="health-item">
                    <span class="health-label">${formatLabel(key)}:</span>
                    <span class="health-value ${statusClass}">${value}</span>
                </div>
            `;
        });
    }

    // Timestamp
    if (data.timestamp) {
        html += `
            <div class="health-item">
                <span class="health-label">Senaste kontroll:</span>
                <span>${new Date(data.timestamp).toLocaleString('sv-SE')}</span>
            </div>
        `;
    }

    html += '</div>';
    div.innerHTML = html;
}

function displayMetrics(div, data) {
    div.innerHTML = '';

    const metrics = [
        { label: 'Totala requests', value: data.total_requests || 0 },
        { label: 'Lyckade requests', value: data.successful_requests || 0 },
        { label: 'Misslyckade requests', value: data.failed_requests || 0 },
        { label: 'Avg svarstid (ms)', value: data.avg_response_time || 0 }
    ];

    metrics.forEach(metric => {
        const box = document.createElement('div');
        box.className = 'metric-box';
        box.innerHTML = `
            <div class="metric-label">${metric.label}</div>
            <div class="metric-value">${metric.value}</div>
        `;
        div.appendChild(box);
    });
}

function displayDatabaseStatus(div, healthData) {
    div.innerHTML = '';
    div.classList.add('show');

    let html = '<div>';

    if (healthData.database || healthData.checks?.database) {
        const dbStatus = healthData.database || healthData.checks.database;
        const statusClass = dbStatus === 'ok' || dbStatus === 'connected' ? 'healthy' : 'error';

        html += `
            <div class="health-item">
                <span class="health-label">Databas:</span>
                <span class="health-value ${statusClass}">${dbStatus}</span>
            </div>
        `;
    }

    html += `
        <div class="health-item">
            <span class="health-label">Databastyp:</span>
            <span>DuckDB (seo_analyst.db)</span>
        </div>
    `;

    html += '</div>';
    div.innerHTML = html;
}

function formatLabel(key) {
    return key
        .replace(/_/g, ' ')
        .replace(/\b\w/g, l => l.toUpperCase());
}

function showStatus(element, message, type) {
    element.textContent = message;
    element.className = `status-message show ${type}`;
}
