const inventoryBody = document.getElementById("inventory-body");
const tableStatus = document.getElementById("table-status");
const connectionStatus = document.getElementById("connection-status");
const resultsCount = document.getElementById("results-count");
const categoryFilter = document.getElementById("category-filter");
const searchInput = document.getElementById("search-input");
const statusDot = document.querySelector(".status-dot");

const metricProducts = document.getElementById("metric-products");
const metricUnits = document.getElementById("metric-units");
const metricValue = document.getElementById("metric-value");
const metricLowStock = document.getElementById("metric-low-stock");

let inventory = [];
let deletingId = null;
let editingId = null;
let savingId = null;

function escapeHtml(value) {
	return String(value).replace(/[&<>"']/g, (character) => {
		const entities = {
			"&": "&amp;",
			"<": "&lt;",
			">": "&gt;",
			'"': "&quot;",
			"'": "&#39;",
		};

		return entities[character];
	});
}

function formatCurrency(value) {
	return new Intl.NumberFormat("en-US", {
		style: "currency",
		currency: "USD",
	}).format(value);
}

function getStockState(quantity) {
	if (quantity <= 10) {
		return { label: "Low", className: "stock-low", rowClass: "low-stock" };
	}

	if (quantity <= 25) {
		return { label: "Watch", className: "stock-watch", rowClass: "" };
	}

	return { label: "Healthy", className: "stock-healthy", rowClass: "" };
}

function updateMetrics(items) {
	const totalUnits = items.reduce((sum, item) => sum + item.quantity, 0);
	const totalValue = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
	const lowStockCount = items.filter((item) => item.quantity <= 10).length;

	metricProducts.textContent = String(items.length);
	metricUnits.textContent = totalUnits.toLocaleString("en-US");
	metricValue.textContent = formatCurrency(totalValue);
	metricLowStock.textContent = String(lowStockCount);
}

function setTableMessage(message) {
	tableStatus.textContent = message;
}

function renderRows(items) {
	if (items.length === 0) {
		inventoryBody.innerHTML = `
			<tr>
				<td class="empty-state" colspan="8">No inventory rows match the current filters.</td>
			</tr>
		`;
		return;
	}

	inventoryBody.innerHTML = items.map((item) => {
		const stockState = getStockState(item.quantity);
		const description = item.description ?? "No description";

		return `
			<tr class="${stockState.rowClass}">
				<td>${item.id}</td>
				<td>
					<div class="product-cell">
						<span class="product-name">${escapeHtml(item.name)}</span>
						<span class="product-description">${escapeHtml(description)}</span>
					</div>
				</td>
				<td><span class="category-tag">${escapeHtml(item.category)}</span></td>
				<td><span class="sku-text">${escapeHtml(item.sku)}</span></td>
				<td>${formatCurrency(item.price)}</td>
				<td>${item.quantity}</td>
				<td><span class="stock-badge ${stockState.className}">${stockState.label}</span></td>
				<td>
					<div class="row-actions">
						<button
							class="edit-button"
							type="button"
							data-edit-id="${item.id}"
							${savingId === item.id ? "disabled" : ""}
						>
							${savingId === item.id ? "Saving..." : "Edit"}
						</button>
					<button
						class="delete-button"
						type="button"
						data-delete-id="${item.id}"
						${deletingId === item.id || savingId === item.id ? "disabled" : ""}
					>
						${deletingId === item.id ? "Deleting..." : "Delete"}
					</button>
					</div>
				</td>
			</tr>
		`;
	}).join("");
}

const updatePanel = document.getElementById("update-panel");
const updateForm = document.getElementById("update-form");
const updateError = document.getElementById("update-error");
const updateSubtitle = document.getElementById("update-subtitle");
const updateSubmitButton = document.getElementById("update-submit");
const updateCancelButton = document.getElementById("update-cancel");
const updateCancelTopButton = document.getElementById("update-cancel-top");

function closeUpdatePanel() {
	editingId = null;
	updatePanel.hidden = true;
	updateForm.reset();
	updateError.hidden = true;
	updateError.textContent = "";
	applyFilters();
}

function openUpdatePanel(item) {
	editingId = item.id;
	updateSubtitle.textContent = `Editing #${item.id} - ${item.name}`;
	updateForm.elements["name"].value = item.name;
	updateForm.elements["category"].value = item.category;
	updateForm.elements["sku"].value = item.sku;
	updateForm.elements["price"].value = String(item.price);
	updateForm.elements["quantity"].value = String(item.quantity);
	updateForm.elements["description"].value = item.description ?? "";
	updateError.hidden = true;
	updatePanel.hidden = false;
	updatePanel.scrollIntoView({ behavior: "smooth", block: "start" });
	applyFilters();
}

