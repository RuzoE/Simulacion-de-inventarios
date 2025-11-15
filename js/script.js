// Funciones para agregar y eliminar filas dinámicamente

function addDemandRow() {
    const tbody = document.getElementById('demandTableBody');
    const row = document.createElement('tr');
    row.className = 'demand-row';
    row.innerHTML = `
        <td><input type="number" class="demand-x" placeholder="0"></td>
        <td><input type="number" step="0.01" class="demand-prob" placeholder="0"></td>
        <td><input type="number" step="0.01" class="demand-fx" placeholder="0"></td>
        <td><button class="btn-delete" onclick="removeDemandRow(this)">Eliminar</button></td>
    `;
    tbody.appendChild(row);
}

function removeDemandRow(button) {
    const tbody = document.getElementById('demandTableBody');
    if (tbody.children.length > 1) {
        button.closest('tr').remove();
    } else {
        alert('Debe haber al menos una fila de demanda');
    }
}

function addReceptionRow() {
    const tbody = document.getElementById('receptionTableBody');
    const row = document.createElement('tr');
    row.className = 'reception-row';
    row.innerHTML = `
        <td><input type="number" class="reception-x" placeholder="0"></td>
        <td><input type="number" step="0.01" class="reception-prob" placeholder="0"></td>
        <td><input type="number" step="0.01" class="reception-fx" placeholder="0"></td>
        <td><button class="btn-delete" onclick="removeReceptionRow(this)">Eliminar</button></td>
    `;
    tbody.appendChild(row);
}

function removeReceptionRow(button) {
    const tbody = document.getElementById('receptionTableBody');
    if (tbody.children.length > 1) {
        button.closest('tr').remove();
    } else {
        alert('Debe haber al menos una fila de recepción');
    }
}

// Generar número aleatorio entre 0 y 1
function generateRandom() {
    return Math.random();
}

// Obtener datos de demanda desde la tabla
function getDemandDistribution() {
    const rows = document.querySelectorAll('.demand-row');
    const demands = [];
    
    rows.forEach(row => {
        const x = parseFloat(row.querySelector('.demand-x').value);
        const prob = parseFloat(row.querySelector('.demand-prob').value);
        const fx = parseFloat(row.querySelector('.demand-fx').value);
        
        if (!isNaN(x) && !isNaN(prob) && !isNaN(fx)) {
            demands.push({ x, prob, fx });
        }
    });
    
    return demands.sort((a, b) => a.fx - b.fx);
}

// Obtener datos de recepción desde la tabla
function getReceptionDistribution() {
    const rows = document.querySelectorAll('.reception-row');
    const receptions = [];
    
    rows.forEach(row => {
        const x = parseFloat(row.querySelector('.reception-x').value);
        const prob = parseFloat(row.querySelector('.reception-prob').value);
        const fx = parseFloat(row.querySelector('.reception-fx').value);
        
        if (!isNaN(x) && !isNaN(prob) && !isNaN(fx)) {
            receptions.push({ x, prob, fx });
        }
    });
    
    return receptions.sort((a, b) => a.fx - b.fx);
}

// Obtener valor de demanda según número aleatorio
function getDemandValue(randomNum, demands) {
    for (let i = 0; i < demands.length; i++) {
        if (randomNum <= demands[i].fx) {
            return demands[i].x;
        }
    }
    return demands[demands.length - 1].x;
}

// Obtener valor de recepción según número aleatorio
function getReceptionValue(randomNum, receptions) {
    for (let i = 0; i < receptions.length; i++) {
        if (randomNum <= receptions[i].fx) {
            return receptions[i].x;
        }
    }
    return receptions[receptions.length - 1].x;
}

// Función principal de simulación
function runSimulation() {
    // Validar que haya datos
    const demands = getDemandDistribution();
    const receptions = getReceptionDistribution();
    
    if (demands.length === 0) {
        alert('Por favor, ingrese al menos una fila de demanda');
        return;
    }
    
    if (receptions.length === 0) {
        alert('Por favor, ingrese al menos una fila de recepción');
        return;
    }

    // Obtener valores de entrada
    const initialInventory = parseFloat(document.getElementById('initialInventory').value);
    const orderCost = parseFloat(document.getElementById('orderCost').value);
    const holdingCost = parseFloat(document.getElementById('holdingCost').value);
    const unmetCost = parseFloat(document.getElementById('unmetCost').value);
    const reorderPoint = parseFloat(document.getElementById('reorderPoint').value);
    const leadTime = parseFloat(document.getElementById('leadTime').value);
    const weeks = parseInt(document.getElementById('weeks').value);
    const orderQuantity = parseFloat(document.getElementById('orderQuantity').value);

    // Validar inputs
    if (isNaN(initialInventory) || isNaN(orderCost) || isNaN(holdingCost) || 
        isNaN(unmetCost) || isNaN(reorderPoint) || isNaN(leadTime) || 
        isNaN(weeks) || isNaN(orderQuantity)) {
        alert('Por favor, rellena todos los campos requeridos');
        return;
    }

    // Array para almacenar resultados de cada semana
    const simulationData = [];
    let currentInventory = initialInventory;
    let pendingOrders = []; // Array para mantener track de órdenes en tránsito

    // Ejecutar simulación semana por semana
    for (let week = 1; week <= weeks; week++) {
        const weekData = {
            week: week,
            rnd_demand: 0,
            demand: 0,
            rnd_reception: 0,
            reception: 0,
            reception_delayed: 0,
            initial_inventory: currentInventory,
            orders_placed: 0,
            backorder: 0
        };

        // Generar número aleatorio para demanda
        weekData.rnd_demand = parseFloat(generateRandom().toFixed(3));
        weekData.demand = getDemandValue(weekData.rnd_demand, demands);

        // Generar número aleatorio para recepción
        weekData.rnd_reception = parseFloat(generateRandom().toFixed(3));
        weekData.reception = getReceptionValue(weekData.rnd_reception, receptions);

        // Procesar órdenes en tránsito (lead time)
        for (let i = pendingOrders.length - 1; i >= 0; i--) {
            pendingOrders[i].weeks_left--;
            if (pendingOrders[i].weeks_left === 0) {
                weekData.reception_delayed = pendingOrders[i].quantity;
                currentInventory += weekData.reception_delayed;
                pendingOrders.splice(i, 1);
            }
        }

        // Restar demanda del inventario
        currentInventory -= weekData.demand;

        // Si inventario es negativo, hay backorder
        if (currentInventory < 0) {
            weekData.backorder = Math.abs(currentInventory);
            currentInventory = 0;
        }

        // Decidir si hacer una orden (ROP)
        if (currentInventory <= reorderPoint && pendingOrders.length === 0) {
            weekData.orders_placed = orderQuantity;
            pendingOrders.push({
                quantity: orderQuantity,
                weeks_left: leadTime
            });
        }

        // Calcular costos
        weekData.holding_cost = currentInventory * holdingCost;
        weekData.backorder_cost = weekData.backorder * unmetCost;
        weekData.order_cost = weekData.orders_placed > 0 ? orderCost : 0;
        weekData.total_cost = weekData.holding_cost + weekData.backorder_cost + weekData.order_cost;

        weekData.final_inventory = currentInventory;

        simulationData.push(weekData);
    }

    // Mostrar resultados
    displayResults(simulationData);
}

