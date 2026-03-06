// Ensure the DOM is fully loaded before executing any script logic
document.addEventListener("DOMContentLoaded", () => {
  // --- DOM Element References ---
  const taskForm = document.getElementById("task-form");
  const taskIdInput = document.getElementById("task-id");
  const titleInput = document.getElementById("task-title");
  const descInput = document.getElementById("task-desc");
  const dateInput = document.getElementById("task-date");
  const priorityInput = document.getElementById("task-priority");
  const taskListEl = document.getElementById("task-list");
  const searchInput = document.getElementById("search-task");
  const filterSelect = document.getElementById("filter-task");
  const submitBtn = document.getElementById("submit-btn");

  // --- Modal & Theme DOM Elements ---
  const modalOverlay = document.getElementById("task-modal");
  const openModalBtn = document.getElementById("open-modal-btn");
  const closeModalBtn = document.getElementById("close-modal-btn");
  const modalTitle = document.getElementById("modal-title");
  const themeToggle = document.getElementById("theme-toggle");

  // --- State Management ---
  // Fetch tasks from local storage or initialize an empty array if none exist
  let tasks = JSON.parse(localStorage.getItem("tasks")) || [];

  // --- Theme Initialization ---
  // Check local storage to persist user's theme preference across page reloads
  const savedTheme = localStorage.getItem("theme");
  if (savedTheme === "dark") {
    document.documentElement.setAttribute("data-theme", "dark");
    themeToggle.querySelector("i").className = "fas fa-sun";
  }

  // --- Modal Logic ---
  // Opens the modal, sets appropriate titles, and clears form if adding a new task
  const openModal = (isEdit = false) => {
    modalOverlay.classList.add("show");
    if (!isEdit) {
      modalTitle.textContent = "Add New Task";
      submitBtn.innerHTML = '<i class="fas fa-plus"></i> Save Task';
      taskForm.reset();
      taskIdInput.value = "";
    }
  };

  // Closes the modal and hides any active validation error messages
  const closeModal = () => {
    modalOverlay.classList.remove("show");
    hideError("title-error");
    hideError("date-error");
  };

  // Allow closing the modal by clicking outside the modal content window
  modalOverlay.addEventListener("click", (e) => {
    if (e.target === modalOverlay) closeModal();
  });

  openModalBtn.addEventListener("click", () => openModal(false));
  closeModalBtn.addEventListener("click", closeModal);

  // --- Utility Functions ---
  // Sanitizes user input to prevent Cross-Site Scripting (XSS) attacks
  const sanitizeHTML = (str) => {
    const temp = document.createElement("div");
    temp.textContent = str;
    return temp.innerHTML;
  };

  // Commits the current tasks array to local storage
  const saveTasks = () => {
    localStorage.setItem("tasks", JSON.stringify(tasks));
  };

  // Generates a simple unique identifier for new tasks
  const generateId = () => "_" + Math.random().toString(36).substr(2, 9);

  // --- Form Validation ---
  const validateInputs = () => {
    let isValid = true;
    const today = new Date().toISOString().split("T")[0];

    // Check if title is empty
    if (!titleInput.value.trim()) {
      showError("title-error", "Task title cannot be empty.");
      isValid = false;
    } else {
      hideError("title-error");
    }

    // Check if due date is logically in the past
    if (dateInput.value && dateInput.value < today) {
      showError("date-error", "Due date cannot be in the past.");
      isValid = false;
    } else {
      hideError("date-error");
    }

    return isValid;
  };

  // Helper to display error messages below inputs
  const showError = (elementId, message) => {
    const el = document.getElementById(elementId);
    el.textContent = message;
    el.style.display = "block";
  };

  // Helper to hide error messages
  const hideError = (elementId) => {
    document.getElementById(elementId).style.display = "none";
  };

  // --- Core Application Logic (CRUD) ---
  // Renders the task list to the DOM based on current search and filter criteria
  const renderTasks = () => {
    const searchTerm = searchInput.value.toLowerCase();
    const filterValue = filterSelect.value;

    // Clear existing list
    taskListEl.innerHTML = "";

    // Apply search and status filters to the state array
    const filteredTasks = tasks.filter((task) => {
      const matchesSearch = task.title.toLowerCase().includes(searchTerm);
      const matchesFilter =
        filterValue === "all"
          ? true
          : filterValue === "completed"
            ? task.completed
            : !task.completed;

      return matchesSearch && matchesFilter;
    });

    // Handle empty state display
    if (filteredTasks.length === 0) {
      taskListEl.innerHTML =
        '<p style="text-align:center; color:#8d99ae; padding:2rem;">No tasks found. Try adding one!</p>';
      return;
    }

    // Generate HTML for each filtered task and append to the list
    filteredTasks.forEach((task) => {
      const li = document.createElement("li");
      li.className = `task-item priority-${task.priority} ${task.completed ? "completed" : ""}`;

      // Use sanitizeHTML on text inputs to ensure safe rendering
      li.innerHTML = `
                <div class="task-content">
                    <h3 class="task-title">${sanitizeHTML(task.title)}</h3>
                    ${task.desc ? `<p class="task-desc">${sanitizeHTML(task.desc)}</p>` : ""}
                    <div class="task-meta">
                        <span class="comp-date"><i class="far fa-calendar-alt"></i> ${task.dueDate ? task.dueDate : "No Date"}</span>
                        <span class="badge badge-${task.priority}">${task.priority.toUpperCase()}</span>
                    </div>
                </div>
                <div class="task-actions">
                    <button class="btn-action btn-complete" onclick="toggleTask('${task.id}')" title="Mark ${task.completed ? "Pending" : "Complete"}">
                        <i class="fas ${task.completed ? "fa-undo" : "fa-check"}"></i>
                    </button>
                    <button class="btn-action" onclick="editTask('${task.id}')" title="Edit">
                        <i class="fas fa-edit"></i>
                    </button>
                    <button class="btn-action btn-delete" onclick="deleteTask('${task.id}')" title="Delete">
                        <i class="fas fa-trash-alt"></i>
                    </button>
                </div>
            `;
      taskListEl.appendChild(li);
    });
  };

  // Toggles the completed status of a task
  window.toggleTask = (id) => {
    tasks = tasks.map((t) =>
      t.id === id ? { ...t, completed: !t.completed } : t,
    );
    saveTasks();
    renderTasks();
  };

  // Removes a task from the state array after user confirmation
  window.deleteTask = (id) => {
    if (confirm("Are you sure you want to delete this task?")) {
      tasks = tasks.filter((t) => t.id !== id);
      saveTasks();
      renderTasks();
    }
  };

  // Populates the modal form with existing task data for editing
  window.editTask = (id) => {
    const task = tasks.find((t) => t.id === id);
    if (!task) return;

    taskIdInput.value = task.id;
    titleInput.value = task.title;
    descInput.value = task.desc;
    dateInput.value = task.dueDate;
    priorityInput.value = task.priority;

    modalTitle.textContent = "Edit Task";
    submitBtn.innerHTML = '<i class="fas fa-save"></i> Update Task';
    openModal(true);
  };

  // --- Form Submission Handler ---
  taskForm.addEventListener("submit", (e) => {
    e.preventDefault();

    if (!validateInputs()) return;

    const newTask = {
      id: taskIdInput.value || generateId(),
      title: titleInput.value.trim(),
      desc: descInput.value.trim(),
      dueDate: dateInput.value,
      priority: priorityInput.value,
      completed: false, // Editing an existing task will map its previous completion status
    };

    if (taskIdInput.value) {
      // Update existing task if an ID is present
      tasks = tasks.map((t) =>
        t.id === newTask.id ? { ...newTask, completed: t.completed } : t,
      );
    } else {
      // Add new task to the top of the array
      tasks.unshift(newTask);
    }

    saveTasks();
    renderTasks();
    closeModal();
  });

  // --- Live Search and Filter Listeners ---
  searchInput.addEventListener("input", renderTasks);
  filterSelect.addEventListener("change", renderTasks);

  // --- Dark Mode Toggle Logic ---
  themeToggle.addEventListener("click", () => {
    const icon = themeToggle.querySelector("i");
    const isDark =
      document.documentElement.getAttribute("data-theme") === "dark";

    if (isDark) {
      // Switch to Light Mode
      document.documentElement.removeAttribute("data-theme");
      icon.className = "fas fa-moon";
      localStorage.setItem("theme", "light");
    } else {
      // Switch to Dark Mode
      document.documentElement.setAttribute("data-theme", "dark");
      icon.className = "fas fa-sun";
      localStorage.setItem("theme", "dark");
    }
  });

  // --- Initial Render ---
  // Call renderTasks on load to display any existing items from local storage
  renderTasks();
});