function updateInventoryItemInList(updatedItem) {
	inventory = inventory.map((inventoryItem) => {
		if (inventoryItem.id === updatedItem.id) {
			return updatedItem;
		}

		return inventoryItem;
	});
}

function renderCategoryOptions(items) {
	const categories = [...new Set(items.map((item) => item.category))].sort();
	categoryFilter.innerHTML = ["<option value=\"all\">All categories</option>"]
		.concat(categories.map((category) => `<option value="${category}">${category}</option>`))
		.join("");
}

function applyFilters() {
	const selectedCategory = categoryFilter.value;
	const searchTerm = searchInput.value.trim().toLowerCase();

	const filtered = inventory.filter((item) => {
		const categoryMatches = selectedCategory === "all" || item.category === selectedCategory;
		const searchMatches =
			item.name.toLowerCase().includes(searchTerm) ||
			item.sku.toLowerCase().includes(searchTerm);

		return categoryMatches && searchMatches;
	});

	resultsCount.textContent = `${filtered.length} rows`;
	renderRows(filtered);
	updateMetrics(filtered);
}

async function deleteInventoryItem(id) {
	if (deletingId !== null || savingId !== null) {
		return;
	}

	const item = inventory.find((inventoryItem) => inventoryItem.id === id);

	if (!item) {
		setTableMessage("Selected inventory row could not be found.");
		return;
	}

	const confirmed = window.confirm(`Delete ${item.name} (${item.sku}) from inventory?`);

	if (!confirmed) {
		return;
	}

	deletingId = id;
	setTableMessage(`Deleting ${item.name}...`);
	applyFilters();

	try {
		const response = await fetch(`/inventory?id=${encodeURIComponent(id)}`, {
			method: "DELETE",
		});

		if (!response.ok) {
			const errorPayload = await response.json().catch(() => null);
			const detail = errorPayload?.detail ?? `Request failed with status ${response.status}`;
			throw new Error(detail);
		}

		inventory = inventory.filter((inventoryItem) => inventoryItem.id !== id);
		renderCategoryOptions(inventory);
		setTableMessage(`${item.name} deleted from inventory.`);
		applyFilters();
	} catch (error) {
		setTableMessage(`Delete failed: ${error.message}`);
		applyFilters();
	} finally {
		deletingId = null;
		applyFilters();
	}
}

async function modifyInventoryItem(event) {
	event.preventDefault();

	if (editingId === null || savingId !== null) {
		return;
	}

	const payload = {
		name: updateForm.elements["name"].value.trim(),
		category: updateForm.elements["category"].value.trim(),
		sku: updateForm.elements["sku"].value.trim(),
		price: parseFloat(updateForm.elements["price"].value),
		quantity: parseInt(updateForm.elements["quantity"].value, 10),
		description: updateForm.elements["description"].value.trim(),
	};

	savingId = editingId;
	updateError.hidden = true;
	updateSubmitButton.disabled = true;
	updateSubmitButton.textContent = "Saving...";
	setTableMessage(`Saving changes for item #${editingId}...`);
	applyFilters();

	try {
		const response = await fetch(`/inventory/${encodeURIComponent(editingId)}`, {
			method: "PUT",
			headers: { "Content-Type": "application/json" },
			body: JSON.stringify(payload),
		});

		if (!response.ok) {
			const errorPayload = await response.json().catch(() => null);
			const detail = errorPayload?.detail ?? `Request failed with status ${response.status}`;
			throw new Error(detail);
		}

		const updatedItem = await response.json();
		updateInventoryItemInList(updatedItem);
		renderCategoryOptions(inventory);
		setTableMessage(`${updatedItem.name} updated successfully.`);
		closeUpdatePanel();
	} catch (error) {
		updateError.textContent = error.message;
		updateError.hidden = false;
		setTableMessage(`Update failed: ${error.message}`);
	} finally {
		savingId = null;
		updateSubmitButton.disabled = false;
		updateSubmitButton.textContent = "Save Changes";
		applyFilters();
	}
}

