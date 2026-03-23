/* ========================================
   BolsaSim - Day Trade Simulator Engine
   ======================================== */

// ============ DATA: Simulated Companies ============
const COMPANIES = [
    { ticker: 'BRTECH4', name: 'BR Technology SA', sector: 'Tecnologia', basePrice: 45.72 },
    { ticker: 'SOLARIS3', name: 'Solaris Energia', sector: 'Energia Solar', basePrice: 28.90 },
    { ticker: 'NEXGEN4', name: 'NexGen Inovação', sector: 'Tecnologia', basePrice: 112.35 },
    { ticker: 'AGRIMAX3', name: 'Agrimax Brasil', sector: 'Agronegócio', basePrice: 34.18 },
    { ticker: 'ENERGON4', name: 'Energon Power', sector: 'Energia', basePrice: 67.50 },
    { ticker: 'BANCOPLUS3', name: 'Banco Plus SA', sector: 'Financeiro', basePrice: 23.44 },
    { ticker: 'LOGISFERA4', name: 'Logisfera Trans.', sector: 'Logística', basePrice: 19.80 },
    { ticker: 'MEDVITA3', name: 'MedVita Saúde', sector: 'Saúde', basePrice: 56.10 },
    { ticker: 'CONSTRUMAX4', name: 'ConstruMax Eng.', sector: 'Construção', basePrice: 8.95 },
    { ticker: 'PETROVALE3', name: 'PetroVale S.A.', sector: 'Petróleo', basePrice: 31.22 }
];

// ============ STATE ============
const state = {
    stocks: {},
    selectedTicker: 'BRTECH4',
    balance: 100000,
    initialBalance: 100000,
    positions: [],
    history: [],
    tradeType: 'buy',
    timeframe: 5,
    showMA: true,
    showVol: false,
    marketTime: 0,
    ibovBase: 127450,
    ibovValue: 127450
};

// ============ INITIALIZE STOCKS ============
function initStocks() {
    COMPANIES.forEach(c => {
        state.stocks[c.ticker] = {
            ...c,
            price: c.basePrice,
            prevPrice: c.basePrice,
            openPrice: c.basePrice,
            high: c.basePrice,
            low: c.basePrice,
            change: 0,
            changePercent: 0,
            volume: Math.floor(Math.random() * 500000) + 100000,
            priceHistory: [c.basePrice],
            candles: [],
            currentCandle: {
                open: c.basePrice,
                high: c.basePrice,
                low: c.basePrice,
                close: c.basePrice,
                volume: 0,
                time: Date.now()
            },
            candleTimer: 0,
            // Tendência aleatória para cada ação
            trend: (Math.random() - 0.5) * 0.002,
            volatility: 0.002 + Math.random() * 0.005
        };
    });
}

