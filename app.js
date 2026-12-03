
const API_CONFIG_PATH = "./config.json";

let config;
let editingTaskId = null;
let tasks = [];

const taskForm = document.getElementById("task-form");
const taskTitleInput = document.getElementById("task-title");
const taskDescriptionInput = document.getElementById("task-description");
const taskSubmitButton = document.getElementById("task-submit");
const taskList = document.getElementById("task-list");
const statusMessage = document.getElementById("status-message");

const totalTasksElement = document.getElementById("total-tasks");
const completedTasksElement = document.getElementById("completed-tasks");
const remainingTasksElement = document.getElementById("remaining-tasks");


// Initialize application
async function initializeApp() {
    try {
        showMessage("Connecting to database...", "info");

        const configResponse = await fetch(API_CONFIG_PATH);

        if (!configResponse.ok) {
            throw new Error("Could not load config.json");
        }

        config = await configResponse.json();

        if (
            !config.supabaseUrl ||
            !config.supabasePublishableKey ||
            config.tableName !== "tasks"
        ) {
            throw new Error("Invalid Supabase configuration");
        }

        await loadTasks();
        showMessage("Connected successfully!", "success");

    } catch (error) {
        console.error("Initialization error:", error);
        showMessage(error.message, "error");
    }
}


// Supabase REST API request helper
async function apiRequest(endpoint, options = {}) {
    const response = await fetch(
        `${config.supabaseUrl}/rest/v1/${endpoint}`,
        {
            ...options,
            headers: {
                "apikey": config.supabasePublishableKey,
                "Authorization": `Bearer ${config.supabasePublishableKey}`,
                "Content-Type": "application/json",
                ...options.headers
            }
        }
    );

    if (!response.ok) {
        const errorText = await response.text();
        throw new Error(errorText || `API error: ${response.status}`);
    }

    if (response.status === 204) {
        return null;
    }

    const text = await response.text();
    return text ? JSON.parse(text) : null;
}


// GET: Load all tasks
async function loadTasks() {
    try {
        const data = await apiRequest(
            `${config.tableName}?select=*&order=id.desc`
        );

        tasks = data || [];
        renderTasks();
        updateStatistics();

    } catch (error) {
        console.error("Loading tasks error:", error);
        showMessage("Failed to load tasks: " + error.message, "error");
        throw error;
    }
}


// GET: Load one task by ID
async function getTaskById(id) {
    const data = await apiRequest(
        `${config.tableName}?id=eq.${encodeURIComponent(id)}&select=*`
    );

    return data.length > 0 ? data[0] : null;
}


// POST: Create a new task
async function createTask(title, description) {
    await apiRequest(config.tableName, {
        method: "POST",
        headers: {
            "Prefer": "return=representation"
        },
        body: JSON.stringify({
            title,
            description,
            completed: false
        })
    });

    await loadTasks();
}


// PATCH: Update an existing task
async function updateTask(id, title, description) {
    await apiRequest(
        `${config.tableName}?id=eq.${encodeURIComponent(id)}`,
        {
            method: "PATCH",
            headers: {
                "Prefer": "return=representation"
            },
            body: JSON.stringify({
                title,
                description
            })
        }
    );

    await loadTasks();
}


// PATCH: Toggle task completion
async function toggleTask(id, completed) {
    await apiRequest(
        `${config.tableName}?id=eq.${encodeURIComponent(id)}`,
        {
            method: "PATCH",
            headers: {
                "Prefer": "return=representation"
            },
            body: JSON.stringify({
                completed: !completed
            })
        }
    );

    await loadTasks();
}


// DELETE: Remove a task
async function deleteTask(id) {
    await apiRequest(
        `${config.tableName}?id=eq.${encodeURIComponent(id)}`,
        {
            method: "DELETE"
        }
    );

    await loadTasks();
}


