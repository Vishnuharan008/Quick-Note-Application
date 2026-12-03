const form = document.getElementById("noteForm");
const titleInput = document.getElementById("title");
const contentInput = document.getElementById("content");
const notesList = document.getElementById("notesList");
const emptyState = document.getElementById("emptyState");
const noteCount = document.getElementById("noteCount");
const message = document.getElementById("message");
const saveBtn = document.getElementById("saveBtn");
const cancelBtn = document.getElementById("cancelBtn");
const searchInput = document.getElementById("searchInput");
const charCount = document.getElementById("charCount");
const editorHeading = document.getElementById("editorHeading");

let editingId = null;
let allNotes = [];

contentInput.addEventListener("input", () => {
    charCount.textContent = `${contentInput.value.length} characters`;
});

function showMessage(text, error = false) {
    message.textContent = text;
    message.style.color = error ? "#d64d4d" : "#21996b";
}

async function loadNotes() {
    try {
        const response = await fetch("/api/notes");
        if (!response.ok) throw new Error("Unable to load notes");
        allNotes = await response.json();
        renderNotes();
    } catch (error) {
        showMessage(error.message, true);
    }
}

function renderNotes() {
    const query = searchInput.value.toLowerCase().trim();

    const filtered = allNotes.filter(note =>
        note.title.toLowerCase().includes(query) ||
        note.content.toLowerCase().includes(query)
    );

    notesList.replaceChildren();
    noteCount.textContent = `${allNotes.length} NOTES`;
    emptyState.style.display = filtered.length ? "none" : "block";

    if (!filtered.length) {
        emptyState.querySelector("h3").textContent =
            allNotes.length ? "No matching notes" : "No notes yet";
        emptyState.querySelector("p").textContent =
            allNotes.length ? "Try another search." :
            "Your saved notes will appear here. Create your first note!";
    }

    filtered.forEach(note => {
        const card = document.createElement("article");
        card.className = "note-card";

        const top = document.createElement("div");
        top.className = "note-top";

        const details = document.createElement("div");
        const heading = document.createElement("h4");
        heading.textContent = note.title;

        const date = document.createElement("span");
        date.className = "note-date";
        date.textContent = `Updated: ${note.updated_at}`;

        details.append(heading, date);

        const actions = document.createElement("div");
        actions.className = "note-actions";

        const edit = document.createElement("button");
        edit.textContent = "✎ Edit";
        edit.addEventListener("click", () => editNote(note));

        const remove = document.createElement("button");
        remove.textContent = "Delete";
        remove.className = "delete-btn";
        remove.addEventListener("click", () => deleteNote(note.id));

        actions.append(edit, remove);
        top.append(details, actions);

        const body = document.createElement("p");
        body.className = "note-content";
        body.textContent = note.content;

        card.append(top, body);
        notesList.append(card);
    });
}

form.addEventListener("submit", async event => {
    event.preventDefault();

    const title = titleInput.value.trim();
    const content = contentInput.value.trim();

    if (!title || !content) {
        showMessage("Please enter a title and note.", true);
        return;
    }

    saveBtn.disabled = true;
    saveBtn.textContent = "Saving...";

    try {
        const url = editingId ?
            `/api/notes/${editingId}` : "/api/notes";

        const response = await fetch(url, {
            method: editingId ? "PUT" : "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ title, content })
        });

        const result = await response.json();
        if (!response.ok) throw new Error(result.error || "Unable to save");

        resetForm();
        showMessage(result.message);
        await loadNotes();

    } catch (error) {
        showMessage(error.message, true);
    } finally {
        saveBtn.disabled = false;
        saveBtn.textContent = editingId ? "Update Note" : "＋ Save Note";
    }
});

function editNote(note) {
    editingId = note.id;
    titleInput.value = note.title;
    contentInput.value = note.content;
    charCount.textContent = `${note.content.length} characters`;
    editorHeading.textContent = "Edit Your Note";
    saveBtn.textContent = "Update Note";
    cancelBtn.classList.remove("hidden");
    titleInput.focus();
    window.scrollTo({ top: 0, behavior: "smooth" });
}

async function deleteNote(id) {
    if (!confirm("Are you sure you want to delete this note?")) return;

    try {
        const response = await fetch(`/api/notes/${id}`, {
            method: "DELETE"
        });

        const result = await response.json();
        if (!response.ok) throw new Error(result.error || "Delete failed");

        if (editingId === id) resetForm();

        showMessage(result.message);
        await loadNotes();

    } catch (error) {
        showMessage(error.message, true);
    }
}

function resetForm() {
    editingId = null;
    form.reset();
    charCount.textContent = "0 characters";
    editorHeading.textContent = "Create a Note";
    saveBtn.textContent = "＋ Save Note";
    cancelBtn.classList.add("hidden");
}

cancelBtn.addEventListener("click", resetForm);
searchInput.addEventListener("input", renderNotes);

loadNotes();