// ============ PRICE SIMULATION ENGINE ============
function simulatePriceUpdate() {
    Object.values(state.stocks).forEach(stock => {
        stock.prevPrice = stock.price;

        // Random walk com tendência e reversão à média
        const randomShock = (Math.random() - 0.5) * 2 * stock.volatility;
        const trendComponent = stock.trend;
        const meanReversion = (stock.basePrice - stock.price) / stock.basePrice * 0.0005;

        // Adicionar evento raro (notícia)
        let newsShock = 0;
        if (Math.random() < 0.005) {
            newsShock = (Math.random() - 0.5) * 0.03;
            stock.trend = newsShock > 0 ? Math.abs(stock.trend) : -Math.abs(stock.trend);
        }

        const priceChange = stock.price * (randomShock + trendComponent + meanReversion + newsShock);
        stock.price = Math.max(0.01, stock.price + priceChange);
        stock.price = Math.round(stock.price * 100) / 100;

        // Atualizar estatísticas
        stock.change = stock.price - stock.openPrice;
        stock.changePercent = ((stock.price - stock.openPrice) / stock.openPrice) * 100;
        stock.high = Math.max(stock.high, stock.price);
        stock.low = Math.min(stock.low, stock.price);
        stock.volume += Math.floor(Math.random() * 1000);

        // Histórico de preço (últimos 200 pontos para sparkline)
        stock.priceHistory.push(stock.price);
        if (stock.priceHistory.length > 200) stock.priceHistory.shift();

        // Atualizar candle atual
        stock.currentCandle.close = stock.price;
        stock.currentCandle.high = Math.max(stock.currentCandle.high, stock.price);
        stock.currentCandle.low = Math.min(stock.currentCandle.low, stock.price);
        stock.currentCandle.volume += Math.floor(Math.random() * 100);
        stock.candleTimer++;

        // Fechar candle quando atingir o timeframe
        if (stock.candleTimer >= state.timeframe) {
            stock.candles.push({ ...stock.currentCandle });
            if (stock.candles.length > 120) stock.candles.shift();
            stock.currentCandle = {
                open: stock.price,
                high: stock.price,
                low: stock.price,
                close: stock.price,
                volume: 0,
                time: Date.now()
            };
            stock.candleTimer = 0;
        }

        // Mudar tendência aleatoriamente
        if (Math.random() < 0.02) {
            stock.trend = (Math.random() - 0.5) * 0.002;
        }
    });

    // Atualizar IBOV simulado
    const avgChange = Object.values(state.stocks).reduce((sum, s) => sum + s.changePercent, 0) / COMPANIES.length;
    state.ibovValue = Math.round(state.ibovBase * (1 + avgChange / 100));

    // Incrementar tempo de mercado
    state.marketTime++;
}

// ============ UI RENDERING ============

// --- Stock List ---
function renderStockList() {
    const container = document.getElementById('stock-list');
    const searchVal = document.getElementById('stock-search').value.toLowerCase();

    container.innerHTML = '';

    Object.values(state.stocks)
        .filter(s => !searchVal || s.ticker.toLowerCase().includes(searchVal) || s.name.toLowerCase().includes(searchVal))
        .forEach(stock => {
            const item = document.createElement('div');
            item.className = `stock-item${stock.ticker === state.selectedTicker ? ' active' : ''}`;
            item.id = `stock-${stock.ticker}`;

            const isUp = stock.changePercent >= 0;
            const changeClass = isUp ? 'positive' : 'negative';
            const changeSign = isUp ? '+' : '';

            item.innerHTML = `
                <div class="stock-item-info">
                    <span class="stock-ticker">${stock.ticker}</span>
                    <span class="stock-name">${stock.name}</span>
                </div>
                <span class="stock-price" style="color: ${isUp ? 'var(--green)' : 'var(--red)'}">
                    ${formatBRL(stock.price)}
                </span>
                <span class="stock-change ${changeClass}">
                    ${changeSign}${stock.changePercent.toFixed(2)}%
                </span>
            `;

            item.addEventListener('click', () => selectStock(stock.ticker));
            container.appendChild(item);
        });
}

function updateStockListPrices() {
    Object.values(state.stocks).forEach(stock => {
        const item = document.getElementById(`stock-${stock.ticker}`);
        if (!item) return;

        const isUp = stock.changePercent >= 0;
        const changeClass = isUp ? 'positive' : 'negative';
        const changeSign = isUp ? '+' : '';

        const priceEl = item.querySelector('.stock-price');
        const changeEl = item.querySelector('.stock-change');

        if (priceEl) {
            priceEl.textContent = formatBRL(stock.price);
            priceEl.style.color = isUp ? 'var(--green)' : 'var(--red)';
        }
        if (changeEl) {
            changeEl.textContent = `${changeSign}${stock.changePercent.toFixed(2)}%`;
            changeEl.className = `stock-change ${changeClass}`;
        }

        // Flash animation
        if (stock.price !== stock.prevPrice) {
            item.classList.remove('flash-up', 'flash-down');
            void item.offsetWidth; // Force reflow
            item.classList.add(stock.price > stock.prevPrice ? 'flash-up' : 'flash-down');
        }
    });
}

// --- Select Stock ---
function selectStock(ticker) {
    state.selectedTicker = ticker;

    // Atualizar ativo nas lista
    document.querySelectorAll('.stock-item').forEach(el => {
        el.classList.toggle('active', el.id === `stock-${ticker}`);
    });

    updateChartHeader();
    updateTradingPanel();
}