// Render task list
function renderTasks() {
    taskList.replaceChildren();

    if (tasks.length === 0) {
        const emptyMessage = document.createElement("p");
        emptyMessage.className = "empty-message";
        emptyMessage.textContent = "No tasks yet. Add your first task!";
        taskList.appendChild(emptyMessage);
        return;
    }

    tasks.forEach(task => {
        const taskItem = document.createElement("div");
        taskItem.className = "task-item";
        taskItem.dataset.id = task.id;

        if (task.completed) {
            taskItem.classList.add("completed");
        }

        const content = document.createElement("div");
        content.className = "task-content";

        const title = document.createElement("h4");
        title.className = "task-title";
        title.textContent = task.title;

        const description = document.createElement("p");
        description.className = "task-description";
        description.textContent = task.description || "No description";

        const status = document.createElement("span");
        status.className = "task-status";
        status.textContent = task.completed ? "Completed" : "In progress";

        content.append(title, description, status);

        const actions = document.createElement("div");
        actions.className = "task-actions";

        const toggleButton = createActionButton(
            task.completed ? "Undo" : "Complete",
            "toggle-task"
        );

        const editButton = createActionButton(
            "Edit",
            "edit-task"
        );

        const deleteButton = createActionButton(
            "Delete",
            "delete-task"
        );

        actions.append(toggleButton, editButton, deleteButton);
        taskItem.append(content, actions);

        taskList.appendChild(taskItem);
    });
}


// Create task action button
function createActionButton(text, className) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = className;
    button.textContent = text;
    return button;
}


// Update statistics
function updateStatistics() {
    const total = tasks.length;
    const completed = tasks.filter(task => task.completed).length;
    const remaining = total - completed;

    totalTasksElement.textContent = total;
    completedTasksElement.textContent = completed;
    remainingTasksElement.textContent = remaining;
}


// Display status messages
function showMessage(message, type = "info") {
    statusMessage.textContent = message;
    statusMessage.className = "status-message";

    if (type === "error" || type === "success") {
        statusMessage.classList.add(type);
    }
}


// Reset form
function resetForm() {
    taskForm.reset();
    editingTaskId = null;
    taskSubmitButton.textContent = "Add Task";
}


// Handle form submission
taskForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    const title = taskTitleInput.value.trim();
    const description = taskDescriptionInput.value.trim();

    if (!title) {
        showMessage("Task title is required.", "error");
        return;
    }

    taskSubmitButton.disabled = true;

    try {
        if (editingTaskId !== null) {
            await updateTask(editingTaskId, title, description);
            showMessage("Task updated successfully!", "success");
        } else {
            await createTask(title, description);
            showMessage("Task created successfully!", "success");
        }

        resetForm();

    } catch (error) {
        console.error("Form submission error:", error);
        showMessage("Operation failed: " + error.message, "error");
    } finally {
        taskSubmitButton.disabled = false;
    }
});


// Handle task actions using event delegation
taskList.addEventListener("click", async (event) => {
    const button = event.target.closest("button");

    if (!button) return;

    const taskItem = button.closest(".task-item");

    if (!taskItem) return;

    const taskId = taskItem.dataset.id;
    const task = tasks.find(item => String(item.id) === taskId);

    if (!task) return;

    button.disabled = true;

    try {
        if (button.classList.contains("toggle-task")) {
            await toggleTask(task.id, task.completed);
            showMessage("Task status updated!", "success");
        }

        else if (button.classList.contains("edit-task")) {
            const currentTask = await getTaskById(task.id);

            if (!currentTask) {
                throw new Error("Task not found");
            }

            taskTitleInput.value = currentTask.title;
            taskDescriptionInput.value = currentTask.description || "";

            editingTaskId = currentTask.id;
            taskSubmitButton.textContent = "Save Changes";

            taskTitleInput.focus();
            taskForm.scrollIntoView({
                behavior: "smooth",
                block: "center"
            });

            showMessage("Editing task #" + currentTask.id, "info");
        }

        else if (button.classList.contains("delete-task")) {
            const confirmed = confirm(
                `Are you sure you want to delete "${task.title}"?`
            );

            if (!confirmed) return;

            await deleteTask(task.id);

            if (editingTaskId === task.id) {
                resetForm();
            }

            showMessage("Task deleted successfully!", "success");
        }

    } catch (error) {
        console.error("Task action error:", error);
        showMessage("Operation failed: " + error.message, "error");
    } finally {
        button.disabled = false;
    }
});


// Start application
initializeApp();
