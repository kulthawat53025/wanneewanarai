document.addEventListener('DOMContentLoaded', () => {
    const calendarContainer = document.getElementById('calendar-container');
    const dateDisplay = document.getElementById('date-display');
    const wordInput = document.getElementById('wordInput');
    const confirmBtn = document.getElementById('confirmBtn');
    const colorPicker = document.getElementById('hiddenColorPicker');
    const visualSquare = document.getElementById('visual-square');
    const wordHistory = document.getElementById('word-history');

    // 1. Setup Date Key (This makes every day unique)
    const now = new Date();
    const todayKey = now.toISOString().split('T')[0];

    // 2. Initialize Date Display
    const options = { weekday: 'long', month: 'long', day: 'numeric' };
    dateDisplay.innerText = now.toLocaleDateString('en-US', options);

    // 3. Load Persistent Data
    let savedData = JSON.parse(localStorage.getItem('habitData') || '{}');

    // 4. Create Calendar (31 Days x 12 Months)
    function buildCalendar() {
        calendarContainer.innerHTML = ""; // Clear existing
        for (let day = 1; day <= 31; day++) {
            for (let month = 0; month < 12; month++) {
                const square = document.createElement('div');
                square.className = 'day-square';
                
                // Create actual date object for 2026
                const date = new Date(2026, month, day);
                
                // Only show square if it's a real date (e.g., skips Feb 30th)
                if (date.getMonth() === month) {
                    const key = date.toISOString().split('T')[0];
                    if (savedData[key]) {
                        square.style.backgroundColor = savedData[key].color;
                    }
                } else {
                    square.style.opacity = '0'; // Invisible spacer
                }
                calendarContainer.appendChild(square);
            }
        }
    }

    // 5. Load Word History (Bottom of page)
    function loadHistory() {
        wordHistory.innerHTML = "";
        // Sort keys so history stays in order
        Object.keys(savedData).sort().forEach(key => {
            if(savedData[key].word) {
                const span = document.createElement('span');
                span.innerText = savedData[key].word + " • ";
                wordHistory.appendChild(span);
            }
        });
    }

    // 6. Color Picker Interaction
    let selectedColor = '#1a1a1a';
    colorPicker.addEventListener('input', (e) => {
        selectedColor = e.target.value;
        visualSquare.style.backgroundColor = selectedColor;
        visualSquare.style.border = 'none';
    });

    // 7. Save Logic
    confirmBtn.addEventListener('click', () => {
        const word = wordInput.value.trim();
        if (!word) return alert("Please enter a word for today.");

        savedData[todayKey] = { word: word, color: selectedColor };
        localStorage.setItem('habitData', JSON.stringify(savedData));
        location.reload(); // Refresh to lock state
    });

    // 8. UI Switching Logic
    if (savedData[todayKey]) {
        showLockedView(savedData[todayKey].word, savedData[todayKey].color);
    } else {
        showLogView();
    }

    function showLogView() {
        document.getElementById('log-view').style.display = 'flex';
        document.getElementById('locked-view').style.display = 'none';
    }

    function showLockedView(word, color) {
        const logView = document.getElementById('log-view');
        const lockedView = document.getElementById('locked-view');
        const lockedWord = document.getElementById('locked-word');
        const lockedSquare = document.getElementById('locked-square');
        const lockedHex = document.getElementById('locked-hex');

        logView.style.display = 'none';
        lockedView.style.display = 'flex';
        lockedWord.innerText = word;
        lockedSquare.style.backgroundColor = color;
        lockedHex.innerText = color;

        // Dynamic Font Scaling for Thai/English
        let len = word.length;
        if (len <= 4) {
            lockedWord.style.fontSize = "10rem";
        } else if (len <= 7) {
            lockedWord.style.fontSize = "7.5rem";
        } else if (len <= 12) {
            lockedWord.style.fontSize = "4.5rem";
        } else {
            lockedWord.style.fontSize = "3rem";
        }

        // Add "Edit Today" Button
        if (!document.getElementById('edit-today-btn')) {
            const editBtn = document.createElement('button');
            editBtn.id = 'edit-today-btn';
            editBtn.innerText = "EDIT TODAY";
            editBtn.style.cssText = "margin-top:20px; background:none; border:1px solid #444; color:#888; padding:10px; border-radius:8px; cursor:pointer; font-size:0.7rem; font-weight:bold; width: 100px;";
            
            editBtn.onclick = () => {
                if(confirm("Change today's color and word?")) {
                    delete savedData[todayKey];
                    localStorage.setItem('habitData', JSON.stringify(savedData));
                    location.reload();
                }
            };
            lockedView.appendChild(editBtn);
        }
    }

    // Initialize the calendar and history
    buildCalendar();
    loadHistory();
});
