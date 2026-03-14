// ===== DATA STORAGE =====
let currentDate = new Date();
let scheduleClasses = [];
let todos = [];
let grades = [];
let notes = [];
let assignments = [];
let quizzes = [];
let currentTodoFilter = 'all';
let currentAssignmentFilter = 'all';
let currentQuizFilter = 'all';
let timerInterval = null;
let timeRemaining = 1500; // 25 minutes in seconds
let isRunning = false;
let isWorkTime = true;
let pomodoroCount = 0;

// ===== INITIALIZE APP =====
document.addEventListener('DOMContentLoaded', () => {
    loadDataFromLocalStorage();
    initializePage();
    setupEventListeners();
    checkThemePreference();
});

function initializePage() {
    updateTodayDate();
    renderSchedule();
    renderTodos();
    renderCalendar();
    renderGrades();
    renderNotes();
    renderAssignments();
    renderQuizzes();
    updateDashboard();
    setInterval(updateTodayDate, 60000); // Update every minute
}

function setupEventListeners() {
    document.getElementById('darkModeToggle').addEventListener('change', toggleDarkMode);
    document.getElementById('notificationsToggle').addEventListener('change', toggleNotifications);
}

function checkThemePreference() {
    if (localStorage.getItem('darkMode') === 'true') {
        document.body.classList.add('dark-mode');
        document.getElementById('darkModeToggle').checked = true;
    }
}

// ===== THEME & UI =====
function toggleTheme() {
    document.body.classList.toggle('dark-mode');
    localStorage.setItem('darkMode', document.body.classList.contains('dark-mode'));
    const isDark = document.body.classList.contains('dark-mode');
    document.querySelector('.theme-toggle').textContent = isDark ? '☀️ Light Mode' : '🌙 Dark Mode';
}

function toggleDarkMode() {
    toggleTheme();
}

function toggleNotifications() {
    const enabled = document.getElementById('notificationsToggle').checked;
    localStorage.setItem('notificationsEnabled', enabled);
}

function updateTodayDate() {
    const today = new Date();
    const options = { weekday: 'long', month: 'short', day: 'numeric' };
    const dateStr = today.toLocaleDateString('en-US', options);
    const timeStr = today.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
    document.getElementById('todayDate').textContent = `${dateStr} at ${timeStr}`;
}

// ===== SECTION NAVIGATION =====
function showSection(sectionId) {
    document.querySelectorAll('section').forEach(section => {
        section.classList.remove('active');
    });

    document.querySelectorAll('.nav-link').forEach(link => {
        link.classList.remove('active');
    });

    document.getElementById(sectionId).classList.add('active');
    event.target.classList.add('active');

    const titles = {
        'dashboard': 'Dashboard',
        'schedule': 'Class Schedule',
        'calendar': 'Calendar',
        'todo': 'To-Do List',
        'assignments': 'Assignments & Deadlines',
        'quizzes': 'Quizzes & Exams',
        'grades': 'Grade Tracker',
        'notes': 'Study Notes',
        'pomodoro': 'Pomodoro Timer',
        'settings': 'Settings & Preferences'
    };

    document.getElementById('pageTitle').textContent = titles[sectionId] || 'AcademicHub Pro';
    document.getElementById('pageSubtitle').textContent = new Date().toLocaleDateString();
}

// ===== MODAL FUNCTIONS =====
function showAddScheduleModal() {
    document.getElementById('addScheduleModal').classList.add('show');
}

function showAddTodoModal() {
    document.getElementById('addTodoModal').classList.add('show');
}

function showAddAssignmentModal() {
    document.getElementById('addAssignmentModal').classList.add('show');
}

function showAddQuizModal() {
    document.getElementById('addQuizModal').classList.add('show');
}

function showAddGradeModal() {
    document.getElementById('addGradeModal').classList.add('show');
}

function showAddNoteModal() {
    document.getElementById('addNoteModal').classList.add('show');
}

function closeModal(modalId) {
    document.getElementById(modalId).classList.remove('show');
}

window.onclick = function(event) {
    if (event.target.classList.contains('modal')) {
        event.target.classList.remove('show');
    }
};

// ===== CLASS SCHEDULE FUNCTIONS =====
function addScheduleClass(event) {
    event.preventDefault();

    const startTime = document.getElementById('classStartTime').value;
    const endTime = document.getElementById('classEndTime').value;

    // Validate time is between 7 AM and 4 PM
    const [startHour] = startTime.split(':').map(Number);
    const [endHour] = endTime.split(':').map(Number);

    if (startHour < 7 || endHour > 16) {
        alert('⚠️ Classes must be between 7:00 AM and 4:00 PM');
        return;
    }

    const classData = {
        id: Date.now(),
        name: document.getElementById('className').value,
        instructor: document.getElementById('classInstructor').value,
        room: document.getElementById('classRoom').value,
        day: document.getElementById('classDay').value,
        startTime: startTime,
        endTime: endTime,
        color: document.getElementById('classColor').value
    };

    scheduleClasses.push(classData);
    saveToLocalStorage();
    renderSchedule();
    updateDashboard();
    closeModal('addScheduleModal');
    document.querySelector('#addScheduleModal form').reset();
    showNotification(`✅ Class "${classData.name}" added!`);
}

