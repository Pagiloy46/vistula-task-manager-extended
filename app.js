
let config;
let tasks = [];
let categories = [];
let editingTaskId = null;

const taskForm = document.getElementById("task-form");
const taskTitleInput = document.getElementById("task-title");
const taskDescriptionInput = document.getElementById("task-description");
const taskCategorySelect = document.getElementById("task-category");
const taskSubmitButton = document.getElementById("task-submit");
const cancelEditButton = document.getElementById("cancel-edit");

const categoryForm = document.getElementById("category-form");
const categoryNameInput = document.getElementById("category-name");

const categoryFilter = document.getElementById("category-filter");
const statusFilter = document.getElementById("status-filter");

const taskList = document.getElementById("task-list");
const statusMessage = document.getElementById("status-message");

const totalTasksElement = document.getElementById("total-tasks");
const completedTasksElement = document.getElementById("completed-tasks");
const remainingTasksElement = document.getElementById("remaining-tasks");


// INITIALIZATION
async function initializeApp() {
    try {
        showMessage("Connecting to database...");

        const response = await fetch("./config.json");

        if (!response.ok) {
            throw new Error("Could not load config.json");
        }

        config = await response.json();

        if (!config.supabaseUrl || !config.supabaseKey) {
            throw new Error("Invalid Supabase configuration.");
        }

        config.supabaseUrl = config.supabaseUrl.replace(/\/$/, "");

        await loadCategories();
        await loadTasks();

        showMessage("Connected successfully!", "success");

    } catch (error) {
        console.error(error);
        showMessage(error.message, "error");
    }
}


