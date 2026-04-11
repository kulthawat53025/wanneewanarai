document.addEventListener('DOMContentLoaded', () => {
    const calendarContainer = document.getElementById('calendar-container');
    const dateDisplay = document.getElementById('date-display');
    const wordInput = document.getElementById('wordInput');
    const confirmBtn = document.getElementById('confirmBtn');
    const colorPicker = document.getElementById('hiddenColorPicker');
    const visualSquare = document.getElementById('visual-square');
    const wordHistory = document.getElementById('word-history');

    let selectedColor = '#1a1a1a';
    const todayKey = new Date().toISOString().split('T')[0];

    const options = { weekday: 'long', month: 'long', day: 'numeric' };
    dateDisplay.innerText = new Date().toLocaleDateString('en-US', options);

    const savedData = JSON.parse(localStorage.getItem('habitData') || '{}');

    // Create Calendar
    for (let day = 1; day <= 31; day++) {
        for (let month = 0; month < 12; month++) {
            const square = document.createElement('div');
            square.className = 'day-square';
            const date = new Date(2026, month, day);
            if (date.getMonth() === month) {
                const key = date.toISOString().split('T')[0];
                if (savedData[key]) square.style.backgroundColor = savedData[key].color;
            } else {
                square.style.opacity = '0';
            }
            calendarContainer.appendChild(square);
        }
    }

    // Load History
    Object.values(savedData).forEach(entry => {
        if(entry.word) {
            const span = document.createElement('span');
            span.innerText = entry.word + " • ";
            wordHistory.appendChild(span);
        }
    });

    colorPicker.addEventListener('input', (e) => {
        selectedColor = e.target.value;
        visualSquare.style.backgroundColor = selectedColor;
    });

    confirmBtn.addEventListener('click', () => {
        const word = wordInput.value.trim();
        if (!word) return alert("Enter a word!");
        savedData[todayKey] = { word: word, color: selectedColor };
        localStorage.setItem('habitData', JSON.stringify(savedData));
        location.reload();
    });

    if (savedData[todayKey]) {
        updateUI(savedData[todayKey].word, savedData[todayKey].color);
    }

    function updateUI(word, color) {
        const logView = document.getElementById('log-view');
        const lockedView = document.getElementById('locked-view');
        const lockedWord = document.getElementById('locked-word');
        const lockedSquare = document.getElementById('locked-square');
        const lockedHex = document.getElementById('locked-hex');

        if (word) {
            logView.style.display = 'none';
            lockedView.style.display = 'flex';
            lockedWord.innerText = word;
            lockedSquare.style.backgroundColor = color;
            lockedHex.innerText = color;

            // --- MAXIMIZED FONT SCALING ---
            let len = word.length;
            if (len <= 4) {
                lockedWord.style.fontSize = "10rem"; // Massive for short words
            } else if (len <= 7) {
                lockedWord.style.fontSize = "7rem";
            } else if (len <= 12) {
                lockedWord.style.fontSize = "4.5rem";
            } else {
                lockedWord.style.fontSize = "3rem"; // Scale for long phrases
            }
        }
    }
});