function renderSchedule() {
    const grid = document.getElementById('scheduleView');
    grid.innerHTML = '';

    const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];
    const times = generateTimeSlots();

    // Header
    grid.innerHTML += '<div class="time-slot" style="grid-column: 1; font-size: 12px;">Time</div>';
    days.forEach(day => {
        grid.innerHTML += `<div class="day-header">${day}</div>`;
    });

    // Time slots
    times.forEach(time => {
        grid.innerHTML += `<div class="time-slot">${time}</div>`;

        days.forEach(day => {
            const classesInSlot = scheduleClasses.filter(c => 
                c.day === day && isTimeOverlap(time, c.startTime, c.endTime)
            );

            if (classesInSlot.length > 0) {
                const classItem = classesInSlot[0];
                grid.innerHTML += `
                    <div class="class-slot" style="background-color: ${classItem.color};" 
                         title="Instructor: ${classItem.instructor}\nRoom: ${classItem.room}">
                        <div>${classItem.name}</div>
                        <div class="class-slot-info">${classItem.startTime} - ${classItem.endTime}</div>
                        <button class="class-slot-delete" onclick="deleteScheduleClass(${classItem.id})">✕</button>
                    </div>
                `;
            } else {
                grid.innerHTML += '<div class="empty-slot"></div>';
            }
        });
    });
}

function generateTimeSlots() {
    const slots = [];
    for (let i = 7; i < 16; i++) {
        slots.push(`${String(i).padStart(2, '0')}:00`);
        slots.push(`${String(i).padStart(2, '0')}:30`);
    }
    slots.push('16:00');
    return slots;
}

function isTimeOverlap(slotTime, startTime, endTime) {
    const [slotHour, slotMin] = slotTime.split(':').map(Number);
    const slotTotal = slotHour * 60 + slotMin;

    const [startHour, startMin] = startTime.split(':').map(Number);
    const startTotal = startHour * 60 + startMin;

    const [endHour, endMin] = endTime.split(':').map(Number);
    const endTotal = endHour * 60 + endMin;

    return slotTotal >= startTotal && slotTotal < endTotal;
}

function deleteScheduleClass(id) {
    if (confirm('Delete this class?')) {
        scheduleClasses = scheduleClasses.filter(c => c.id !== id);
        saveToLocalStorage();
        renderSchedule();
        updateDashboard();
        showNotification('✅ Class deleted');
    }
}

// ===== CALENDAR FUNCTIONS =====
function renderCalendar() {
    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();

    document.getElementById('currentMonth').textContent = 
        new Date(year, month).toLocaleDateString('en-US', { month: 'long', year: 'numeric' });

    const calendar = document.getElementById('calendarView');
    calendar.innerHTML = '';

    // Day headers
    const dayHeaders = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const headerDiv = document.createElement('div');
    headerDiv.className = 'calendar-header';
    dayHeaders.forEach(day => {
        const dayEl = document.createElement('div');
        dayEl.className = 'calendar-day-header';
        dayEl.textContent = day;
        headerDiv.appendChild(dayEl);
    });
    calendar.appendChild(headerDiv);

    // Dates
    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const daysInPrevMonth = new Date(year, month, 0).getDate();

    const daysDiv = document.createElement('div');
    daysDiv.className = 'calendar-days';

    // Previous month
    for (let i = firstDay - 1; i >= 0; i--) {
        const dateEl = document.createElement('div');
        dateEl.className = 'calendar-date other-month';
        dateEl.textContent = daysInPrevMonth - i;
        daysDiv.appendChild(dateEl);
    }

    // Current month
    const today = new Date();
    for (let day = 1; day <= daysInMonth; day++) {
        const dateEl = document.createElement('div');
        dateEl.className = 'calendar-date';

        if (day === today.getDate() && month === today.getMonth() && year === today.getFullYear()) {
            dateEl.classList.add('today');
        }

        const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
        
        // Check for events
        const hasTasks = todos.some(t => t.dueDate === dateStr);
        const hasAssignments = assignments.some(a => a.dueDate === dateStr);
        const hasQuizzes = quizzes.some(q => q.date === dateStr);

        if (hasTasks || hasAssignments || hasQuizzes) {
            dateEl.classList.add('has-event');
            if (hasAssignments) dateEl.classList.add('has-deadline');
            if (hasQuizzes) dateEl.classList.add('has-quiz');
        }

        dateEl.textContent = day;
        dateEl.onclick = () => showDateEvents(dateStr);
        daysDiv.appendChild(dateEl);
    }

    // Next month
    const totalCells = firstDay + daysInMonth;
    const remainingCells = totalCells % 7 === 0 ? 0 : 7 - (totalCells % 7);
    for (let i = 1; i <= remainingCells; i++) {
        const dateEl = document.createElement('div');
        dateEl.className = 'calendar-date other-month';
        dateEl.textContent = i;
        daysDiv.appendChild(dateEl);
    }

    calendar.appendChild(daysDiv);
    showDateEvents(new Date().toISOString().split('T')[0]);
}