// SUPABASE REST API HELPER
async function apiRequest(endpoint, options = {}) {
    const response = await fetch(
        `${config.supabaseUrl}/rest/v1/${endpoint}`,
        {
            ...options,
            headers: {
                apikey: config.supabaseKey,
                Authorization: `Bearer ${config.supabaseKey}`,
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


// LOAD CATEGORIES
async function loadCategories() {
    const data = await apiRequest(
        "categories?select=*&order=id.asc"
    );

    categories = data || [];

    renderCategoryControls();
}


// RENDER CATEGORY SELECTORS
function renderCategoryControls() {
    const previousTaskCategory = taskCategorySelect.value;
    const previousFilterCategory = categoryFilter.value;

    taskCategorySelect.replaceChildren();

    const placeholder = document.createElement("option");
    placeholder.value = "";
    placeholder.textContent = "Select a category";

    taskCategorySelect.appendChild(placeholder);

    categories.forEach(category => {
        const option = document.createElement("option");

        option.value = category.id;
        option.textContent = category.name;

        taskCategorySelect.appendChild(option);
    });

    categoryFilter.replaceChildren();

    const allOption = document.createElement("option");
    allOption.value = "all";
    allOption.textContent = "All categories";

    categoryFilter.appendChild(allOption);

    categories.forEach(category => {
        const option = document.createElement("option");

        option.value = category.id;
        option.textContent = category.name;

        categoryFilter.appendChild(option);
    });

    if (categories.some(c => String(c.id) === previousTaskCategory)) {
        taskCategorySelect.value = previousTaskCategory;
    }

    if (categories.some(c => String(c.id) === previousFilterCategory)) {
        categoryFilter.value = previousFilterCategory;
    }

    taskSubmitButton.disabled = categories.length === 0;
}


// CREATE CATEGORY
async function createCategory(name) {
    await apiRequest("categories", {
        method: "POST",
        headers: {
            Prefer: "return=representation"
        },
        body: JSON.stringify({ name })
    });

    await loadCategories();
}


// LOAD TASKS WITH CATEGORY NAMES
async function loadTasks() {
    const data = await apiRequest(
        "tasks?select=*,categories(name)&order=id.desc"
    );

    tasks = data || [];

    renderTasks();
    updateStatistics();
}


// CREATE TASK
async function createTask(title, description, categoryId) {
    await apiRequest("tasks", {
        method: "POST",
        headers: {
            Prefer: "return=representation"
        },
        body: JSON.stringify({
            title,
            description: description || null,
            completed: false,
            category_id: Number(categoryId)
        })
    });

    await loadTasks();
}


// UPDATE TASK
async function updateTask(id, title, description, categoryId) {
    await apiRequest(`tasks?id=eq.${id}`, {
        method: "PATCH",
        headers: {
            Prefer: "return=representation"
        },
        body: JSON.stringify({
            title,
            description: description || null,
            category_id: Number(categoryId)
        })
    });

    await loadTasks();
}


// CHANGE COMPLETION STATUS
async function toggleTask(id, completed) {
    await apiRequest(`tasks?id=eq.${id}`, {
        method: "PATCH",
        body: JSON.stringify({
            completed: !completed
        })
    });

    await loadTasks();
}


// DELETE TASK
async function deleteTask(id) {
    await apiRequest(`tasks?id=eq.${id}`, {
        method: "DELETE"
    });

    await loadTasks();
}


// GET ONE TASK
async function getTaskById(id) {
    const data = await apiRequest(
        `tasks?id=eq.${id}&select=*,categories(name)`
    );

    return data?.[0] || null;
}


// RENDER TASKS
function renderTasks() {
    taskList.replaceChildren();

    const selectedCategory = categoryFilter.value;
    const selectedStatus = statusFilter.value;

    const filteredTasks = tasks.filter(task => {

        const categoryMatches =
            selectedCategory === "all" ||
            String(task.category_id) === selectedCategory;

        const statusMatches =
            selectedStatus === "all" ||
            (selectedStatus === "completed" && task.completed) ||
            (selectedStatus === "incomplete" && !task.completed);

        return categoryMatches && statusMatches;
    });

    if (filteredTasks.length === 0) {
        const emptyMessage = document.createElement("p");

        emptyMessage.className = "empty-message";

        emptyMessage.textContent = tasks.length === 0
            ? "No tasks yet. Add your first task!"
            : "No tasks match the selected filters.";

        taskList.appendChild(emptyMessage);

        return;
    }

    filteredTasks.forEach(task => {

        const item = document.createElement("div");

        item.className = "task-item";
        item.dataset.id = task.id;

        if (task.completed) {
            item.classList.add("completed");
        }

        const content = document.createElement("div");
        content.className = "task-content";

        const title = document.createElement("h4");
        title.className = "task-title";
        title.textContent = task.title;

        const description = document.createElement("p");
        description.className = "task-description";
        description.textContent = task.description || "No description";

        const metadata = document.createElement("div");
        metadata.className = "task-metadata";

        const category = document.createElement("span");
        category.className = "category-badge";
        category.textContent = task.categories?.name || "Uncategorized";

        const status = document.createElement("span");
        status.className = "task-status";
        status.textContent = task.completed ? "Completed" : "In progress";

        metadata.append(category, status);

        content.append(title, description, metadata);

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

        item.append(content, actions);

        taskList.appendChild(item);
    });
}


// CREATE ACTION BUTTON
function createActionButton(text, className) {
    const button = document.createElement("button");

    button.type = "button";
    button.className = className;
    button.textContent = text;

    return button;
}


// UPDATE STATISTICS
function updateStatistics() {
    const total = tasks.length;

    const completed = tasks.filter(
        task => task.completed
    ).length;

    const remaining = total - completed;

    totalTasksElement.textContent = total;
    completedTasksElement.textContent = completed;
    remainingTasksElement.textContent = remaining;
}


// STATUS MESSAGES
function showMessage(message, type = "info") {
    statusMessage.textContent = message;
    statusMessage.className = "status-message";

    if (type === "error" || type === "success") {
        statusMessage.classList.add(type);
    }
}


// RESET FORM
function resetForm() {
    taskForm.reset();

    editingTaskId = null;

    taskSubmitButton.textContent = "Add Task";
    cancelEditButton.hidden = true;
}


// TASK FORM SUBMISSION
taskForm.addEventListener("submit", async event => {
    event.preventDefault();

    const title = taskTitleInput.value.trim();
    const description = taskDescriptionInput.value.trim();
    const categoryId = taskCategorySelect.value;

    if (!title || !categoryId) {
        showMessage("Please enter a title and select a category.", "error");
        return;
    }

    taskSubmitButton.disabled = true;

    try {
        if (editingTaskId !== null) {

            await updateTask(
                editingTaskId,
                title,
                description,
                categoryId
            );

            showMessage("Task updated successfully!", "success");

        } else {

            await createTask(
                title,
                description,
                categoryId
            );

            showMessage("Task created successfully!", "success");
        }

        resetForm();

    } catch (error) {
        console.error(error);
        showMessage(error.message, "error");

    } finally {
        taskSubmitButton.disabled = categories.length === 0;
    }
});


// CATEGORY FORM SUBMISSION
categoryForm.addEventListener("submit", async event => {
    event.preventDefault();

    const name = categoryNameInput.value.trim();

    if (!name) {
        showMessage("Category name is required.", "error");
        return;
    }

    categorySubmitButton.disabled = true;

    try {
        await createCategory(name);

        categoryForm.reset();

        showMessage("Category created successfully!", "success");

    } catch (error) {
        console.error(error);
        showMessage(error.message, "error");

    } finally {
        categorySubmitButton.disabled = false;
    }
});


// TASK ACTIONS
taskList.addEventListener("click", async event => {
    const button = event.target.closest("button");

    if (!button) return;

    const item = button.closest(".task-item");

    if (!item) return;

    const taskId = item.dataset.id;

    const task = tasks.find(
        currentTask => String(currentTask.id) === taskId
    );

    if (!task) return;

    button.disabled = true;

    try {

        if (button.classList.contains("toggle-task")) {

            await toggleTask(task.id, task.completed);

            showMessage("Task status updated!", "success");

        } else if (button.classList.contains("edit-task")) {

            const currentTask = await getTaskById(task.id);

            if (!currentTask) {
                throw new Error("Task not found.");
            }

            taskTitleInput.value = currentTask.title;
            taskDescriptionInput.value = currentTask.description || "";
            taskCategorySelect.value = String(currentTask.category_id);

            editingTaskId = currentTask.id;

            taskSubmitButton.textContent = "Save Changes";
            cancelEditButton.hidden = false;

            taskTitleInput.focus();

            showMessage("Editing task #" + currentTask.id);

            taskForm.scrollIntoView({
                behavior: "smooth",
                block: "center"
            });

        } else if (button.classList.contains("delete-task")) {

            if (!confirm(`Delete task "${task.title}"?`)) {
                return;
            }

            await deleteTask(task.id);

            if (editingTaskId === task.id) {
                resetForm();
            }

            showMessage("Task deleted successfully!", "success");
        }

    } catch (error) {
        console.error(error);
        showMessage(error.message, "error");

    } finally {
        button.disabled = false;
    }
});


// CANCEL EDITING
cancelEditButton.addEventListener("click", () => {
    resetForm();
    showMessage("Editing cancelled.");
});


// FILTERS
categoryFilter.addEventListener("change", renderTasks);
statusFilter.addEventListener("change", renderTasks);


// START APPLICATION
initializeApp();
