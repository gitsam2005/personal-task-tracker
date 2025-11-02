const API_BASE = 'http://localhost:3000';
let allTasks = [];  // Store full list for filtering (Feature 1)

// Show/Hide Loading Spinner (Final Touch)
function showLoading() {
    document.getElementById('loadingSpinner').classList.remove('d-none');
}

function hideLoading() {
    document.getElementById('loadingSpinner').classList.add('d-none');
}

// Load and display tasks on page load (auto-sorted by dueDate) - Updated for Features
async function loadTasks(searchTerm = '') {
    showLoading();
    try {
        const response = await fetch(`${API_BASE}/tasks`);
        if (!response.ok) {
            throw new Error('Failed to load tasks');
        }
        const tasks = await response.json();
        allTasks = tasks;  // Store full list
        displayTasks(filterTasks(tasks, searchTerm));  // Apply filter
    } catch (err) {
        alert('Error loading tasks: ' + err.message);  // Non-blocking alert
        console.error(err);
    } finally {
        hideLoading();
    }
}

// Filter function (Feature 1: Dynamic Search/Filter)
function filterTasks(tasks, searchTerm) {
    if (!searchTerm) return tasks;
    const lowerSearch = searchTerm.toLowerCase();
    return tasks.filter(task => 
        task.title.toLowerCase().includes(lowerSearch) || 
        task.priority.toLowerCase().includes(lowerSearch)
    );
}

// Display function (Updated: Handles rendering with overdue + stats)
function displayTasks(tasks) {
    const taskList = document.getElementById('taskList');
    taskList.innerHTML = tasks.map(task => {
        const overdue = isOverdue(task.dueDate);
        return `
            <div class="col-md-6 col-lg-4 mb-3">
                <div class="card priority-${task.priority.toLowerCase()} ${overdue ? 'border-danger' : ''}">
                    <div class="card-body">
                        <h5 class="card-title ${task.completed ? 'completed' : ''} ${overdue ? 'text-danger' : ''}">
                            ${task.title} ${overdue ? '<i class="fas fa-exclamation-triangle ms-1"></i>' : ''}
                        </h5>
                        <p class="card-text">${task.description || 'No description'}</p>
                        <p class="text-muted"><i class="fas fa-flag"></i> Priority: ${task.priority} | 
                           <i class="fas fa-calendar"></i> Due: ${new Date(task.dueDate).toLocaleDateString()} | 
                           <i class="fas fa-clock"></i> Created: ${new Date(task.createdAt).toLocaleDateString()}</p>
                        <div class="btn-group">
                            <button class="btn btn-sm btn-warning" onclick="editTask('${task._id}')">
                                <i class="fas fa-edit"></i> Edit
                            </button>
                            <button class="btn btn-sm btn-danger" onclick="deleteTask('${task._id}')">
                                <i class="fas fa-trash"></i> Delete
                            </button>
                            <button class="btn btn-sm btn-secondary" onclick="toggleComplete('${task._id}', ${task.completed})">
                                ${task.completed ? 'Undo' : 'Complete'}
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        `;
    }).join('');
    
    // Update Calendar and Stats (using filtered tasks)
    updateCalendar(tasks);
    updateStats(tasks);
}

// Overdue check (Feature 2: Highlighting)
function isOverdue(dueDate) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);  // Ignore time for today
    const due = new Date(dueDate);
    due.setHours(0, 0, 0, 0);
    return due < today;
}

// CREATE: Handle form submission (Updated with loading)
document.getElementById('createForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    showLoading();
    const formData = {
        title: document.getElementById('title').value,
        description: document.getElementById('description').value,
        priority: document.getElementById('priority').value,
        dueDate: new Date(document.getElementById('dueDate').value + 'T00:00:00').toISOString()
    };
    try {
        const response = await fetch(`${API_BASE}/tasks`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(formData)
        });
        if (!response.ok) {
            throw new Error('Failed to create task');
        }
        bootstrap.Modal.getInstance(document.getElementById('createModal')).hide();
        document.getElementById('createForm').reset();
        loadTasks(document.getElementById('searchInput').value);  // Reload with current search
    } catch (err) {
        alert('Error creating task: ' + err.message);
        console.error(err);
    } finally {
        hideLoading();
    }
});