// --- Chart Header ---
function updateChartHeader() {
    const stock = state.stocks[state.selectedTicker];
    if (!stock) return;

    const isUp = stock.changePercent >= 0;

    document.getElementById('chart-stock-name').textContent = stock.ticker;
    document.getElementById('chart-stock-price').textContent = formatBRL(stock.price);
    document.getElementById('chart-stock-price').style.color = isUp ? 'var(--green)' : 'var(--red)';

    const changeEl = document.getElementById('chart-stock-change');
    changeEl.textContent = `${isUp ? '+' : ''}${stock.changePercent.toFixed(2)}%`;
    changeEl.className = `chart-stock-change ${isUp ? 'positive' : 'negative'}`;
}

// --- Header Stats ---
function updateHeaderStats() {
    document.getElementById('ibov-value').textContent = state.ibovValue.toLocaleString('pt-BR');
    const ibovChange = ((state.ibovValue - state.ibovBase) / state.ibovBase * 100);
    const ibovEl = document.getElementById('ibov-change');
    ibovEl.textContent = `${ibovChange >= 0 ? '+' : ''}${ibovChange.toFixed(2)}%`;
    ibovEl.className = `stat-change ${ibovChange >= 0 ? 'positive' : 'negative'}`;

    // Volume
    const totalVol = Object.values(state.stocks).reduce((sum, s) => sum + s.volume, 0);
    document.getElementById('market-volume').textContent = `R$ ${(totalVol * 30 / 1e9).toFixed(1)}B`;

    // Clock
    const hours = Math.floor(state.marketTime / 3600);
    const mins = Math.floor((state.marketTime % 3600) / 60);
    const secs = state.marketTime % 60;
    document.getElementById('market-clock').textContent =
        `${String(hours).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;

    // Wallet
    const totalPnl = calculateTotalPnL();
    document.getElementById('wallet-balance').textContent = formatBRL(state.balance);

    const pnlEl = document.getElementById('wallet-pnl');
    pnlEl.textContent = `${totalPnl >= 0 ? '+' : ''} ${formatBRL(totalPnl)}`;
    pnlEl.style.color = totalPnl >= 0 ? 'var(--green)' : 'var(--red)';
}

// --- Trading Panel ---
function updateTradingPanel() {
    const stock = state.stocks[state.selectedTicker];
    if (!stock) return;

    document.getElementById('trade-price').value = formatBRL(stock.price);
    document.getElementById('btn-stock-name').textContent = stock.ticker;

    updateTradeTotal();
}

function updateTradeTotal() {
    const stock = state.stocks[state.selectedTicker];
    if (!stock) return;

    const qty = parseInt(document.getElementById('trade-qty').value) || 0;
    const total = qty * stock.price;
    document.getElementById('trade-total').value = formatBRL(total);
}

// ============ CANDLESTICK CHART ============
function drawCandlestickChart() {
    const canvas = document.getElementById('candlestick-chart');
    const ctx = canvas.getContext('2d');
    const stock = state.stocks[state.selectedTicker];
    if (!stock) return;

    // Set canvas size
    const rect = canvas.parentElement.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    canvas.width = rect.width * dpr;
    canvas.height = rect.height * dpr;
    canvas.style.width = rect.width + 'px';
    canvas.style.height = rect.height + 'px';
    ctx.scale(dpr, dpr);

    const W = rect.width;
    const H = rect.height;

    // Clear
    ctx.fillStyle = '#111627';
    ctx.fillRect(0, 0, W, H);

    const candles = [...stock.candles, stock.currentCandle];
    if (candles.length < 2) {
        // Draw placeholder text
        ctx.fillStyle = '#555e73';
        ctx.font = '14px Inter';
        ctx.textAlign = 'center';
        ctx.fillText('Aguardando dados...', W / 2, H / 2);
        return;
    }

    const padding = { top: 20, right: 70, bottom: state.showVol ? 80 : 30, left: 10 };
    const chartW = W - padding.left - padding.right;
    const chartH = H - padding.top - padding.bottom;

    // Determinar range de preço
    let minPrice = Infinity, maxPrice = -Infinity;
    candles.forEach(c => {
        minPrice = Math.min(minPrice, c.low);
        maxPrice = Math.max(maxPrice, c.high);
    });

    const priceRange = maxPrice - minPrice || 0.01;
    const pricePadding = priceRange * 0.1;
    minPrice -= pricePadding;
    maxPrice += pricePadding;
    const totalPriceRange = maxPrice - minPrice;

    const candleCount = candles.length;
    const candleWidth = Math.max(3, Math.min(20, (chartW / candleCount) * 0.7));
    const candleGap = Math.max(1, (chartW - candleWidth * candleCount) / candleCount);
    const totalCandleWidth = candleWidth + candleGap;

    // Funções de conversão
    const priceToY = (price) => padding.top + (1 - (price - minPrice) / totalPriceRange) * chartH;
    const indexToX = (i) => padding.left + i * totalCandleWidth + candleGap / 2;

    // --- Grid Lines ---
    ctx.strokeStyle = '#1e254022';
    ctx.lineWidth = 1;
    const gridLines = 6;
    for (let i = 0; i <= gridLines; i++) {
        const y = padding.top + (i / gridLines) * chartH;
        ctx.beginPath();
        ctx.moveTo(padding.left, y);
        ctx.lineTo(W - padding.right, y);
        ctx.stroke();

        // Price labels
        const price = maxPrice - (i / gridLines) * totalPriceRange;
        ctx.fillStyle = '#555e73';
        ctx.font = '10px JetBrains Mono';
        ctx.textAlign = 'left';
        ctx.fillText(price.toFixed(2), W - padding.right + 8, y + 3);
    }

    // --- Volume Bars (se ativo) ---
    if (state.showVol) {
        const maxVol = Math.max(...candles.map(c => c.volume)) || 1;
        const volH = 50;
        const volBase = H - 10;

        candles.forEach((c, i) => {
            const x = indexToX(i);
            const isUp = c.close >= c.open;
            const barH = (c.volume / maxVol) * volH;

            ctx.fillStyle = isUp ? '#00d4aa22' : '#ff475722';
            ctx.fillRect(x, volBase - barH, candleWidth, barH);
        });
    }

    // --- Moving Average ---
    if (state.showMA && candles.length >= 7) {
        const maPeriod = 7;
        ctx.beginPath();
        ctx.strokeStyle = '#ffb74d88';
        ctx.lineWidth = 1.5;

        let started = false;
        for (let i = maPeriod - 1; i < candles.length; i++) {
            let sum = 0;
            for (let j = i - maPeriod + 1; j <= i; j++) {
                sum += candles[j].close;
            }
            const ma = sum / maPeriod;
            const x = indexToX(i) + candleWidth / 2;
            const y = priceToY(ma);

            if (!started) {
                ctx.moveTo(x, y);
                started = true;
            } else {
                ctx.lineTo(x, y);
            }
        }
        ctx.stroke();

        // MA Label
        ctx.fillStyle = '#ffb74d';
        ctx.font = '10px Inter';
        ctx.textAlign = 'left';
        ctx.fillText(`MA(${maPeriod})`, padding.left + 5, padding.top + 12);
    }

    // --- Candlesticks ---
    candles.forEach((c, i) => {
        const x = indexToX(i);
        const isUp = c.close >= c.open;

        const bodyTop = priceToY(Math.max(c.open, c.close));
        const bodyBottom = priceToY(Math.min(c.open, c.close));
        const bodyH = Math.max(1, bodyBottom - bodyTop);

        // Wick (pavio)
        const wickX = x + candleWidth / 2;
        ctx.strokeStyle = isUp ? '#00d4aa' : '#ff4757';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(wickX, priceToY(c.high));
        ctx.lineTo(wickX, priceToY(c.low));
        ctx.stroke();

        // Body (corpo da vela)
        ctx.fillStyle = isUp ? '#00d4aa' : '#ff4757';

        if (isUp) {
            // Vela de alta - corpo vazado com borda
            ctx.strokeStyle = '#00d4aa';
            ctx.lineWidth = 1;
            ctx.strokeRect(x, bodyTop, candleWidth, bodyH);
            ctx.fillStyle = '#00d4aa33';
            ctx.fillRect(x, bodyTop, candleWidth, bodyH);
        } else {
            // Vela de baixa - corpo cheio
            ctx.fillStyle = '#ff4757';
            ctx.fillRect(x, bodyTop, candleWidth, bodyH);
        }
    });

    // --- Current Price Line ---
    const currentPrice = stock.price;
    const currentY = priceToY(currentPrice);
    const isCurrentUp = stock.changePercent >= 0;

    ctx.setLineDash([4, 4]);
    ctx.strokeStyle = isCurrentUp ? '#00d4aa66' : '#ff475766';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(padding.left, currentY);
    ctx.lineTo(W - padding.right, currentY);
    ctx.stroke();
    ctx.setLineDash([]);

    // Current price label
    const labelBg = isCurrentUp ? '#00d4aa' : '#ff4757';
    const labelW = 65;
    const labelH = 18;
    ctx.fillStyle = labelBg;
    ctx.fillRect(W - padding.right, currentY - labelH / 2, labelW, labelH);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 10px JetBrains Mono';
    ctx.textAlign = 'center';
    ctx.fillText(currentPrice.toFixed(2), W - padding.right + labelW / 2, currentY + 4);

    // --- Crosshair tooltip on hover is handled by events ---
}

// ============ POSITIONS ============
function renderPositions() {
    const container = document.getElementById('positions-list');
    const countEl = document.getElementById('position-count');

    countEl.textContent = state.positions.length;

    if (state.positions.length === 0) {
        container.innerHTML = `
            <div class="empty-state">
                <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
                    <path d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z"/>
                    <path d="M9 10h.01M15 10h.01M9.5 15.5a3.5 3.5 0 015 0"/>
                </svg>
                <p>Nenhuma posição aberta</p>
            </div>
        `;
        return;
    }

    container.innerHTML = state.positions.map((pos, idx) => {
        const stock = state.stocks[pos.ticker];
        const currentPrice = stock ? stock.price : pos.entryPrice;
        const pnl = (currentPrice - pos.entryPrice) * pos.qty * (pos.type === 'buy' ? 1 : -1);
        const pnlPercent = (pnl / (pos.entryPrice * pos.qty)) * 100;
        const isProfit = pnl >= 0;

        return `
            <div class="position-item">
                <div class="position-header">
                    <span class="position-ticker">${pos.ticker}</span>
                    <span class="position-pnl ${isProfit ? 'positive' : 'negative'}">
                        ${isProfit ? '+' : ''}${formatBRL(pnl)}
                    </span>
                </div>
                <div class="position-details">
                    <span>${pos.type === 'buy' ? 'Compra' : 'Venda'} • ${pos.qty} un.</span>
                    <span>Entrada: ${formatBRL(pos.entryPrice)}</span>
                </div>
                <div class="position-details" style="margin-top:3px">
                    <span>Atual: ${formatBRL(currentPrice)}</span>
                    <span class="${isProfit ? 'positive' : 'negative'}" style="background:none; padding:0">
                        ${isProfit ? '+' : ''}${pnlPercent.toFixed(2)}%
                    </span>
                </div>
                <button class="position-close-btn" onclick="closePosition(${idx})">
                    Encerrar Posição
                </button>
            </div>
        `;
    }).join('');
}

function updatePositionsPnL() {
    const items = document.querySelectorAll('.position-item');
    state.positions.forEach((pos, idx) => {
        const item = items[idx];
        if (!item) return;

        const stock = state.stocks[pos.ticker];
        const currentPrice = stock ? stock.price : pos.entryPrice;
        const pnl = (currentPrice - pos.entryPrice) * pos.qty * (pos.type === 'buy' ? 1 : -1);
        const pnlPercent = (pnl / (pos.entryPrice * pos.qty)) * 100;
        const isProfit = pnl >= 0;

        const pnlEl = item.querySelector('.position-pnl');
        if (pnlEl) {
            pnlEl.textContent = `${isProfit ? '+' : ''}${formatBRL(pnl)}`;
            pnlEl.className = `position-pnl ${isProfit ? 'positive' : 'negative'}`;
        }
    });
}

function calculateTotalPnL() {
    let totalPnl = 0;

    // P&L de posições abertas
    state.positions.forEach(pos => {
        const stock = state.stocks[pos.ticker];
        const currentPrice = stock ? stock.price : pos.entryPrice;
        totalPnl += (currentPrice - pos.entryPrice) * pos.qty * (pos.type === 'buy' ? 1 : -1);
    });

    // P&L realizado do histórico
    state.history.forEach(h => {
        if (h.realizedPnl) totalPnl += h.realizedPnl;
    });

    return totalPnl;
}

// ============ TRADING ACTIONS ============
function executeTrade() {
    const stock = state.stocks[state.selectedTicker];
    if (!stock) return;

    const qty = parseInt(document.getElementById('trade-qty').value) || 0;
    if (qty <= 0) {
        showToast('Quantidade inválida', 'error');
        return;
    }

    const totalCost = qty * stock.price;

    if (state.tradeType === 'buy') {
        if (totalCost > state.balance) {
            showToast('Saldo insuficiente!', 'error');
            return;
        }

        state.balance -= totalCost;
        state.positions.push({
            ticker: stock.ticker,
            type: 'buy',
            qty: qty,
            entryPrice: stock.price,
            time: new Date()
        });

        addHistory('buy', stock.ticker, qty, stock.price);
        showToast(`Compra: ${qty} ${stock.ticker} @ ${formatBRL(stock.price)}`, 'success');

    } else {
        // Venda (short)
        state.balance -= totalCost * 0.1; // Margem de 10%
        state.positions.push({
            ticker: stock.ticker,
            type: 'sell',
            qty: qty,
            entryPrice: stock.price,
            time: new Date()
        });

        addHistory('sell', stock.ticker, qty, stock.price);
        showToast(`Venda: ${qty} ${stock.ticker} @ ${formatBRL(stock.price)}`, 'success');
    }

    renderPositions();
    updateHeaderStats();
}

function closePosition(index) {
    const pos = state.positions[index];
    if (!pos) return;

    const stock = state.stocks[pos.ticker];
    const currentPrice = stock ? stock.price : pos.entryPrice;
    const pnl = (currentPrice - pos.entryPrice) * pos.qty * (pos.type === 'buy' ? 1 : -1);

    // Devolver capital
    if (pos.type === 'buy') {
        state.balance += currentPrice * pos.qty;
    } else {
        state.balance += pos.entryPrice * pos.qty * 0.1; // Devolver margem
        state.balance += pnl; // Adicionar/subtrair P&L
    }

    addHistory(pos.type === 'buy' ? 'sell' : 'buy', pos.ticker, pos.qty, currentPrice, pnl);

    state.positions.splice(index, 1);
    renderPositions();
    updateHeaderStats();

    const isProfit = pnl >= 0;
    showToast(
        `Posição encerrada: ${isProfit ? '+' : ''}${formatBRL(pnl)}`,
        isProfit ? 'success' : 'error'
    );
}

// ============ HISTORY ============
function addHistory(type, ticker, qty, price, realizedPnl = null) {
    state.history.unshift({
        type,
        ticker,
        qty,
        price,
        realizedPnl,
        time: new Date()
    });

    if (state.history.length > 50) state.history.pop();
    renderHistory();
}

function renderHistory() {
    const container = document.getElementById('history-list');

    if (state.history.length === 0) {
        container.innerHTML = `
            <div class="empty-state">
                <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
                    <path d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"/>
                </svg>
                <p>Nenhuma operação realizada</p>
            </div>
        `;
        return;
    }

    container.innerHTML = state.history.map(h => {
        const timeStr = h.time.toLocaleTimeString('pt-BR');
        const pnlStr = h.realizedPnl != null
            ? `<span class="${h.realizedPnl >= 0 ? 'positive' : 'negative'}" style="background:none;padding:0">
                   P&L: ${h.realizedPnl >= 0 ? '+' : ''}${formatBRL(h.realizedPnl)}
               </span>`
            : '';

        return `
            <div class="history-item">
                <div class="history-item-header">
                    <span>
                        <span class="history-type ${h.type}">${h.type === 'buy' ? 'C' : 'V'}</span>
                        <strong style="margin-left:6px">${h.ticker}</strong>
                    </span>
                    <span class="history-time">${timeStr}</span>
                </div>
                <div class="history-detail">
                    <span>${h.qty} un. @ ${formatBRL(h.price)}</span>
                    ${pnlStr}
                </div>
            </div>
        `;
    }).join('');
}

// ============ TOAST NOTIFICATIONS ============
function showToast(message, type = 'info') {
    const container = document.getElementById('toast-container');
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;

    const icon = type === 'success' ? '✓' : type === 'error' ? '✕' : 'ℹ';
    toast.innerHTML = `<span style="font-size:16px">${icon}</span> ${message}`;

    container.appendChild(toast);

    setTimeout(() => {
        toast.style.animation = 'toast-out 0.3s ease forwards';
        setTimeout(() => toast.remove(), 300);
    }, 3000);
}

// ============ UTILITIES ============
function formatBRL(value) {
    return value.toLocaleString('pt-BR', {
        style: 'currency',
        currency: 'BRL'
    });
}

// ============ EVENT LISTENERS ============
function setupEventListeners() {
    // Stock search
    document.getElementById('stock-search').addEventListener('input', renderStockList);

    // Trade tabs
    document.querySelectorAll('.trade-tab').forEach(tab => {
        tab.addEventListener('click', () => {
            document.querySelectorAll('.trade-tab').forEach(t => t.classList.remove('active'));
            tab.classList.add('active');
            state.tradeType = tab.dataset.type;

            const btn = document.getElementById('execute-trade-btn');
            btn.className = `trade-execute-btn ${state.tradeType}`;
            btn.querySelector('span:first-child').textContent = state.tradeType === 'buy' ? 'COMPRAR' : 'VENDER';
        });
    });

    // Quantity buttons
    document.getElementById('qty-minus').addEventListener('click', () => {
        const input = document.getElementById('trade-qty');
        const val = parseInt(input.value) || 0;
        input.value = Math.max(1, val - 100);
        updateTradeTotal();
    });

    document.getElementById('qty-plus').addEventListener('click', () => {
        const input = document.getElementById('trade-qty');
        const val = parseInt(input.value) || 0;
        input.value = val + 100;
        updateTradeTotal();
    });

    document.getElementById('trade-qty').addEventListener('input', updateTradeTotal);

    // Execute trade
    document.getElementById('execute-trade-btn').addEventListener('click', executeTrade);

    // Timeframe buttons
    document.querySelectorAll('.tf-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            document.querySelectorAll('.tf-btn').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            state.timeframe = parseInt(btn.dataset.tf);
        });
    });

    // Indicator buttons
    document.querySelectorAll('.indicator-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            btn.classList.toggle('active');
            if (btn.dataset.ind === 'ma') state.showMA = btn.classList.contains('active');
            if (btn.dataset.ind === 'vol') state.showVol = btn.classList.contains('active');
        });
    });

    // Clear history
    document.getElementById('clear-history').addEventListener('click', () => {
        state.history = [];
        renderHistory();
    });

    // Window resize
    window.addEventListener('resize', drawCandlestickChart);
}

// ============ MAIN LOOP ============
function gameLoop() {
    simulatePriceUpdate();
    updateStockListPrices();
    updateChartHeader();
    updateHeaderStats();
    updateTradingPanel();
    updatePositionsPnL();
    drawCandlestickChart();
}

// ============ INIT ============
function init() {
    initStocks();
    setupEventListeners();

    // Render inicial
    renderStockList();
    updateChartHeader();
    updateTradingPanel();
    updateHeaderStats();
    renderPositions();
    renderHistory();

    // Gerar candles iniciais para ter dados no gráfico
    for (let i = 0; i < 60; i++) {
        simulatePriceUpdate();
    }
    drawCandlestickChart();

    // Loop principal - atualiza a cada 1 segundo
    setInterval(gameLoop, 1000);
}

// Start!
document.addEventListener('DOMContentLoaded', init);