function showDateEvents(dateStr) {
    const date = new Date(dateStr + 'T00:00:00');
    const dateTitle = date.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });
    document.getElementById('selectedDateTitle').textContent = dateTitle;

    const eventsDiv = document.getElementById('selectedDateEvents');
    eventsDiv.innerHTML = '';

    // Tasks
    const dayTasks = todos.filter(t => t.dueDate === dateStr);
    dayTasks.forEach(task => {
        const eventEl = document.createElement('div');
        eventEl.className = 'date-event-item task';
        eventEl.innerHTML = `
            <div class="date-event-title">📝 ${task.title}</div>
            <div style="font-size: 11px;">Subject: ${task.subject}</div>
            ${task.dueTime ? `<div style="font-size: 11px;">Time: ${task.dueTime}</div>` : ''}
        `;
        eventsDiv.appendChild(eventEl);
    });

    // Assignments
    const dayAssignments = assignments.filter(a => a.dueDate === dateStr);
    dayAssignments.forEach(assignment => {
        const eventEl = document.createElement('div');
        eventEl.className = 'date-event-item assignment';
        eventEl.innerHTML = `
            <div class="date-event-title">📋 ${assignment.title}</div>
            <div style="font-size: 11px;">Course: ${assignment.course}</div>
            <div style="font-size: 11px;">Status: ${assignment.status}</div>
        `;
        eventsDiv.appendChild(eventEl);
    });

    // Quizzes
    const dayQuizzes = quizzes.filter(q => q.date === dateStr);
    dayQuizzes.forEach(quiz => {
        const eventEl = document.createElement('div');
        eventEl.className = 'date-event-item quiz';
        eventEl.innerHTML = `
            <div class="date-event-title">❓ ${quiz.title}</div>
            <div style="font-size: 11px;">Course: ${quiz.course}</div>
            ${quiz.time ? `<div style="font-size: 11px;">Time: ${quiz.time}</div>` : ''}
        `;
        eventsDiv.appendChild(eventEl);
    });

    if (eventsDiv.children.length === 0) {
        eventsDiv.innerHTML = '<p style="color: #94a3b8; font-size: 13px;">No tasks or events scheduled</p>';
    }
}

function previousMonth() {
    currentDate.setMonth(currentDate.getMonth() - 1);
    renderCalendar();
}

function nextMonth() {
    currentDate.setMonth(currentDate.getMonth() + 1);
    renderCalendar();
}

function goToToday() {
    currentDate = new Date();
    renderCalendar();
}

// ===== TODO FUNCTIONS =====
function addTodo(event) {
    event.preventDefault();

    const todoData = {
        id: Date.now(),
        title: document.getElementById('todoTitle').value,
        subject: document.getElementById('todoSubject').value,
        description: document.getElementById('todoDescription').value,
        dueDate: document.getElementById('todoDueDate').value,
        dueTime: document.getElementById('todoDueTime').value,
        priority: document.getElementById('todoPriority').value,
        completed: false
    };

    todos.push(todoData);
    saveToLocalStorage();
    renderTodos();
    renderCalendar();
    updateDashboard();
    closeModal('addTodoModal');
    document.querySelector('#addTodoModal form').reset();
    showNotification(`✅ Task "${todoData.title}" added!`);
}