async function loadInventory() {
	setTableMessage("Loading inventory...");
	connectionStatus.textContent = "Contacting API";

	try {
		const response = await fetch("/inventory");

		if (!response.ok) {
			throw new Error(`Request failed with status ${response.status}`);
		}

		inventory = await response.json();
		setTableMessage("Live inventory loaded.");
		connectionStatus.textContent = "API connected";
		statusDot.style.background = "#10b981";
		statusDot.style.boxShadow = "0 0 0 6px rgba(16, 185, 129, 0.18)";

		renderCategoryOptions(inventory);
		applyFilters();
	} catch (error) {
		setTableMessage("Inventory could not be loaded.");
		connectionStatus.textContent = "API unavailable";
		statusDot.style.background = "#dc2626";
		statusDot.style.boxShadow = "0 0 0 6px rgba(220, 38, 38, 0.18)";
		inventoryBody.innerHTML = `
			<tr>
				<td class="empty-state" colspan="8">${escapeHtml(error.message)}</td>
			</tr>
		`;
		resultsCount.textContent = "0 rows";
		updateMetrics([]);
	}
}

// ── Create form ──────────────────────────────────────────────
const createHeader = document.getElementById("create-header");
const createForm = document.getElementById("create-form");
const createError = document.getElementById("create-error");

function toggleCreateForm() {
	const expanded = createForm.hidden === false;
	createForm.hidden = expanded;
	createHeader.setAttribute("aria-expanded", String(!expanded));
	createHeader.querySelector(".create-chevron").style.transform = expanded ? "" : "rotate(180deg)";
}

createHeader.addEventListener("click", toggleCreateForm);
createHeader.addEventListener("keydown", (event) => {
	if (event.key === "Enter" || event.key === " ") {
		event.preventDefault();
		toggleCreateForm();
	}
});

async function createInventoryItem(event) {
	event.preventDefault();

	const data = {
		name: createForm.elements["name"].value.trim(),
		category: createForm.elements["category"].value.trim(),
		sku: createForm.elements["sku"].value.trim(),
		price: parseFloat(createForm.elements["price"].value),
		quantity: parseInt(createForm.elements["quantity"].value ?? "0", 10),
		description: createForm.elements["description"].value.trim() || null,
	};

	const submitButton = createForm.querySelector(".form-submit");
	submitButton.disabled = true;
	submitButton.textContent = "Adding...";
	createError.hidden = true;

	try {
		const response = await fetch("/inventory", {
			method: "POST",
			headers: { "Content-Type": "application/json" },
			body: JSON.stringify(data),
		});

		if (!response.ok) {
			const payload = await response.json().catch(() => null);
			const detail = payload?.detail ?? `Request failed with status ${response.status}`;
			throw new Error(detail);
		}

		const created = await response.json();
		inventory.unshift(created);
		renderCategoryOptions(inventory);
		applyFilters();
		setTableMessage(`${created.name} added to inventory.`);
		createForm.reset();
		toggleCreateForm();
	} catch (error) {
		createError.textContent = error.message;
		createError.hidden = false;
	} finally {
		submitButton.disabled = false;
		submitButton.textContent = "Add Item";
	}
}

createForm.addEventListener("submit", createInventoryItem);
updateForm.addEventListener("submit", modifyInventoryItem);
updateCancelButton.addEventListener("click", closeUpdatePanel);
updateCancelTopButton.addEventListener("click", closeUpdatePanel);

// ─────────────────────────────────────────────────────────────
categoryFilter.addEventListener("change", applyFilters);
searchInput.addEventListener("input", applyFilters);
inventoryBody.addEventListener("click", (event) => {
	const editButton = event.target.closest("[data-edit-id]");

	if (editButton) {
		const editId = Number.parseInt(editButton.dataset.editId ?? "", 10);

		if (Number.isNaN(editId)) {
			setTableMessage("Edit action is missing a valid inventory ID.");
			return;
		}

		const editItem = inventory.find((inventoryItem) => inventoryItem.id === editId);

		if (!editItem) {
			setTableMessage("Selected inventory row could not be found.");
			return;
		}

		openUpdatePanel(editItem);
		return;
	}

	const deleteButton = event.target.closest("[data-delete-id]");

	if (!deleteButton) {
		return;
	}

	const id = Number.parseInt(deleteButton.dataset.deleteId ?? "", 10);

	if (Number.isNaN(id)) {
		setTableMessage("Delete action is missing a valid inventory ID.");
		return;
	}

	deleteInventoryItem(id);
});
window.addEventListener("DOMContentLoaded", loadInventory);
