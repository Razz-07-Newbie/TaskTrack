// Wait for the DOM to be fully loaded before running the script
document.addEventListener('DOMContentLoaded', () => {

    // --- DOM Element References ---
    const newCategoryInput = document.getElementById('new-category-input');
    const addCategoryBtn = document.getElementById('add-category-btn');
    const categoryList = document.getElementById('category-list');
    
    const newTaskInput = document.getElementById('new-task-input');
    const newTaskTimeInput = document.getElementById('new-task-time');
    const addTaskBtn = document.getElementById('add-task-btn');
    const taskList = document.getElementById('task-list');
    const completedList = document.getElementById('completed-list');

    const progressBar = document.getElementById('progress-bar');
    const progressPercent = document.getElementById('progress-percent');
    
    const activeCategoryTitle = document.getElementById('active-category-title');
    const quoteElement = document.getElementById('quote');
    // --- DOM Element References ---
const notificationBell = document.querySelector('.notification-bell');
const unreadDot = document.querySelector('.unread-dot');
const notificationPanel = document.getElementById('notification-panel');
const notificationList = document.getElementById('notification-list');
// ... (keep the existing ones)
    
    // --- Application State ---
    let categories = [];
    let tasks = [];
    let notifications = []; // <-- ADD THIS LINE
    let activeCategoryId = 'all'; // Default view is "All Tasks"
    const categoryColors = ['#FF6B6B', '#4ECDC4', '#45B7D1', '#FED766', '#8A2BE2', '#FF8C00'];

    // --- Data Persistence Functions ---
    function saveData() {
    // MODIFIED: Added notifications to the saved object
    localStorage.setItem('taskTrackData', JSON.stringify({ categories, tasks, notifications }));
}

    function loadData() {
        const data = JSON.parse(localStorage.getItem('taskTrackData'));
        if (data) {
            categories = data.categories || [];
            tasks = data.tasks || [];
            notifications = data.notifications || []; // <-- ADD THIS LINE
        }
    }

    // --- Rendering Functions ---
    function renderCategories() {
        categoryList.innerHTML = ''; // Clear existing list

        // Add "All Tasks" default category
        const allTasksItem = document.createElement('li');
        allTasksItem.className = 'category-item' + (activeCategoryId === 'all' ? ' active' : '');
        allTasksItem.dataset.id = 'all';
        allTasksItem.innerHTML = `<span class="category-color-dot" style="background-color: #ccc;"></span> All Tasks`;
        allTasksItem.addEventListener('click', () => {
            activeCategoryId = 'all';
            activeCategoryTitle.textContent = "All Tasks";
            render();
        });
        categoryList.appendChild(allTasksItem);

        // Render user-created categories
        categories.forEach(cat => {
            const item = document.createElement('li');
            item.className = 'category-item' + (activeCategoryId === cat.id ? ' active' : '');
            item.dataset.id = cat.id;
            item.innerHTML = `<span class="category-color-dot" style="background-color: ${cat.color};"></span> ${cat.name}`;
            item.addEventListener('click', () => {
                activeCategoryId = cat.id;
                activeCategoryTitle.textContent = cat.name;
                render();
            });
            categoryList.appendChild(item);
        });
    }

    function renderTasks() {
        taskList.innerHTML = '';
        completedList.innerHTML = '';

        let filteredTasks = tasks;
        if (activeCategoryId !== 'all') {
            filteredTasks = tasks.filter(task => task.categoryId === activeCategoryId);
        }

        filteredTasks.forEach(task => {
            const item = document.createElement('li');
            item.className = 'task-item';
            item.dataset.id = task.id;
            
            item.innerHTML = `
                <input type="checkbox" class="task-checkbox" ${task.completed ? 'checked' : ''}>
                <span class="task-text">${task.text}</span>
                ${task.time ? `<span class="task-time">${task.time}</span>` : ''}
                <button class="delete-task-btn"><i class="fa-solid fa-trash"></i></button>
            `;

            if (task.completed) {
                completedList.appendChild(item);
            } else {
                taskList.appendChild(item);
            }

            // Add event listeners for checkbox and delete button
            item.querySelector('.task-checkbox').addEventListener('change', () => toggleTask(task.id));
            item.querySelector('.delete-task-btn').addEventListener('click', () => deleteTask(task.id));
        });
        // --- NEW: Notification Rendering Function ---
    function renderNotifications() {
        notificationList.innerHTML = ''; // Clear old list
        if (notifications.length === 0) {
            notificationList.innerHTML = '<li class="notification-item">No new notifications</li>';
        } else {
            notifications.forEach(notif => {
                const item = document.createElement('li');
                item.className = 'notification-item';
                item.innerHTML = `
                    ${notif.text}
                    <span class="notification-time">${new Date(notif.timestamp).toLocaleString()}</span>
                `;
                notificationList.appendChild(item);
            });
        }

        // Update the unread dot
        const hasUnread = notifications.some(n => !n.read);
        if (hasUnread) {
            unreadDot.classList.remove('hidden');
        } else {
            unreadDot.classList.add('hidden');
        }
    }

    // --- NEW: Notification Logic ---
    function requestNotificationPermission() {
        if (!("Notification" in window)) {
            console.log("This browser does not support desktop notification");
        } else if (Notification.permission !== "denied") {
            Notification.requestPermission();
        }
    }

    function showNotification(task) {
        // 1. Create a browser notification
        new Notification("Task Due!", {
            body: task.text,
            icon: "https://cdn-icons-png.flaticon.com/512/1053/1053949.png" // A generic checkmark icon
        });

        // 2. Add to our in-app notification list
        notifications.unshift({ // unshift adds to the beginning
            id: Date.now().toString(),
            text: `Your task "${task.text}" is due now.`,
            timestamp: Date.now(),
            read: false
        });

        // 3. Re-render the notification panel and save
        renderNotifications();
        saveData();
    }

    function checkTaskNotifications() {
        const now = new Date();
        const currentTime = `${now.getHours().toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')}`;

        tasks.forEach(task => {
            // Check if task is not completed, has a time, and the time is now
            if (!task.completed && task.time === currentTime) {
                 // To prevent spamming, we'll check if a notification was already sent today for this task
                const today = now.toDateString();
                if (task.lastNotified !== today) {
                    showNotification(task);
                    task.lastNotified = today; // Mark it as notified for today
                    saveData();
                }
            }
        });
    }
        
        updateProgress();
    }
    
    function updateProgress() {
        const relevantTasks = (activeCategoryId === 'all') ? tasks : tasks.filter(t => t.categoryId === activeCategoryId);
        const completedTasks = relevantTasks.filter(task => task.completed).length;
        const totalTasks = relevantTasks.length;
        const percentage = totalTasks === 0 ? 0 : Math.round((completedTasks / totalTasks) * 100);
        
        progressBar.style.width = `${percentage}%`;
        progressPercent.textContent = `${percentage}%`;
    }

    // Combined render function
    function render() {
        renderCategories();
        renderTasks();
        renderNotifications(); // <-- ADD THIS LINE
        saveData();
    }

    // --- Action Functions ---
    function handleAddCategory() {
        const categoryName = newCategoryInput.value.trim();
        if (!categoryName) return;

        const newCategory = {
            id: Date.now().toString(),
            name: categoryName,
            color: categoryColors[categories.length % categoryColors.length] // Cycle through colors
        };
        categories.push(newCategory);
        newCategoryInput.value = '';
        render();
    }

    function handleAddTask() {
        const taskText = newTaskInput.value.trim();
        const taskTime = newTaskTimeInput.value;
        if (!taskText) return;
        if (activeCategoryId === 'all') {
            alert("Please select a specific category to add a task.");
            return;
        }

        const newTask = {
            id: Date.now().toString(),
            text: taskText,
            time: taskTime,
            completed: false,
            categoryId: activeCategoryId,
            lastNotified: null // <-- ADD THIS LINE
        };
        tasks.push(newTask);
        newTaskInput.value = '';
        newTaskTimeInput.value = '';
        render();
    }

    function toggleTask(taskId) {
        const task = tasks.find(t => t.id === taskId);
        if (task) {
            task.completed = !task.completed;
            render();
        }
    }

    function deleteTask(taskId) {
        tasks = tasks.filter(t => t.id !== taskId);
        render();
    }
    
    // --- Quote Functionality ---
    const quotes = [
        "The secret of getting ahead is getting started.",
        "The best way to predict the future is to create it.",
        "Don't watch the clock; do what it does. Keep going.",
        "The future belongs to those who believe in the beauty of their dreams.",
        "Success is not final, failure is not fatal: it is the courage to continue that counts."
    ];

    function displayRandomQuote() {
        const randomIndex = Math.floor(Math.random() * quotes.length);
        quoteElement.textContent = `"${quotes[randomIndex]}"`;
    }

    // --- Event Listeners ---
    addCategoryBtn.addEventListener('click', handleAddCategory);
    newCategoryInput.addEventListener('keyup', (e) => e.key === 'Enter' && handleAddCategory());
    
    addTaskBtn.addEventListener('click', handleAddTask);
    newTaskInput.addEventListener('keyup', (e) => e.key === 'Enter' && handleAddTask());
    // --- Event Listeners ---
notificationBell.addEventListener('click', () => {
    notificationPanel.classList.toggle('hidden');
    // Mark all as read when opening the panel
    if (!notificationPanel.classList.contains('hidden')) {
        notifications.forEach(n => n.read = true);
        renderNotifications(); // This will hide the dot
        saveData();
    }
});

    // --- Initial Load ---
    loadData();
    render();
    displayRandomQuote();
    requestNotificationPermission(); // <-- ADD THIS LINE
setInterval(checkTaskNotifications, 60000); // <-- ADD THIS LINE (checks every 60 seconds)
});