function renderTodos() {
    const list = document.getElementById('todoList');
    list.innerHTML = '';

    let filteredTodos = todos;

    if (currentTodoFilter === 'active') {
        filteredTodos = todos.filter(t => !t.completed);
    } else if (currentTodoFilter === 'completed') {
        filteredTodos = todos.filter(t => t.completed);
    } else if (currentTodoFilter === 'urgent') {
        filteredTodos = todos.filter(t => t.priority === 'urgent' && !t.completed);
    } else if (currentTodoFilter === 'overdue') {
        filteredTodos = todos.filter(t => !t.completed && new Date(t.dueDate) < new Date());
    }

    filteredTodos.sort((a, b) => new Date(a.dueDate) - new Date(b.dueDate));

    if (filteredTodos.length === 0) {
        list.innerHTML = '<p style="text-align: center; color: #94a3b8; padding: 30px;">No tasks found</p>';
        return;
    }

    filteredTodos.forEach(todo => {
        const todoEl = document.createElement('div');
        const today = new Date();
        const dueDate = new Date(todo.dueDate);
        const isOverdue = !todo.completed && dueDate < today;
        const daysUntil = Math.ceil((dueDate - today) / (1000 * 60 * 60 * 24));

        todoEl.className = `todo-item ${todo.completed ? 'completed' : ''} ${todo.priority}-priority ${isOverdue ? 'overdue' : ''}`;
        
        todoEl.innerHTML = `
            <div class="todo-content">
                <div class="todo-title">${todo.title}</div>
                <div class="todo-meta">
                    <span class="todo-meta-item">📚 ${todo.subject}</span>
                    <span class="todo-meta-item">📅 ${new Date(todo.dueDate).toLocaleDateString()}</span>
                    ${todo.dueTime ? `<span class="todo-meta-item">⏰ ${todo.dueTime}</span>` : ''}
                    <span class="todo-meta-item" style="color: ${isOverdue ? '#ef4444' : 'inherit'};">
                        ${isOverdue ? `🔴 ${Math.abs(daysUntil)} days overdue` : `✓ ${daysUntil} days left`}
                    </span>
                </div>
            </div>
            <div class="todo-actions">
                <input type="checkbox" class="todo-checkbox" ${todo.completed ? 'checked' : ''} 
                       onchange="toggleTodo(${todo.id})">
                <button class="todo-btn" onclick="deleteTodo(${todo.id})">🗑️</button>
            </div>
        `;

        list.appendChild(todoEl);
    });
}

function toggleTodo(id) {
    const todo = todos.find(t => t.id === id);
    if (todo) {
        todo.completed = !todo.completed;
        saveToLocalStorage();
        renderTodos();
        renderCalendar();
        updateDashboard();
        showNotification(todo.completed ? '✅ Task completed!' : '↩️ Task reopened');
    }
}

function deleteTodo(id) {
    if (confirm('Delete this task?')) {
        todos = todos.filter(t => t.id !== id);
        saveToLocalStorage();
        renderTodos();
        renderCalendar();
        updateDashboard();
        showNotification('🗑️ Task deleted');
    }
}

function filterTodos(filter) {
    currentTodoFilter = filter;
    document.querySelectorAll('.todo-filters .filter-btn').forEach(btn => {
        btn.classList.remove('active');
    });
    event.target.classList.add('active');
    renderTodos();
}

function sortTodos(sortBy) {
    if (sortBy === 'priority') {
        const priorityOrder = { 'urgent': 0, 'high': 1, 'medium': 2, 'low': 3 };
        todos.sort((a, b) => priorityOrder[a.priority] - priorityOrder[b.priority]);
    } else if (sortBy === 'date') {
        todos.sort((a, b) => new Date(a.dueDate) - new Date(b.dueDate));
    } else if (sortBy === 'subject') {
        todos.sort((a, b) => a.subject.localeCompare(b.subject));
    }
    renderTodos();
}

// ===== ASSIGNMENT FUNCTIONS =====
function addAssignment(event) {
    event.preventDefault();

    const assignmentData = {
        id: Date.now(),
        title: document.getElementById('assignmentTitle').value,
        course: document.getElementById('assignmentCourse').value,
        description: document.getElementById('assignmentDescription').value,
        dueDate: document.getElementById('assignmentDueDate').value,
        priority: document.getElementById('assignmentPriority').value,
        status: 'pending'
    };

    assignments.push(assignmentData);
    saveToLocalStorage();
    renderAssignments();
    renderCalendar();
    updateDashboard();
    closeModal('addAssignmentModal');
    document.querySelector('#addAssignmentModal form').reset();
    showNotification(`✅ Assignment "${assignmentData.title}" added!`);
}