// Mostrar resultados en la página
function displayResults(data) {
    const resultsSection = document.getElementById('resultsSection');
    const resultsContainer = document.getElementById('resultsContainer');

    let html = '<table>';
    html += '<thead><tr>';
    html += '<th>Semana</th>';
    html += '<th>RND Demanda</th>';
    html += '<th>Demanda</th>';
    html += '<th>RND Recepción</th>';
    html += '<th>Recepción</th>';
    html += '<th>Recepción Retrasada</th>';
    html += '<th>Inv. Inicial</th>';
    html += '<th>Órdenes Colocadas</th>';
    html += '<th>Backorder</th>';
    html += '<th>Costo Mantener</th>';
    html += '<th>Costo Backorder</th>';
    html += '<th>Costo Orden</th>';
    html += '<th>Costo Total</th>';
    html += '<th>Inv. Final</th>';
    html += '</tr></thead>';
    html += '<tbody>';

    let totalHoldingCost = 0;
    let totalBackorderCost = 0;
    let totalOrderCost = 0;
    let totalCost = 0;

    for (let row of data) {
        html += '<tr>';
        html += `<td>${row.week}</td>`;
        html += `<td>${row.rnd_demand.toFixed(3)}</td>`;
        html += `<td>${row.demand}</td>`;
        html += `<td>${row.rnd_reception.toFixed(3)}</td>`;
        html += `<td>${row.reception}</td>`;
        html += `<td>${row.reception_delayed}</td>`;
        html += `<td>${row.initial_inventory}</td>`;
        html += `<td>${row.orders_placed}</td>`;
        html += `<td>${row.backorder}</td>`;
        html += `<td>${row.holding_cost.toFixed(2)}</td>`;
        html += `<td>${row.backorder_cost.toFixed(2)}</td>`;
        html += `<td>${row.order_cost.toFixed(2)}</td>`;
        html += `<td>${row.total_cost.toFixed(2)}</td>`;
        html += `<td>${row.final_inventory}</td>`;
        html += '</tr>';

        totalHoldingCost += row.holding_cost;
        totalBackorderCost += row.backorder_cost;
        totalOrderCost += row.order_cost;
        totalCost += row.total_cost;
    }

    // Fila de totales
    html += '<tr>';
    html += '<td colspan="9"><strong>TOTAL</strong></td>';
    html += `<td><strong>${totalHoldingCost.toFixed(2)}</strong></td>`;
    html += `<td><strong>${totalBackorderCost.toFixed(2)}</strong></td>`;
    html += `<td><strong>${totalOrderCost.toFixed(2)}</strong></td>`;
    html += `<td><strong>${totalCost.toFixed(2)}</strong></td>`;
    html += '<td></td>';
    html += '</tr>';

    html += '</tbody></table>';

    // Agregar resumen de costos
    html += '<div class="summary-section">';
    html += `
        <div class="summary-card">
            <h3>Costo Total de Mantener</h3>
            <div class="value">\$${totalHoldingCost.toFixed(2)}</div>
        </div>
        <div class="summary-card">
            <h3>Costo Total de Backorder</h3>
            <div class="value">\$${totalBackorderCost.toFixed(2)}</div>
        </div>
        <div class="summary-card">
            <h3>Costo Total de Órdenes</h3>
            <div class="value">\$${totalOrderCost.toFixed(2)}</div>
        </div>
        <div class="summary-card">
            <h3>Costo Total de la Simulación</h3>
            <div class="value">\$${totalCost.toFixed(2)}</div>
        </div>
    `;
    html += '</div>';

    resultsContainer.innerHTML = html;
    resultsSection.style.display = 'block';

    // Scroll hasta los resultados
    setTimeout(() => {
        resultsSection.scrollIntoView({ behavior: 'smooth' });
    }, 100);
}