// UPDATE: Toggle complete (quick update - Updated with loading)
async function toggleComplete(id, isCompleted) {
    showLoading();
    try {
        const response = await fetch(`${API_BASE}/tasks/${id}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ completed: !isCompleted })
        });
        if (!response.ok) {
            throw new Error('Failed to update task');
        }
        loadTasks(document.getElementById('searchInput').value);  // Reload with current search
    } catch (err) {
        alert('Error updating task: ' + err.message);
        console.error(err);
    } finally {
        hideLoading();
    }
}

// Full EDIT: Fetch task, populate modal, update on submit
async function editTask(id) {
    showLoading();
    try {
        // Fetch the task details
        const response = await fetch(`${API_BASE}/tasks/${id}`);
        if (!response.ok) {
            throw new Error('Task not found');
        }
        const task = await response.json();
        
        // Populate the edit form
        document.getElementById('editTaskId').value = task._id;
        document.getElementById('editTitle').value = task.title;
        document.getElementById('editDescription').value = task.description || '';
        document.getElementById('editPriority').value = task.priority;
        document.getElementById('editDueDate').value = new Date(task.dueDate).toISOString().split('T')[0];  // Format for date input
        
        // Show the edit modal
        const editModal = new bootstrap.Modal(document.getElementById('editModal'));
        editModal.show();
    } catch (err) {
        alert('Error loading task for edit: ' + err.message);
        console.error(err);
    } finally {
        hideLoading();
    }
}

// UPDATE: Handle edit form submission (Updated with loading)
document.getElementById('editForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    showLoading();
    const id = document.getElementById('editTaskId').value;
    const formData = {
        title: document.getElementById('editTitle').value,
        description: document.getElementById('editDescription').value,
        priority: document.getElementById('editPriority').value,
        dueDate: new Date(document.getElementById('editDueDate').value + 'T00:00:00').toISOString(),
        completed: false  // Reset on full edit; add checkbox if you want to preserve
    };
    try {
        const response = await fetch(`${API_BASE}/tasks/${id}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(formData)
        });
        if (!response.ok) {
            throw new Error('Failed to update task');
        }
        bootstrap.Modal.getInstance(document.getElementById('editModal')).hide();
        // Reset form fields
        document.getElementById('editForm').reset();
        document.getElementById('editTaskId').value = '';
        loadTasks(document.getElementById('searchInput').value);  // Reload with current search
    } catch (err) {
        alert('Error updating task: ' + err.message);
        console.error(err);
    } finally {
        hideLoading();
    }
});

// DELETE (Updated with loading)
async function deleteTask(id) {
    if (confirm('Are you sure you want to delete this task?')) {
        showLoading();
        try {
            const response = await fetch(`${API_BASE}/tasks/${id}`, { 
                method: 'DELETE' 
            });
            if (!response.ok) {
                throw new Error('Failed to delete task');
            }
            loadTasks(document.getElementById('searchInput').value);  // Reload with current search
        } catch (err) {
            alert('Error deleting task: ' + err.message);
            console.error(err);
        } finally {
            hideLoading();
        }
    }
}

// Unique Feature: Calendar Preview (Simple list of upcoming tasks - Updated for filtered tasks)
function updateCalendar(tasks) {
    const upcoming = tasks
        .filter(task => new Date(task.dueDate) > new Date())  // Only future tasks
        .sort((a, b) => new Date(a.dueDate) - new Date(b.dueDate))  // Sort by date
        .slice(0, 5);  // Top 5
    const calendar = document.getElementById('calendarPreview');
    if (upcoming.length === 0) {
        calendar.innerHTML = '<p class="text-success">No upcoming tasks! 🎉</p>';
    } else {
        calendar.innerHTML = `
            <ul>
                ${upcoming.map(task => `
                    <li><strong>${task.title}</strong> - ${new Date(task.dueDate).toLocaleDateString()} (${task.priority})</li>
                `).join('')}
            </ul>
        `;
    }
}

// Feature 3: Update Statistics (Progress Bar with % Completed)
function updateStats(tasks) {
    const total = tasks.length;
    const completed = tasks.filter(task => task.completed).length;
    const percentage = total > 0 ? Math.round((completed / total) * 100) : 0;
    
    document.getElementById('totalTasks').textContent = total;
    document.getElementById('completedTasks').textContent = completed;
    const progressBar = document.getElementById('progressBar');
    progressBar.style.width = percentage + '%';
    progressBar.textContent = percentage + '% Completed';
    
    // Color-code based on percentage
    progressBar.className = 'progress-bar ' + 
        (percentage > 70 ? 'bg-success' : percentage > 30 ? 'bg-warning' : 'bg-danger');
}

// Search functionality (Feature 1: Real-time filter)
document.getElementById('searchInput').addEventListener('input', (e) => {
    const searchTerm = e.target.value;
    displayTasks(filterTasks(allTasks, searchTerm));
});

// Initialize: Load tasks when page loads
loadTasks('');