function renderAssignments() {
    const list = document.getElementById('assignmentsList');
    list.innerHTML = '';

    let filteredAssignments = assignments;

    if (currentAssignmentFilter === 'pending') {
        filteredAssignments = assignments.filter(a => a.status === 'pending');
    } else if (currentAssignmentFilter === 'submitted') {
        filteredAssignments = assignments.filter(a => a.status === 'submitted');
    } else if (currentAssignmentFilter === 'overdue') {
        filteredAssignments = assignments.filter(a => new Date(a.dueDate) < new Date() && a.status === 'pending');
    }

    filteredAssignments.sort((a, b) => new Date(a.dueDate) - new Date(b.dueDate));

    if (filteredAssignments.length === 0) {
        list.innerHTML = '<p style="text-align: center; color: #94a3b8; padding: 30px;">No assignments found</p>';
        return;
    }

    filteredAssignments.forEach(assignment => {
        const assignmentEl = document.createElement('div');
        assignmentEl.className = 'assignment-item';

        const isOverdue = new Date(assignment.dueDate) < new Date() && assignment.status === 'pending';
        let status = assignment.status;
        if (isOverdue) status = 'overdue';

        assignmentEl.innerHTML = `
            <div class="assignment-header">
                <div class="assignment-title">${assignment.title}</div>
                <span class="assignment-status ${status}">${status.toUpperCase()}</span>
            </div>
            <div class="assignment-meta">
                <span>📚 ${assignment.course}</span>
                <span>📅 ${new Date(assignment.dueDate).toLocaleDateString()}</span>
                <span>⚡ ${assignment.priority.toUpperCase()}</span>
            </div>
            ${assignment.description ? `<p style="margin-top: 12px; color: #64748b; font-size: 13px;">${assignment.description}</p>` : ''}
            <div style="margin-top: 12px; display: flex; gap: 8px;">
                ${assignment.status === 'pending' ? `<button onclick="submitAssignment(${assignment.id})" class="btn btn-secondary" style="padding: 8px 12px; font-size: 12px;">✓ Mark Submitted</button>` : ''}
                <button onclick="deleteAssignment(${assignment.id})" class="btn btn-danger" style="padding: 8px 12px; font-size: 12px;">🗑️ Delete</button>
            </div>
        `;

        list.appendChild(assignmentEl);
    });
}

function submitAssignment(id) {
    const assignment = assignments.find(a => a.id === id);
    if (assignment) {
        assignment.status = 'submitted';
        saveToLocalStorage();
        renderAssignments();
        renderCalendar();
        updateDashboard();
        showNotification('✅ Assignment marked as submitted!');
    }
}

function deleteAssignment(id) {
    if (confirm('Delete this assignment?')) {
        assignments = assignments.filter(a => a.id !== id);
        saveToLocalStorage();
        renderAssignments();
        renderCalendar();
        updateDashboard();
        showNotification('🗑️ Assignment deleted');
    }
}

function filterAssignments(filter) {
    currentAssignmentFilter = filter;
    document.querySelectorAll('.assignment-filters .filter-btn').forEach(btn => {
        btn.classList.remove('active');
    });
    event.target.classList.add('active');
    renderAssignments();
}

// ===== QUIZ FUNCTIONS =====
function addQuiz(event) {
    event.preventDefault();

    const quizData = {
        id: Date.now(),
        title: document.getElementById('quizTitle').value,
        course: document.getElementById('quizCourse').value,
        date: document.getElementById('quizDate').value,
        time: document.getElementById('quizTime').value,
        duration: document.getElementById('quizDuration').value,
        location: document.getElementById('quizLocation').value,
        completed: false
    };

    quizzes.push(quizData);
    saveToLocalStorage();
    renderQuizzes();
    renderCalendar();
    updateDashboard();
    closeModal('addQuizModal');
    document.querySelector('#addQuizModal form').reset();
    showNotification(`✅ Quiz "${quizData.title}" added!`);
}

function renderQuizzes() {
    const list = document.getElementById('quizzesList');
    list.innerHTML = '';

    let filteredQuizzes = quizzes;

    if (currentQuizFilter === 'upcoming') {
        filteredQuizzes = quizzes.filter(q => !q.completed && new Date(q.date) >= new Date());
    } else if (currentQuizFilter === 'completed') {
        filteredQuizzes = quizzes.filter(q => q.completed);
    }

    filteredQuizzes.sort((a, b) => new Date(a.date) - new Date(b.date));

    if (filteredQuizzes.length === 0) {
        list.innerHTML = '<p style="text-align: center; color: #94a3b8; padding: 30px;">No quizzes found</p>';
        return;
    }

    filteredQuizzes.forEach(quiz => {
        const quizEl = document.createElement('div');
        quizEl.className = 'quiz-card';

        const quizDate = new Date(quiz.date);
        const today = new Date();
        const daysUntil = Math.ceil((quizDate - today) / (1000 * 60 * 60 * 24));

        quizEl.innerHTML = `
            <div class="quiz-title">${quiz.title}</div>
            <div style="font-size: 13px; opacity: 0.9; margin-bottom: 12px;">📚 ${quiz.course}</div>
            <div class="quiz-details">
                <div style="display: flex; align-items: center; gap: 6px;">
                    📅 ${quizDate.toLocaleDateString()}
                </div>
                ${quiz.time ? `<div style="display: flex; align-items: center; gap: 6px;">⏰ ${quiz.time}</div>` : ''}
                ${quiz.duration ? `<div style="display: flex; align-items: center; gap: 6px;">⏱️ ${quiz.duration} minutes</div>` : ''}
                ${quiz.location ? `<div style="display: flex; align-items: center; gap: 6px;">📍 ${quiz.location}</div>` : ''}
            </div>
            <div style="margin-top: 12px; font-size: 12px; opacity: 0.8;">
                ${daysUntil < 0 ? '✅ Completed' : `⏳ In ${daysUntil} days`}
            </div>
            <div style="margin-top: 12px; display: flex; gap: 8px;">
                ${!quiz.completed ? `<button onclick="completeQuiz(${quiz.id})" class="btn btn-secondary" style="color: white; padding: 8px 12px; font-size: 12px; flex: 1;">✓ Mark Done</button>` : ''}
                <button onclick="deleteQuiz(${quiz.id})" class="btn btn-danger" style="padding: 8px 12px; font-size: 12px;">🗑️</button>
            </div>
        `;

        list.appendChild(quizEl);
    });
}

