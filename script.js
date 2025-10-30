// BeProductive - Enhanced Script (© 2025 Krishna Sharma)
document.addEventListener('DOMContentLoaded', function() {
    // Sign-In Simulation
    let currentUser = JSON.parse(localStorage.getItem('user')) || null;
    let isPremium = localStorage.getItem('isPremium') === 'true';
    const MAX_FREE_ITEMS = 5;
    const MAX_FREE_JOURNAL = 7;

    // PWA Install Prompt (Professional Upgrade)
    let deferredPrompt;
    const installPrompt = document.createElement('div');
    installPrompt.id = 'installPrompt';
    installPrompt.innerHTML = `
        <i class="fas fa-download"></i> Install BeProductive on your device!
        <button id="installApp">Install</button>
        <button onclick="this.parentElement.style.display='none'" style="background:none; border:none; color:white; font-size:1.2em;">×</button>
    `;
    document.body.appendChild(installPrompt);

    window.addEventListener('beforeinstallprompt', (e) => {
        e.preventDefault();
        deferredPrompt = e;
        installPrompt.style.display = 'flex';
    });

    document.getElementById('installApp')?.addEventListener('click', async () => {
        if (!deferredPrompt) return;
        deferredPrompt.prompt();
        const { outcome } = await deferredPrompt.userChoice;
        if (outcome === 'accepted') installPrompt.style.display = 'none';
        deferredPrompt = null;
    });

    // Service Worker (Offline Support)
    if ('serviceWorker' in navigator) {
        navigator.serviceWorker.register('/sw.js').catch(console.error);
    }

    // Safe DOM Query Helper
    function getElement(id) {
        const el = document.getElementById(id);
        if (!el) console.warn(`Element #${id} not found`);
        return el;
    }

    function updateAuthStatus() {
        const loginBtn = getElement('loginBtn');
        const logoutBtn = getElement('logoutBtn');
        const upgradeBtn = getElement('upgradeBtn');
        const userEmail = getElement('userEmail');
        if (!loginBtn || !logoutBtn || !upgradeBtn || !userEmail) return;

        if (currentUser) {
            loginBtn.style.display = 'none';
            logoutBtn.style.display = 'inline';
            userEmail.textContent = `Hi, ${currentUser.email}`;
            upgradeBtn.style.display = isPremium ? 'none' : 'inline';
            if (isPremium) unlockPremium();
        } else {
            loginBtn.style.display = 'inline';
            logoutBtn.style.display = 'none';
            upgradeBtn.style.display = 'none';
            userEmail.textContent = '';
        }
    }

    window.signIn = function() {
        const email = getElement('emailInput')?.value.trim();
        const password = getElement('passwordInput')?.value;
        if (!email || !password) return alert('Enter email and password!');
        currentUser = { email };
        localStorage.setItem('user', JSON.stringify(currentUser));
        closeLoginModal();
        updateAuthStatus();
        alert('Signed in successfully!');
    };

    window.logout = function() {
        currentUser = null;
        localStorage.removeItem('user');
        isPremium = false;
        localStorage.setItem('isPremium', 'false');
        updateAuthStatus();
        document.querySelectorAll('.premium-gated').forEach(el => el.classList.remove('premium-unlocked'));
        alert('Logged out.');
    };

    window.togglePremium = function() {
        isPremium = !isPremium;
        localStorage.setItem('isPremium', isPremium);
        updateAuthStatus();
        if (isPremium) unlockPremium();
        alert(isPremium ? 'Premium enabled (demo)!' : 'Premium disabled.');
    };

    function unlockPremium() {
        document.querySelectorAll('.premium-gated').forEach(el => el.classList.add('premium-unlocked'));
        const searchBtn = document.querySelector('#journal-section button[onclick="showJournalSearch()"]');
        if (searchBtn) searchBtn.style.display = 'inline';
        updateDashboard();
        initJournal();
    }

    // Modal Controls
    window.showLoginModal = function() { getElement('loginModal').style.display = 'flex'; };
    window.closeLoginModal = function() { getElement('loginModal').style.display = 'none'; };
    window.showQuickCapture = function() { getElement('quickCaptureBtn').onclick = () => getElement('quickCaptureModal').style.display = 'flex'; getElement('quickCaptureModal').style.display = 'flex'; };
    window.closeQuickCapture = function() { getElement('quickCaptureModal').style.display = 'none'; };
    window.showSettings = function() { getElement('settingsModal').style.display = 'flex'; };
    window.closeSettings = function() { getElement('settingsModal').style.display = 'none'; };
    window.showJournalSearch = function() { getElement('journalSearchModal').style.display = 'flex'; };
    window.closeJournalSearch = function() { getElement('journalSearchModal').style.display = 'none'; };

    // Themes
    window.applyTheme = function() {
        const theme = getElement('themeSelect')?.value;
        if (theme) {
            document.body.className = theme;
            localStorage.setItem('theme', theme);
            closeSettings();
        }
    };

    // Quick-Capture
    window.addToTasks = function() {
        const input = getElement('quickCaptureInput')?.value.trim();
        if (!input) return alert('Enter something!');
        if (!isPremium && getElement('myUL')?.children.length >= MAX_FREE_ITEMS) {
            getElement('todoPremiumLock').style.display = 'block';
            return alert('Upgrade to Premium for unlimited tasks!');
        }
        newElement(input);
        closeQuickCapture();
    };

    window.addToNotes = function() {
        const input = getElement('quickCaptureInput')?.value.trim();
        if (!input) return alert('Enter something!');
        const notes = getElement('notes');
        if (notes) {
            notes.value += (notes.value ? '\n' : '') + input;
            saveNotes();
        }
        closeQuickCapture();
    };

    // Dashboard
    let taskHistory = JSON.parse(localStorage.getItem('taskHistory')) || [];
    let habitHistory = JSON.parse(localStorage.getItem('habitHistory')) || [];

    window.updateDashboard = function() {
        if (!isPremium) return;
        const canvas = getElement('productivityChart');
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        canvas.style.display = 'block';
        canvas.width = 300;
        canvas.height = 200;

        const today = new Date();
        const week = Array(7).fill(0).map((_, i) => {
            const date = new Date(today);
            date.setDate(today.getDate() - i);
            return date.toDateString();
        }).reverse();
        
        const taskCounts = week.map(date => (taskHistory.find(h => h.date === date) || { completed: 0 }).completed);
        const habitCounts = week.map(date => (habitHistory.find(h => h.date === date) || { completed: 0 }).completed);

        ctx.clearRect(0, 0, canvas.width, canvas.height);
        const barWidth = 30;
        const spacing = 10;
        const maxHeight = 150;
        const maxCount = Math.max(...taskCounts, ...habitCounts, 10) || 10;

        // Grid
        ctx.strokeStyle = '#ddd';
        ctx.beginPath();
        for (let y = 0; y <= maxHeight; y += 30) {
            ctx.moveTo(0, y);
            ctx.lineTo(canvas.width, y);
        }
        ctx.stroke();

        // Bars
        for (let i = 0; i < week.length; i++) {
            const x = i * (barWidth * 2 + spacing) + 20;
            // Tasks
            ctx.fillStyle = '#00796b';
            const taskHeight = (taskCounts[i] / maxCount) * maxHeight;
            ctx.fillRect(x, maxHeight - taskHeight, barWidth, taskHeight);
            // Habits
            ctx.fillStyle = '#004d40';
            const habitHeight = (habitCounts[i] / maxCount) * maxHeight;
            ctx.fillRect(x + barWidth, maxHeight - habitHeight, barWidth, habitHeight);
            // Labels
            ctx.fillStyle = '#333';
            ctx.font = '10px Roboto';
            ctx.fillText(week[i].slice(0, 3), x, maxHeight + 20);
        }
    };

    // To-Do List
    function initTodo() {
        const ul = getElement('myUL');
        if (!ul) return;
        const tasks = JSON.parse(localStorage.getItem('tasks')) || [];
        if (!isPremium && tasks.length > MAX_FREE_ITEMS) {
            tasks.length = MAX_FREE_ITEMS;
            localStorage.setItem('tasks', JSON.stringify(tasks));
            getElement('todoPremiumLock').style.display = 'block';
        }
        ul.innerHTML = '';
        tasks.forEach(task => {
            const li = createListItem(task.text, task.checked);
            if (li) ul.appendChild(li);
        });
    }

    function createListItem(text, checked = false) {
        const li = document.createElement('li');
        li.appendChild(document.createTextNode(text));
        if (checked) li.classList.add('checked');
        const span = document.createElement('span');
        span.className = 'close';
        span.appendChild(document.createTextNode('×'));
        span.onclick = () => {
            li.remove();
            saveTasks();
            updateTaskHistory();
        };
        li.appendChild(span);
        li.onclick = (e) => {
            if (e.target !== span) {
                li.classList.toggle('checked');
                saveTasks();
                updateTaskHistory();
            }
        };
        return li;
    }

    window.newElement = function(text = getElement('myInput')?.value) {
        if (!text) return alert('Write something!');
        if (!isPremium && getElement('myUL')?.children.length >= MAX_FREE_ITEMS) {
            getElement('todoPremiumLock').style.display = 'block';
            return alert('Upgrade to Premium for unlimited tasks!');
        }
        const li = createListItem(text);
        const ul = getElement('myUL');
        if (ul) ul.appendChild(li);
        getElement('myInput').value = '';
        saveTasks();
        updateTaskHistory();
    };

    function saveTasks() {
        const ul = getElement('myUL');
        if (!ul) return;
        const tasks = Array.from(ul.querySelectorAll('li')).map(li => ({
            text: li.firstChild.textContent,
            checked: li.classList.contains('checked')
        }));
        localStorage.setItem('tasks', JSON.stringify(tasks));
    }

    function updateTaskHistory() {
        const today = new Date().toDateString();
        const completed = getElement('myUL')?.querySelectorAll('li.checked').length || 0;
        taskHistory = taskHistory.filter(h => h.date !== today);
        taskHistory.push({ date: today, completed });
        localStorage.setItem('taskHistory', JSON.stringify(taskHistory));
        if (isPremium) updateDashboard();
    }

    // Habits
    let habits = JSON.parse(localStorage.getItem('habits')) || [
        { name: 'Drink water', checked: false },
        { name: 'Exercise 30 mins', checked: false },
        { name: 'Read 10 pages', checked: false },
        { name: 'Meditate', checked: false },
        { name: 'Early bed', checked: false }
    ];

    function initHabits() {
        const today = new Date().toDateString();
        if (localStorage.getItem('habitDate') !== today) resetHabits();
        else habits = JSON.parse(localStorage.getItem('habits')) || [];
        if (!isPremium && habits.length > MAX_FREE_ITEMS) {
            habits.length = MAX_FREE_ITEMS;
            localStorage.setItem('habits', JSON.stringify(habits));
            getElement('habitPremiumLock').style.display = 'block';
        }
        renderHabits();
        updateProgress();
    }

    function renderHabits() {
        const ul = getElement('habitList');
        if (!ul) return;
        ul.innerHTML = '';
        if (habits.length === 0) {
            const li = document.createElement('li');
            li.textContent = 'No habits yet. Add some!';
            ul.appendChild(li);
            return;
        }
        habits.forEach((habit, index) => {
            const li = document.createElement('li');
            const checkbox = document.createElement('input');
            checkbox.type = 'checkbox';
            checkbox.checked = habit.checked;
            checkbox.onchange = () => {
                habits[index].checked = checkbox.checked;
                saveHabits();
                updateProgress();
                updateHabitHistory();
            };
            const label = document.createElement('label');
            label.textContent = habit.name;
            const span = document.createElement('span');
            span.className = 'close';
            span.textContent = '×';
            span.onclick = () => {
                habits.splice(index, 1);
                saveHabits();
                renderHabits();
                updateProgress();
                updateHabitHistory();
            };
            li.appendChild(checkbox);
            li.appendChild(label);
            li.appendChild(span);
            ul.appendChild(li);
        });
    }

    window.addHabit = function() {
        const input = getElement('habitInput');
        if (!input || !input.value) return alert('Enter a habit!');
        if (!isPremium && habits.length >= MAX_FREE_ITEMS) {
            getElement('habitPremiumLock').style.display = 'block';
            return alert('Upgrade to Premium for unlimited habits!');
        }
        habits.push({ name: input.value, checked: false });
        input.value = '';
        saveHabits();
        renderHabits();
        updateProgress();
        updateHabitHistory();
    };

    function updateProgress() {
        const checkedCount = habits.filter(h => h.checked).length;
        const percent = habits.length ? (checkedCount / habits.length) * 100 : 0;
        getElement('progress').style.width = `${percent}%`;
        getElement('progressText').textContent = `Progress: ${Math.round(percent)}%`;
    }

    window.resetHabits = function() {
        habits.forEach(h => h.checked = false);
        localStorage.setItem('habitDate', new Date().toDateString());
        saveHabits();
        renderHabits();
        updateProgress();
        updateHabitHistory();
    };

    function saveHabits() {
        localStorage.setItem('habits', JSON.stringify(habits));
    }

    function updateHabitHistory() {
        const today = new Date().toDateString();
        const completed = habits.filter(h => h.checked).length;
        habitHistory = habitHistory.filter(h => h.date !== today);
        habitHistory.push({ date: today, completed });
        localStorage.setItem('habitHistory', JSON.stringify(habitHistory));
        if (isPremium) updateDashboard();
    }

    // Pomodoro Timer (Fixed - Moved Queries Inside DOM)
    let timerInterval;
    let minutes = 25;
    let seconds = 0;
    let isPaused = true;
    let enteredTime = 25;

    function getTimerElements() {
        return {
            timer: getElement('timer'),
            pauseResumeBtn: getElement('pauseResumeBtn')
        };
    }

    function startTimer() {
        if (!timerInterval) timerInterval = setInterval(updateTimer, 1000);
    }

    function updateTimer() {
        const elements = getTimerElements();
        if (!elements.timer) return;
        if (!isPaused) {
            if (seconds === 0 && minutes === 0) {
                clearInterval(timerInterval);
                timerInterval = null;
                alert('Time\'s up! Take a break.');
                if (elements.pauseResumeBtn) elements.pauseResumeBtn.textContent = 'Start';
                isPaused = true;
                return;
            }
            if (seconds === 0) {
                seconds = 59;
                minutes--;
            } else seconds--;
            elements.timer.textContent = formatTime(minutes, seconds);
        }
    }

    function formatTime(min, sec) {
        return `${String(min).padStart(2, '0')}:${String(sec).padStart(2, '0')}`;
    }

    window.togglePauseResume = function() {
        const elements = getTimerElements();
        if (!elements.pauseResumeBtn) return;
        isPaused = !isPaused;
        elements.pauseResumeBtn.textContent = isPaused ? 'Resume' : 'Pause';
        if (!isPaused) startTimer();
        else {
            clearInterval(timerInterval);
            timerInterval = null;
        }
    };

    window.restartTimer = function() {
        clearInterval(timerInterval);
        timerInterval = null;
        minutes = enteredTime;
        seconds = 0;
        const elements = getTimerElements();
        if (elements.timer) elements.timer.textContent = formatTime(minutes, seconds);
        isPaused = true;
        if (elements.pauseResumeBtn) elements.pauseResumeBtn.textContent = 'Start';
    };

    window.chooseTime = function() {
        const newTime = prompt('Enter time in minutes:');
        if (!isNaN(newTime) && newTime > 0) {
            enteredTime = parseInt(newTime);
            restartTimer();
        } else alert('Invalid input!');
    };

    // Notes
    function initNotes() {
        const notes = getElement('notes');
        if (notes) notes.value = localStorage.getItem('notes') || '';
    }

    window.saveNotes = function() {
        const notes = getElement('notes');
        if (notes) localStorage.setItem('notes', notes.value);
        alert('Notes saved!');
    };

    window.clearNotes = function() {
        const notes = getElement('notes');
        if (notes) notes.value = '';
        localStorage.removeItem('notes');
    };

    // Quotes
    const quotes = [
        "The secret of getting ahead is getting started. - Mark Twain",
        "You miss 100% of the shots you don't take. - Wayne Gretzky",
        "The only way to do great work is to love what you do. - Steve Jobs",
        "Don't watch the clock; do what it does. Keep going. - Sam Levenson",
        "Success is not final, failure is not fatal: It is the courage to continue that counts. - Winston Churchill"
    ];
    window.getRandomQuote = function() {
        const quoteEl = getElement('quote');
        if (quoteEl) quoteEl.textContent = quotes[Math.floor(Math.random() * quotes.length)];
    };

    // Goals
    function initGoals() {
        const ul = getElement('goalList');
        if (!ul) return;
        const goals = JSON.parse(localStorage.getItem('goals')) || [];
        ul.innerHTML = '';
        goals.forEach(goal => {
            const li = createGoalItem(goal.text, goal.checked);
            if (li) ul.appendChild(li);
        });
    }

    function createGoalItem(text, checked = false) {
        const li = document.createElement('li');
        const checkbox = document.createElement('input');
        checkbox.type = 'checkbox';
        checkbox.checked = checked;
        checkbox.onchange = saveGoals;
        li.appendChild(checkbox);
        li.appendChild(document.createTextNode(text));
        const span = document.createElement('span');
        span.className = 'close';
        span.appendChild(document.createTextNode('×'));
        span.onclick = () => {
            li.remove();
            saveGoals();
        };
        li.appendChild(span);
        return li;
    }

    window.addGoal = function() {
        const input = getElement('goalInput');
        if (!input || !input.value) return alert('Write a goal!');
        const li = createGoalItem(input.value);
        const ul = getElement('goalList');
        if (ul) ul.appendChild(li);
        input.value = '';
        saveGoals();
    };

    function saveGoals() {
        const ul = getElement('goalList');
        if (!ul) return;
        const goals = Array.from(ul.querySelectorAll('li')).map(li => ({
            text: li.childNodes[1]?.textContent || '',
            checked: li.firstChild?.checked || false
        })).filter(g => g.text);
        localStorage.setItem('goals', JSON.stringify(goals));
    }

    // Journal
    let journalEntries = JSON.parse(localStorage.getItem('journalEntries')) || [];

    function initJournal() {
        renderJournal();
        if (!isPremium && journalEntries.length > MAX_FREE_JOURNAL) {
            journalEntries.length = MAX_FREE_JOURNAL;
            localStorage.setItem('journalEntries', JSON.stringify(journalEntries));
            getElement('journalPremiumLock').style.display = 'block';
        }
    }

    function renderJournal() {
        const container = getElement('journalEntries');
        if (!container) return;
        container.innerHTML = '';
        const displayEntries = isPremium ? journalEntries : journalEntries.slice(-MAX_FREE_JOURNAL);
        displayEntries.reverse().forEach(entry => {
            const div = document.createElement('div');
            div.className = 'journal-entry';
            div.innerHTML = `<h4>${entry.date}</h4><p>${entry.text}</p>`;
            container.appendChild(div);
        });
    }

    window.saveJournal = function() {
        const input = getElement('journalInput');
        if (!input || !input.value.trim()) return alert('Write a reflection!');
        if (!isPremium && journalEntries.length >= MAX_FREE_JOURNAL) {
            getElement('journalPremiumLock').style.display = 'block';
            return alert('Upgrade to Premium for unlimited journal entries!');
        }
        const today = new Date().toDateString();
        journalEntries = journalEntries.filter(e => e.date !== today);
        journalEntries.push({ date: today, text: input.value.trim() });
        localStorage.setItem('journalEntries', JSON.stringify(journalEntries));
        input.value = '';
        renderJournal();
        alert('Journal saved!');
    };

    window.searchJournal = function() {
        const query = getElement('journalSearchInput')?.value.toLowerCase().trim();
        if (!query) return alert('Enter a search term!');
        const results = getElement('searchResults');
        if (!results) return;
        results.innerHTML = '';
        const matches = journalEntries.filter(entry => entry.text.toLowerCase().includes(query));
        if (matches.length === 0) {
            results.innerHTML = '<p>No matches found.</p>';
            return;
        }
        matches.forEach(entry => {
            const div = document.createElement('div');
            div.className = 'journal-entry';
            div.innerHTML = `<h4>${entry.date}</h4><p>${entry.text}</p>`;
            results.appendChild(div);
        });
    };

    // Initialize Everything
    const savedTheme = localStorage.getItem('theme') || 'light';
    document.body.className = savedTheme;
    updateAuthStatus();
    initTodo();
    initNotes();
    initHabits();
    getRandomQuote();
    initGoals();
    initJournal();

    // Expose Functions
    window.newElement = newElement;
    window.togglePauseResume = togglePauseResume;
    window.restartTimer = restartTimer;
    window.chooseTime = chooseTime;
    window.saveNotes = saveNotes;
    window.clearNotes = clearNotes;
    window.addHabit = addHabit;
    window.resetHabits = resetHabits;
    window.getRandomQuote = getRandomQuote;
    window.addGoal = addGoal;
    window.showLoginModal = showLoginModal;
    window.closeLoginModal = closeLoginModal;
    window.signIn = signIn;
    window.logout = logout;
    window.togglePremium = togglePremium;
    window.showQuickCapture = showQuickCapture;
    window.closeQuickCapture = closeQuickCapture;
    window.addToTasks = addToTasks;
    window.addToNotes = addToNotes;
    window.showSettings = showSettings;
    window.closeSettings = closeSettings;
    window.applyTheme = applyTheme;
    window.updateDashboard = updateDashboard;
    window.saveJournal = saveJournal;
    window.showJournalSearch = showJournalSearch;
    window.closeJournalSearch = closeJournalSearch;
    window.searchJournal = searchJournal;
});