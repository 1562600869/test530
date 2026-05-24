(function() {
    'use strict';

    const STORAGE_KEY = 'bmi_weight_records';
    const UNIT_KEY = 'bmi_unit_preference';

    let currentUnit = localStorage.getItem(UNIT_KEY) || 'metric';

    const heightInput = document.getElementById('height');
    const weightInput = document.getElementById('weight');
    const heightUnit = document.getElementById('heightUnit');
    const weightUnit = document.getElementById('weightUnit');
    const calcBtn = document.getElementById('calcBtn');
    const recordBtn = document.getElementById('recordBtn');
    const clearBtn = document.getElementById('clearBtn');
    const metricBtn = document.getElementById('metricBtn');
    const imperialBtn = document.getElementById('imperialBtn');
    const resultDiv = document.getElementById('result');
    const bmiValueSpan = document.getElementById('bmiValue');
    const bmiCategorySpan = document.getElementById('bmiCategory');
    const bmiRangeText = document.getElementById('bmiRangeText');
    const historyList = document.getElementById('historyList');
    const canvas = document.getElementById('weightChart');
    const ctx = canvas.getContext('2d');

    const KG_TO_LB = 2.20462;
    const CM_TO_IN = 0.393701;
    const LB_TO_KG = 0.453592;
    const IN_TO_CM = 2.54;

    function init() {
        updateUnitUI();
        renderHistory();
        drawChart();
        bindEvents();
    }

    function bindEvents() {
        metricBtn.addEventListener('click', () => setUnit('metric'));
        imperialBtn.addEventListener('click', () => setUnit('imperial'));
        calcBtn.addEventListener('click', calculateBMI);
        recordBtn.addEventListener('click', recordWeight);
        clearBtn.addEventListener('click', clearAllRecords);
    }

    function setUnit(unit) {
        currentUnit = unit;
        localStorage.setItem(UNIT_KEY, unit);
        updateUnitUI();
        convertInputValues();
        resultDiv.classList.add('hidden');
    }

    function updateUnitUI() {
        if (currentUnit === 'metric') {
            metricBtn.classList.add('active');
            imperialBtn.classList.remove('active');
            heightUnit.textContent = '(cm)';
            weightUnit.textContent = '(kg)';
        } else {
            imperialBtn.classList.add('active');
            metricBtn.classList.remove('active');
            heightUnit.textContent = '(英寸)';
            weightUnit.textContent = '(磅)';
        }
    }

    function convertInputValues() {
        const height = parseFloat(heightInput.value);
        const weight = parseFloat(weightInput.value);

        if (currentUnit === 'metric') {
            if (height) heightInput.value = (height * IN_TO_CM).toFixed(1);
            if (weight) weightInput.value = (weight * LB_TO_KG).toFixed(1);
        } else {
            if (height) heightInput.value = (height * CM_TO_IN).toFixed(1);
            if (weight) weightInput.value = (weight * KG_TO_LB).toFixed(1);
        }
    }

    function toMetric(height, weight) {
        if (currentUnit === 'metric') {
            return { height, weight };
        }
        return {
            height: height * IN_TO_CM,
            weight: weight * LB_TO_KG
        };
    }

    function calculateBMI() {
        const height = parseFloat(heightInput.value);
        const weight = parseFloat(weightInput.value);

        if (!height || !weight || height <= 0 || weight <= 0) {
            alert('请输入有效的身高和体重！');
            return;
        }

        let heightM, weightKg;
        if (currentUnit === 'metric') {
            heightM = height / 100;
            weightKg = weight;
        } else {
            heightM = height * 0.0254;
            weightKg = weight * 0.453592;
        }
        const bmi = weightKg / (heightM * heightM);
        const category = getBMICategory(bmi);

        bmiValueSpan.textContent = bmi.toFixed(1);
        bmiCategorySpan.textContent = category.label;
        bmiCategorySpan.className = category.class;
        bmiRangeText.textContent = `正常BMI范围: 18.5 - 23.9`;

        resultDiv.classList.remove('hidden');
    }

    function getBMICategory(bmi) {
        if (bmi < 18.5) {
            return { label: '偏轻', class: 'category-underweight' };
        } else if (bmi < 24) {
            return { label: '正常', class: 'category-normal' };
        } else if (bmi < 28) {
            return { label: '超重', class: 'category-overweight' };
        } else {
            return { label: '肥胖', class: 'category-obese' };
        }
    }

    function recordWeight() {
        const height = parseFloat(heightInput.value);
        const weight = parseFloat(weightInput.value);

        if (!weight || weight <= 0) {
            alert('请输入有效的体重！');
            return;
        }

        const metric = toMetric(height || 0, weight);
        const records = getRecords();
        const today = formatDate(new Date());

        const existingIndex = records.findIndex(r => r.date === today);
        const record = {
            date: today,
            timestamp: Date.now(),
            weightKg: metric.weight,
            heightCm: metric.height || null
        };

        if (existingIndex >= 0) {
            if (confirm('今日已有记录，是否更新？')) {
                records[existingIndex] = record;
            } else {
                return;
            }
        } else {
            records.push(record);
        }

        records.sort((a, b) => b.timestamp - a.timestamp);
        saveRecords(records);
        renderHistory();
        drawChart();

        alert('记录已保存！');
    }

    function getRecords() {
        try {
            return JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
        } catch (e) {
            return [];
        }
    }

    function saveRecords(records) {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(records));
    }

    function formatDate(date) {
        const y = date.getFullYear();
        const m = String(date.getMonth() + 1).padStart(2, '0');
        const d = String(date.getDate()).padStart(2, '0');
        return `${y}-${m}-${d}`;
    }

    function formatDisplayWeight(weightKg) {
        if (currentUnit === 'metric') {
            return `${weightKg.toFixed(1)} kg`;
        } else {
            return `${(weightKg * KG_TO_LB).toFixed(1)} 磅`;
        }
    }

    function renderHistory() {
        const records = getRecords();

        if (records.length === 0) {
            historyList.innerHTML = '<p class="empty">暂无记录</p>';
            return;
        }

        const html = records.map((record, index) => {
            let bmiText = '';
            if (record.heightCm && record.heightCm > 0) {
                const heightM = record.heightCm / 100;
                const bmi = record.weightKg / (heightM * heightM);
                bmiText = `<span class="bmi">BMI: ${bmi.toFixed(1)}</span>`;
            }
            return `
                <div class="history-item">
                    <span class="date">${record.date}</span>
                    <span class="weight-info">
                        <span class="weight">${formatDisplayWeight(record.weightKg)}</span>
                        ${bmiText}
                    </span>
                    <button class="delete-btn" data-index="${index}" title="删除">×</button>
                </div>
            `;
        }).join('');

        historyList.innerHTML = html;

        historyList.querySelectorAll('.delete-btn').forEach(btn => {
            btn.addEventListener('click', function() {
                const index = parseInt(this.getAttribute('data-index'));
                deleteRecord(index);
            });
        });
    }

    function deleteRecord(index) {
        if (!confirm('确定要删除这条记录吗？')) return;

        const records = getRecords();
        records.splice(index, 1);
        saveRecords(records);
        renderHistory();
        drawChart();
    }

    function clearAllRecords() {
        if (getRecords().length === 0) {
            alert('没有记录可清空');
            return;
        }
        if (!confirm('确定要清空所有记录吗？此操作不可恢复！')) return;

        saveRecords([]);
        renderHistory();
        drawChart();
    }

    function drawChart() {
        const records = getRecords().slice().reverse();
        const recentRecords = records.slice(-20);

        ctx.clearRect(0, 0, canvas.width, canvas.height);

        if (recentRecords.length === 0) {
            drawEmptyChart();
            return;
        }

        const padding = { top: 30, right: 30, bottom: 50, left: 60 };
        const chartWidth = canvas.width - padding.left - padding.right;
        const chartHeight = canvas.height - padding.top - padding.bottom;

        const weights = recentRecords.map(r => {
            return currentUnit === 'metric' ? r.weightKg : r.weightKg * KG_TO_LB;
        });

        const minWeight = Math.min(...weights);
        const maxWeight = Math.max(...weights);
        let weightRange = maxWeight - minWeight;
        if (weightRange < 5) weightRange = 5;
        const yMin = minWeight - weightRange * 0.1;
        const yMax = maxWeight + weightRange * 0.1;

        drawGrid(padding, chartWidth, chartHeight, yMin, yMax);
        drawWeightLine(recentRecords, weights, padding, chartWidth, chartHeight, yMin, yMax);
        drawDataPoints(recentRecords, weights, padding, chartWidth, chartHeight, yMin, yMax);
        drawXLabels(recentRecords, padding, chartWidth, chartHeight);
        drawYLabels(yMin, yMax, padding, chartHeight);
        drawWeightUnit(padding);
    }

    function drawEmptyChart() {
        ctx.fillStyle = '#999';
        ctx.font = '14px -apple-system, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('暂无数据，记录体重后显示趋势图', canvas.width / 2, canvas.height / 2);
    }

    function drawGrid(padding, chartWidth, chartHeight, yMin, yMax) {
        ctx.strokeStyle = '#eee';
        ctx.lineWidth = 1;

        for (let i = 0; i <= 4; i++) {
            const y = padding.top + (chartHeight / 4) * i;
            ctx.beginPath();
            ctx.moveTo(padding.left, y);
            ctx.lineTo(padding.left + chartWidth, y);
            ctx.stroke();
        }
    }

    function drawWeightLine(records, weights, padding, chartWidth, chartHeight, yMin, yMax) {
        const gradient = ctx.createLinearGradient(0, padding.top, 0, padding.top + chartHeight);
        gradient.addColorStop(0, 'rgba(102, 126, 234, 0.3)');
        gradient.addColorStop(1, 'rgba(102, 126, 234, 0)');

        ctx.beginPath();
        records.forEach((_, i) => {
            const x = padding.left + (chartWidth / (records.length - 1 || 1)) * i;
            const y = padding.top + chartHeight - ((weights[i] - yMin) / (yMax - yMin)) * chartHeight;

            if (i === 0) {
                ctx.moveTo(x, y);
            } else {
                ctx.lineTo(x, y);
            }
        });

        ctx.strokeStyle = '#667eea';
        ctx.lineWidth = 2;
        ctx.stroke();

        ctx.lineTo(padding.left + chartWidth, padding.top + chartHeight);
        ctx.lineTo(padding.left, padding.top + chartHeight);
        ctx.closePath();
        ctx.fillStyle = gradient;
        ctx.fill();
    }

    function drawDataPoints(records, weights, padding, chartWidth, chartHeight, yMin, yMax) {
        records.forEach((_, i) => {
            const x = padding.left + (chartWidth / (records.length - 1 || 1)) * i;
            const y = padding.top + chartHeight - ((weights[i] - yMin) / (yMax - yMin)) * chartHeight;

            ctx.beginPath();
            ctx.arc(x, y, 4, 0, Math.PI * 2);
            ctx.fillStyle = '#667eea';
            ctx.fill();
            ctx.strokeStyle = '#fff';
            ctx.lineWidth = 2;
            ctx.stroke();
        });
    }

    function drawXLabels(records, padding, chartWidth, chartHeight) {
        ctx.fillStyle = '#666';
        ctx.font = '11px -apple-system, sans-serif';
        ctx.textAlign = 'center';

        const step = Math.max(1, Math.ceil(records.length / 6));

        records.forEach((record, i) => {
            if (i % step !== 0 && i !== records.length - 1) return;

            const x = padding.left + (chartWidth / (records.length - 1 || 1)) * i;
            const dateParts = record.date.split('-');
            const shortDate = `${dateParts[1]}/${dateParts[2]}`;

            ctx.fillText(shortDate, x, padding.top + chartHeight + 25);
        });
    }

    function drawYLabels(yMin, yMax, padding, chartHeight) {
        ctx.fillStyle = '#666';
        ctx.font = '11px -apple-system, sans-serif';
        ctx.textAlign = 'right';

        for (let i = 0; i <= 4; i++) {
            const y = padding.top + (chartHeight / 4) * i;
            const value = yMax - ((yMax - yMin) / 4) * i;

            ctx.fillText(value.toFixed(1), padding.left - 10, y + 4);
        }
    }

    function drawWeightUnit(padding) {
        ctx.fillStyle = '#888';
        ctx.font = '12px -apple-system, sans-serif';
        ctx.textAlign = 'center';
        const unit = currentUnit === 'metric' ? 'kg' : '磅';
        ctx.save();
        ctx.translate(padding.left - 40, canvas.height / 2);
        ctx.rotate(-Math.PI / 2);
        ctx.fillText(`体重 (${unit})`, 0, 0);
        ctx.restore();
    }

    init();
})();