function completeQuiz(id) {
    const quiz = quizzes.find(q => q.id === id);
    if (quiz) {
        quiz.completed = true;
        saveToLocalStorage();
        renderQuizzes();
        renderCalendar();
        updateDashboard();
        showNotification('✅ Quiz marked as completed!');
    }
}

function deleteQuiz(id) {
    if (confirm('Delete this quiz?')) {
        quizzes = quizzes.filter(q => q.id !== id);
        saveToLocalStorage();
        renderQuizzes();
        renderCalendar();
        updateDashboard();
        showNotification('🗑️ Quiz deleted');
    }
}

function filterQuizzes(filter) {
    currentQuizFilter = filter;
    document.querySelectorAll('.quiz-filters .filter-btn').forEach(btn => {
        btn.classList.remove('active');
    });
    event.target.classList.add('active');
    renderQuizzes();
}

// ===== GRADE FUNCTIONS =====
function addGrade(event) {
    event.preventDefault();

    const gradeData = {
        id: Date.now(),
        course: document.getElementById('gradeCourse').value,
        assignment: document.getElementById('gradeAssignment').value,
        score: parseFloat(document.getElementById('gradeScore').value),
        weight: parseFloat(document.getElementById('gradeWeight').value),
        date: document.getElementById('gradeDate').value
    };

    grades.push(gradeData);
    saveToLocalStorage();
    renderGrades();
    updateDashboard();
    closeModal('addGradeModal');
    document.querySelector('#addGradeModal form').reset();
    showNotification(`✅ Grade for "${gradeData.assignment}" added!`);
}

function renderGrades() {
    const list = document.getElementById('gradesList');
    list.innerHTML = '';

    const courseGrades = {};
    grades.forEach(grade => {
        if (!courseGrades[grade.course]) {
            courseGrades[grade.course] = [];
        }
        courseGrades[grade.course].push(grade);
    });

    if (Object.keys(courseGrades).length === 0) {
        list.innerHTML = '<p style="text-align: center; color: #94a3b8; padding: 30px;">No grades recorded</p>';
        return;
    }

    Object.entries(courseGrades).forEach(([course, courseGradeList]) => {
        const gradeEl = document.createElement('div');
        gradeEl.className = 'grade-item';

        const avg = courseGradeList.reduce((sum, g) => sum + g.score, 0) / courseGradeList.length;
        const letterGrade = getLetterGrade(avg);

        gradeEl.innerHTML = `
            <div class="grade-course">
                ${course}
                <div class="grade-letter">${letterGrade}</div>
            </div>
            <div class="grade-list">
        `;

        courseGradeList.forEach(grade => {
            gradeEl.innerHTML += `
                <div class="grade-row">
                    <span>${grade.assignment}</span>
                    <span class="grade-score">${grade.score.toFixed(1)}%</span>
                </div>
            `;
        });

        gradeEl.innerHTML += `
            <div class="grade-row" style="margin-top: 12px; padding-top: 12px; border-top: 1px solid #e2e8f0; font-weight: 700; color: #3b82f6;">
                <span>Course Average:</span>
                <span>${avg.toFixed(2)}%</span>
            </div>
            </div>
        `;

        list.appendChild(gradeEl);
    });

    updateGPAStats();
}

function getLetterGrade(percentage) {
    if (percentage >= 90) return 'A';
    if (percentage >= 80) return 'B';
    if (percentage >= 70) return 'C';
    if (percentage >= 60) return 'D';
    return 'F';
}

function updateGPAStats() {
    const stats = document.getElementById('gpaStats');
    if (grades.length === 0) {
        stats.innerHTML = '<p style="font-size: 13px; color: #94a3b8;">No grades recorded yet</p>';
        return;
    }

    const avgGrade = grades.reduce((sum, g) => sum + g.score, 0) / grades.length;
    
    stats.innerHTML = `
        <div class="gpa-stat">
            <strong>Overall Average:</strong>
            <div style="font-size: 18px; color: #3b82f6; font-weight: 700;">
                ${avgGrade.toFixed(2)}% (${getLetterGrade(avgGrade)})
            </div>
        </div>
        <div class="gpa-stat">
            <strong>Total Grades Recorded:</strong> ${grades.length}
        </div>
    `;
}

