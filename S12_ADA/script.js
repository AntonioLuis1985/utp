document.addEventListener("DOMContentLoaded", () => {
    // --- 1. DATA LOADING ---
    fetch('data.json')
        .then(response => response.json())
        .then(data => {
            renderConcepts(data.topics);
            renderQuiz(data.questions);
        })
        .catch(error => console.error("Error loading JSON data:", error));

    function renderConcepts(topics) {
        const section = document.getElementById("concepts-section");
        for (const key in topics) {
            const topic = topics[key];
            const html = `
                <div class="col-md-6 col-lg-3">
                    <div class="glass-card h-100">
                        <h3 class="h5 mb-3 text-gradient fw-bold">${topic.title}</h3>
                        <p class="small">${topic.explanation}</p>
                        ${topic.complexity ? `<span class="badge-complexity mt-auto d-inline-block small">${topic.complexity}</span>` : ''}
                    </div>
                </div>
            `;
            section.insertAdjacentHTML('beforeend', html);
        }
    }

    function renderQuiz(questions) {
        const container = document.getElementById("quiz-container");
        window.quizData = questions;
        questions.forEach((q, index) => {
            let optionsHtml = '';
            q.options.forEach((opt, optIndex) => {
                optionsHtml += `
                    <div class="form-check mb-2">
                        <input class="form-check-input" type="radio" name="question_${q.id}" id="q${q.id}_opt${optIndex}" value="${optIndex}" required>
                        <label class="form-check-label small" for="q${q.id}_opt${optIndex}">
                            ${opt}
                        </label>
                    </div>
                `;
            });
            const questionHtml = `
                <div class="col-md-6 mb-4">
                    <div class="p-3 border rounded border-secondary h-100" style="background: rgba(0,0,0,0.1);">
                        <h6 class="mb-3">${index + 1}. ${q.question}</h6>
                        ${optionsHtml}
                    </div>
                </div>
            `;
            container.insertAdjacentHTML('beforeend', questionHtml);
        });
    }

    document.getElementById("quiz-form").addEventListener("submit", function(e) {
        e.preventDefault();
        const formData = new FormData(this);
        let score = 0;
        let total = window.quizData.length;
        window.quizData.forEach(q => {
            const answer = formData.get(`question_${q.id}`);
            if (parseInt(answer) === q.correct) score++;
        });
        const resultDiv = document.getElementById("quiz-result");
        resultDiv.classList.remove("d-none", "alert-success", "alert-info", "alert-danger");
        if (score === total) {
            resultDiv.classList.add("alert-success");
            resultDiv.innerHTML = `¡Excelente! Has respondido correctamente todas las preguntas (${score}/${total}). 🎉`;
        } else if (score >= total / 2) {
            resultDiv.classList.add("alert-info");
            resultDiv.innerHTML = `¡Buen trabajo! Tu puntuación es ${score} de ${total}. Sigue repasando. 👍`;
        } else {
            resultDiv.classList.add("alert-danger");
            resultDiv.innerHTML = `Necesitas repasar. Tu puntuación es ${score} de ${total}. 📚`;
        }
    });

    // --- 2. SORTING ALGORITHMS VISUALIZER ---
    let baseArray = [];
    const NUM_BARS = 10;
    let delay = parseInt(document.getElementById("speed-slider").value);
    let state = {
        shell: { paused: false, running: false },
        quick: { paused: false, running: false },
        merge: { paused: false, running: false }
    };

    document.getElementById("speed-slider").addEventListener("input", function() { delay = parseInt(this.value); });

    async function sleep(algo) {
        if(algo === 'tourney') { await new Promise(r => setTimeout(r, delay)); return; }
        await new Promise(r => setTimeout(r, delay));
        while(state[algo].paused) await new Promise(r => setTimeout(r, 100));
    }

    function renderArrayToDOM(containerId, array) {
        const container = document.getElementById(containerId);
        container.innerHTML = '';
        let maxVal = Math.max(...array, 100);
        array.forEach(val => {
            const bar = document.createElement("div");
            bar.classList.add("array-bar");
            let heightPercent = (val / maxVal) * 100;
            bar.style.height = `${Math.max(10, heightPercent)}%`;
            bar.innerText = val;
            container.appendChild(bar);
        });
    }

    function initRandomArray() {
        baseArray = [];
        for (let i = 0; i < NUM_BARS; i++) baseArray.push(Math.floor(Math.random() * 90) + 10);
        resetAllAlgorithms();
    }

    function resetAllAlgorithms() {
        renderArrayToDOM("shell-array", baseArray);
        renderArrayToDOM("quick-array", baseArray);
        renderArrayToDOM("merge-array", baseArray);
        ['shell', 'quick', 'merge'].forEach(algo => {
            state[algo].running = false;
            state[algo].paused = false;
            const card = document.getElementById(`${algo}-array`).parentElement;
            card.querySelector('.btn-run').disabled = false;
            card.querySelector('.btn-pause').disabled = true;
            card.querySelector('.btn-resume').disabled = true;
        });
    }

    initRandomArray();

    document.getElementById("btn-random-array").addEventListener("click", () => {
        initRandomArray();
        document.getElementById("custom-array").value = "";
    });

    document.getElementById("btn-apply-array").addEventListener("click", () => {
        const input = document.getElementById("custom-array").value;
        if (!input) return;
        const parsed = input.split(',').map(n => parseInt(n.trim())).filter(n => !isNaN(n));
        if (parsed.length > 0 && parsed.length <= 20) {
            baseArray = parsed;
            resetAllAlgorithms();
        } else {
            alert("Ingresa números válidos separados por coma (máximo 20 elementos).");
        }
    });

    async function animateSwap(bars, i, j, algo) {
        bars[i].classList.add("comparing");
        bars[j].classList.add("comparing");
        await sleep(algo);
        let tempHeight = bars[i].style.height;
        let tempText = bars[i].innerText;
        bars[i].style.height = bars[j].style.height;
        bars[i].innerText = bars[j].innerText;
        bars[j].style.height = tempHeight;
        bars[j].innerText = tempText;
        await sleep(algo);
        bars[i].classList.remove("comparing");
        bars[j].classList.remove("comparing");
    }

    document.querySelectorAll('.btn-run').forEach(btn => {
        btn.addEventListener("click", async function() {
            const algo = this.getAttribute("data-algo");
            if(state[algo].running) return;
            renderArrayToDOM(`${algo}-array`, baseArray);
            state[algo].running = true;
            state[algo].paused = false;
            this.disabled = true;
            this.parentElement.querySelector('.btn-pause').disabled = false;
            this.parentElement.querySelector('.btn-resume').disabled = true;
            const bars = document.getElementById(`${algo}-array`).children;
            
            try {
                if (algo === 'shell') await runShellSort(bars, algo);
                if (algo === 'quick') await runQuickSort(bars, 0, bars.length - 1, algo);
                if (algo === 'merge') await runMergeSort(bars, 0, bars.length - 1, algo);
                if (state[algo].running) {
                    for(let i=0; i<bars.length; i++) bars[i].classList.add("sorted");
                }
            } catch (e) { console.error(e); }
            
            state[algo].running = false;
            this.disabled = false;
            this.parentElement.querySelector('.btn-pause').disabled = true;
            this.parentElement.querySelector('.btn-resume').disabled = true;
        });
    });

    document.querySelectorAll('.btn-pause').forEach(btn => {
        btn.addEventListener("click", function() {
            const algo = this.parentElement.parentElement.querySelector('.btn-run').getAttribute('data-algo');
            state[algo].paused = true;
            this.disabled = true;
            this.parentElement.querySelector('.btn-resume').disabled = false;
        });
    });

    document.querySelectorAll('.btn-resume').forEach(btn => {
        btn.addEventListener("click", function() {
            const algo = this.parentElement.parentElement.querySelector('.btn-run').getAttribute('data-algo');
            state[algo].paused = false;
            this.disabled = true;
            this.parentElement.querySelector('.btn-pause').disabled = false;
        });
    });

    async function runShellSort(bars, algo) {
        let n = bars.length;
        for (let gap = Math.floor(n/2); gap > 0; gap = Math.floor(gap/2)) {
            for (let i = gap; i < n; i++) {
                if(!state[algo].running) return;
                let tempHeight = bars[i].style.height;
                let tempText = bars[i].innerText;
                let tempVal = parseInt(bars[i].innerText);
                let j;
                for (j = i; j >= gap && parseInt(bars[j - gap].innerText) > tempVal; j -= gap) {
                    if(!state[algo].running) return;
                    bars[j].classList.add("comparing");
                    bars[j-gap].classList.add("comparing");
                    await sleep(algo);
                    bars[j].style.height = bars[j - gap].style.height;
                    bars[j].innerText = bars[j - gap].innerText;
                    bars[j].classList.remove("comparing");
                    bars[j-gap].classList.remove("comparing");
                }
                bars[j].style.height = tempHeight;
                bars[j].innerText = tempText;
            }
        }
    }

    async function runQuickSort(bars, low, high, algo) {
        if(!state[algo].running) return;
        if (low < high) {
            let pi = await partition(bars, low, high, algo);
            if(!state[algo].running) return;
            await runQuickSort(bars, low, pi - 1, algo);
            await runQuickSort(bars, pi + 1, high, algo);
        }
    }

    async function partition(bars, low, high, algo) {
        let pivotVal = parseInt(bars[high].innerText);
        bars[high].style.backgroundColor = "var(--secondary)"; 
        let i = low - 1;
        for (let j = low; j < high; j++) {
            if(!state[algo].running) return;
            bars[j].classList.add("comparing");
            await sleep(algo);
            if (parseInt(bars[j].innerText) < pivotVal) {
                i++;
                await animateSwap(bars, i, j, algo);
            }
            bars[j].classList.remove("comparing");
        }
        await animateSwap(bars, i + 1, high, algo);
        bars[high].style.backgroundColor = ""; 
        return i + 1;
    }

    async function runMergeSort(bars, l, r, algo) {
        if(!state[algo].running) return;
        if (l >= r) return;
        let m = l + Math.floor((r - l) / 2);
        await runMergeSort(bars, l, m, algo);
        await runMergeSort(bars, m + 1, r, algo);
        await merge(bars, l, m, r, algo);
    }

    async function merge(bars, l, m, r, algo) {
        if(!state[algo].running) return;
        let n1 = m - l + 1;
        let n2 = r - m;
        let leftArr = new Array(n1);
        let rightArr = new Array(n2);
        for (let i = 0; i < n1; i++) leftArr[i] = { val: parseInt(bars[l + i].innerText), height: bars[l + i].style.height };
        for (let j = 0; j < n2; j++) rightArr[j] = { val: parseInt(bars[m + 1 + j].innerText), height: bars[m + 1 + j].style.height };
        let i = 0, j = 0, k = l;
        while (i < n1 && j < n2) {
            if(!state[algo].running) return;
            bars[k].classList.add("comparing");
            await sleep(algo);
            if (leftArr[i].val <= rightArr[j].val) {
                bars[k].innerText = leftArr[i].val;
                bars[k].style.height = leftArr[i].height;
                i++;
            } else {
                bars[k].innerText = rightArr[j].val;
                bars[k].style.height = rightArr[j].height;
                j++;
            }
            bars[k].classList.remove("comparing");
            k++;
        }
        while (i < n1) {
            if(!state[algo].running) return;
            bars[k].classList.add("comparing");
            await sleep(algo);
            bars[k].innerText = leftArr[i].val;
            bars[k].style.height = leftArr[i].height;
            bars[k].classList.remove("comparing");
            i++; k++;
        }
        while (j < n2) {
            if(!state[algo].running) return;
            bars[k].classList.add("comparing");
            await sleep(algo);
            bars[k].innerText = rightArr[j].val;
            bars[k].style.height = rightArr[j].height;
            bars[k].classList.remove("comparing");
            j++; k++;
        }
    }

    // --- 3. JUEGO BÚSQUEDA BINARIA ---
    let bsTarget = 0, bsMin = 1, bsMax = 100, bsAttempts = 0;
    const bsMaxAttempts = 7;
    
    function initBSGame() {
        bsTarget = Math.floor(Math.random() * 100) + 1;
        bsMin = 1; bsMax = 100; bsAttempts = 0;
        document.getElementById("bs-input").value = "";
        document.getElementById("bs-input").disabled = false;
        document.getElementById("bs-btn-guess").disabled = false;
        updateBSUI("Estoy pensando un número entre 1 y 100. ¡Adivina!");
    }

    function updateBSUI(msg) {
        document.getElementById("bs-status").innerText = msg;
        document.getElementById("bs-min").innerText = bsMin;
        document.getElementById("bs-max").innerText = bsMax;
        document.getElementById("bs-attempts").innerText = `Intentos: ${bsAttempts} / ${bsMaxAttempts} (Max)`;
        
        let range = bsMax - bsMin + 1;
        let percent = (range / 100) * 100;
        let pBar = document.getElementById("bs-progress");
        pBar.style.width = `${Math.max(5, percent)}%`;
        if (percent < 20) pBar.classList.replace("bg-primary", "bg-warning");
        else pBar.classList.replace("bg-warning", "bg-primary");
    }

    document.getElementById("bs-btn-reset").addEventListener("click", initBSGame);
    document.getElementById("bs-btn-guess").addEventListener("click", handleBSGuess);
    document.getElementById("bs-input").addEventListener("keypress", (e) => { if(e.key === 'Enter') handleBSGuess(); });

    function handleBSGuess() {
        let guess = parseInt(document.getElementById("bs-input").value);
        if (isNaN(guess) || guess < 1 || guess > 100) return;
        
        bsAttempts++;
        if (guess === bsTarget) {
            updateBSUI(`¡Correcto! Era el ${bsTarget}. Lo lograste en ${bsAttempts} intentos.`);
            document.getElementById("bs-input").disabled = true;
            document.getElementById("bs-btn-guess").disabled = true;
        } else if (bsAttempts >= bsMaxAttempts) {
            updateBSUI(`¡Perdiste! El número era ${bsTarget}. Usa "Divide y Vencerás" la próxima vez.`);
            document.getElementById("bs-input").disabled = true;
            document.getElementById("bs-btn-guess").disabled = true;
        } else if (guess < bsTarget) {
            if(guess >= bsMin) bsMin = guess + 1;
            updateBSUI(`¡Es MAYOR que ${guess}! Sigue dividiendo el espacio.`);
        } else {
            if(guess <= bsMax) bsMax = guess - 1;
            updateBSUI(`¡Es MENOR que ${guess}! Sigue dividiendo el espacio.`);
        }
        document.getElementById("bs-input").value = "";
    }
    initBSGame();

    // --- 4. TORNEO MERGE SORT ---
    document.getElementById("btn-sim-tournament").addEventListener("click", async function() {
        this.disabled = true;
        const input = document.getElementById("tournament-teams").value;
        let teams = input.split(',').map(t => t.trim()).filter(t => t);
        
        if (teams.length < 2) {
            alert("Ingresa al menos 2 equipos.");
            this.disabled = false;
            return;
        }
        
        // Pad teams to nearest power of 2
        let p = 1;
        while(p < teams.length) p *= 2;
        while(teams.length < p) teams.push("BYE (Libre)");
        
        const container = document.getElementById("tournament-bracket");
        container.innerHTML = "";
        
        let currentRound = teams;
        let roundNum = 1;

        while(currentRound.length > 1) {
            // Draw current round
            let roundDiv = document.createElement("div");
            roundDiv.className = "tournament-round";
            
            let nextRound = [];
            for(let i=0; i<currentRound.length; i+=2) {
                let t1 = currentRound[i];
                let t2 = currentRound[i+1];
                
                let matchDiv = document.createElement("div");
                matchDiv.className = "tournament-match";
                matchDiv.innerHTML = `${t1} <br><span class="text-secondary small">vs</span><br> ${t2}`;
                roundDiv.appendChild(matchDiv);
                
                // Simulate winner
                let winner = (t1.includes("BYE")) ? t2 : (t2.includes("BYE")) ? t1 : (Math.random() > 0.5 ? t1 : t2);
                nextRound.push(winner);
            }
            container.appendChild(roundDiv);
            
            await sleep('tourney'); // delay based on speed slider
            
            currentRound = nextRound;
            roundNum++;
        }
        
        // Draw winner
        let roundDiv = document.createElement("div");
        roundDiv.className = "tournament-round";
        let matchDiv = document.createElement("div");
        matchDiv.className = "tournament-match tournament-winner";
        matchDiv.innerHTML = `🏆 CAMPEÓN:<br>${currentRound[0]}`;
        roundDiv.appendChild(matchDiv);
        container.appendChild(roundDiv);
        
        this.disabled = false;
    });

});