// ===== NOTE FUNCTIONS =====
function addNote(event) {
    event.preventDefault();

    const noteData = {
        id: Date.now(),
        title: document.getElementById('noteTitle').value,
        course: document.getElementById('noteCourse').value,
        category: document.getElementById('noteCategory').value,
        content: document.getElementById('noteContent').value,
        date: new Date().toISOString().split('T')[0]
    };

    notes.push(noteData);
    saveToLocalStorage();
    renderNotes();
    closeModal('addNoteModal');
    document.querySelector('#addNoteModal form').reset();
    showNotification(`📝 Note "${noteData.title}" saved!`);
}

function renderNotes() {
    const list = document.getElementById('notesList');
    list.innerHTML = '';

    if (notes.length === 0) {
        list.innerHTML = '<p style="text-align: center; color: #94a3b8; padding: 30px;">No notes created yet</p>';
        return;
    }

    notes.sort((a, b) => new Date(b.date) - new Date(a.date));

    notes.forEach(note => {
        const noteEl = document.createElement('div');
        noteEl.className = 'note-card';

        const notePreview = note.content.substring(0, 60) + (note.content.length > 60 ? '...' : '');

        noteEl.innerHTML = `
            <div class="note-category">${note.category.toUpperCase()}</div>
            <div class="note-title">${note.title}</div>
            ${note.course ? `<div style="font-size: 12px; color: #64748b; margin-bottom: 8px;">📚 ${note.course}</div>` : ''}
            <div style="font-size: 13px; color: #64748b; margin-bottom: 12px;">${notePreview}</div>
            <div style="display: flex; justify-content: space-between; align-items: center;">
                <span style="font-size: 11px; color: #94a3b8;">
                    ${new Date(note.date).toLocaleDateString()}
                </span>
                <button onclick="deleteNote(${note.id})" class="todo-btn">🗑️</button>
            </div>
        `;

        list.appendChild(noteEl);
    });
}

function deleteNote(id) {
    if (confirm('Delete this note?')) {
        notes = notes.filter(n => n.id !== id);
        saveToLocalStorage();
        renderNotes();
        showNotification('🗑️ Note deleted');
    }
}

function filterNotes() {
    const searchTerm = document.getElementById('noteSearch').value.toLowerCase();
    const list = document.getElementById('notesList');
    const filteredNotes = notes.filter(note => 
        note.title.toLowerCase().includes(searchTerm) || 
        note.content.toLowerCase().includes(searchTerm) ||
        note.course.toLowerCase().includes(searchTerm)
    );

    list.innerHTML = '';
    filteredNotes.forEach(note => {
        const noteEl = document.createElement('div');
        noteEl.className = 'note-card';
        const notePreview = note.content.substring(0, 60) + (note.content.length > 60 ? '...' : '');
        noteEl.innerHTML = `
            <div class="note-category">${note.category.toUpperCase()}</div>
            <div class="note-title">${note.title}</div>
            ${note.course ? `<div style="font-size: 12px; color: #64748b; margin-bottom: 8px;">📚 ${note.course}</div>` : ''}
            <div style="font-size: 13px; color: #64748b; margin-bottom: 12px;">${notePreview}</div>
            <button onclick="deleteNote(${note.id})" class="todo-btn">🗑️</button>
        `;
        list.appendChild(noteEl);
    });
}

// ===== POMODORO TIMER =====
function startTimer() {
    if (!isRunning) {
        isRunning = true;
        timerInterval = setInterval(() => {
            timeRemaining--;
            updateTimerDisplay();

            if (timeRemaining === 0) {
                clearInterval(timerInterval);
                isRunning = false;
                pomodoroCount++;
                playNotificationSound();
                alert(isWorkTime ? 
                    `✅ Work session complete! Take a break.` : 
                    `🎉 Break over! Ready for another session?`
                );
                isWorkTime = !isWorkTime;
                resetTimer();
            }
        }, 1000);
    }
}

function pauseTimer() {
    clearInterval(timerInterval);
    isRunning = false;
}

function resetTimer() {
    clearInterval(timerInterval);
    isRunning = false;
    const workDuration = parseInt(document.getElementById('workDuration').value) || 25;
    const breakDuration = parseInt(document.getElementById('breakDuration').value) || 5;
    timeRemaining = (isWorkTime ? workDuration : breakDuration) * 60;
    updateTimerDisplay();
}

function updateTimerDisplay() {
    const minutes = Math.floor(timeRemaining / 60);
    const seconds = timeRemaining % 60;
    document.getElementById('timerDisplay').textContent = 
        `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
    document.getElementById('timerLabel').textContent = isWorkTime ? 'Work Time' : 'Break Time';
}

function playNotificationSound() {
    const audio = new Audio('data:audio/wav;base64,UklGRiYAAABXQVZFZm10IBAAAAABAAEAQB8AAAB9AAACABAAZGF0YQIAAAAAAA==');
    audio.play().catch(e => console.log('Sound notification failed'));
}

// ===== DASHBOARD =====
function updateDashboard() {
    const today = new Date().toLocaleDateString('en-US', { weekday: 'long' });
    const todayClasses = scheduleClasses.filter(c => c.day === today);
    const scheduleDiv = document.getElementById('todaySchedule');
    
    if (todayClasses.length > 0) {
        scheduleDiv.innerHTML = todayClasses.map(c => 
            `<div class="schedule-item">
                <strong>${c.startTime} - ${c.endTime}:</strong> ${c.name}
                <br><small>Instructor: ${c.instructor} | Room: ${c.room}</small>
            </div>`
        ).join('');
    } else {
        scheduleDiv.innerHTML = '<p style="color: #94a3b8; font-size: 13px;">No classes today</p>';
    }

    // Due Soon
    const today_date = new Date();
    const nextWeek = new Date(today_date.getTime() + 7 * 24 * 60 * 60 * 1000);
    const dueSoonTasks = [
        ...todos.filter(t => 
            !t.completed && new Date(t.dueDate) >= today_date && new Date(t.dueDate) <= nextWeek
        ),
        ...assignments.filter(a => 
            a.status === 'pending' && new Date(a.dueDate) >= today_date && new Date(a.dueDate) <= nextWeek
        )
    ].sort((a, b) => new Date(a.dueDate || a.dueDate) - new Date(b.dueDate || b.dueDate));

    const dueDiv = document.getElementById('dueSoon');
    document.getElementById('dueSoonCount').textContent = dueSoonTasks.length;
    
    if (dueSoonTasks.length > 0) {
        dueDiv.innerHTML = dueSoonTasks.slice(0, 5).map(t => 
            `<div class="task-item">${t.title || t.title} - ${new Date(t.dueDate).toLocaleDateString()}</div>`
        ).join('');
    } else {
        dueDiv.innerHTML = '<p style="color: #94a3b8; font-size: 13px;">Nothing due soon - great job!</p>';
    }

    // Stats
    document.getElementById('totalClasses').textContent = scheduleClasses.length;
    document.getElementById('pendingTasks').textContent = todos.filter(t => !t.completed).length;
    
    if (grades.length > 0) {
        const avg = grades.reduce((sum, g) => sum + g.score, 0) / grades.length;
        document.getElementById('avgGrade').textContent = avg.toFixed(2) + '%';
    }

    const totalTasks = todos.length + assignments.length;
    const completedTasks = todos.filter(t => t.completed).length + assignments.filter(a => a.status === 'submitted').length;
    const completion = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;
    document.getElementById('completionRate').textContent = completion + '%';
}

// ===== DATA MANAGEMENT =====
function saveToLocalStorage() {
    const data = {
        scheduleClasses,
        todos,
        grades,
        notes,
        assignments,
        quizzes
    };
    localStorage.setItem('academicPlannerData', JSON.stringify(data));
}

function loadDataFromLocalStorage() {
    const data = JSON.parse(localStorage.getItem('academicPlannerData') || '{}');
    scheduleClasses = data.scheduleClasses || [];
    todos = data.todos || [];
    grades = data.grades || [];
    notes = data.notes || [];
    assignments = data.assignments || [];
    quizzes = data.quizzes || [];
}

function exportData() {
    const data = {
        scheduleClasses,
        todos,
        grades,
        notes,
        assignments,
        quizzes,
        exportedAt: new Date().toISOString()
    };

    const dataStr = JSON.stringify(data, null, 2);
    const dataBlob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(dataBlob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `academic-planner-backup-${new Date().toISOString().split('T')[0]}.json`;
    link.click();
    showNotification('✅ Data exported successfully!');
}

function importData() {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json';
    input.onchange = (e) => {
        const file = e.target.files[0];
        const reader = new FileReader();
        reader.onload = (event) => {
            try {
                const importedData = JSON.parse(event.target.result);
                scheduleClasses = importedData.scheduleClasses || [];
                todos = importedData.todos || [];
                grades = importedData.grades || [];
                notes = importedData.notes || [];
                assignments = importedData.assignments || [];
                quizzes = importedData.quizzes || [];
                saveToLocalStorage();
                initializePage();
                showNotification('✅ Data imported successfully!');
            } catch (error) {
                showNotification('❌ Error importing data: ' + error.message);
            }
        };
        reader.readAsText(file);
    };
    input.click();
}

function clearAllData() {
    if (confirm('⚠️ Are you sure? This will delete ALL your data permanently!')) {
        scheduleClasses = [];
        todos = [];
        grades = [];
        notes = [];
        assignments = [];
        quizzes = [];
        localStorage.clear();
        location.reload();
    }
}

// ===== NOTIFICATIONS =====
function showNotification(message) {
    if (localStorage.getItem('notificationsEnabled') !== 'false') {
        console.log(message);
    }
}