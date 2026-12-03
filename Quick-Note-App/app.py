from flask import Flask, request, jsonify, render_template
import sqlite3
from datetime import datetime

app = Flask(__name__)
DATABASE = "notes.db"

def get_db():
    db = sqlite3.connect(DATABASE)
    db.row_factory = sqlite3.Row
    return db

def initialize_database():
    with get_db() as db:
        db.execute("""
        CREATE TABLE IF NOT EXISTS notes (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            title TEXT NOT NULL,
            content TEXT NOT NULL,
            created_at TEXT NOT NULL,
            updated_at TEXT NOT NULL
        )
        """)

@app.route("/")
def home():
    return render_template("index.html")

@app.route("/api/notes", methods=["GET"])
def get_notes():
    with get_db() as db:
        notes = db.execute(
            "SELECT * FROM notes ORDER BY id DESC"
        ).fetchall()
    return jsonify([dict(n) for n in notes])

@app.route("/api/notes", methods=["POST"])
def create_note():
    data = request.get_json(silent=True) or {}
    title = str(data.get("title", "")).strip()
    content = str(data.get("content", "")).strip()

    if not title or not content:
        return jsonify({"error": "Title and content are required"}), 400

    now = datetime.now().strftime("%d %b %Y, %I:%M %p")

    with get_db() as db:
        cursor = db.execute(
            "INSERT INTO notes (title, content, created_at, updated_at) VALUES (?, ?, ?, ?)",
            (title, content, now, now)
        )

    return jsonify({
        "message": "Note saved successfully",
        "id": cursor.lastrowid
    }), 201

@app.route("/api/notes/<int:note_id>", methods=["PUT"])
def update_note(note_id):
    data = request.get_json(silent=True) or {}
    title = str(data.get("title", "")).strip()
    content = str(data.get("content", "")).strip()

    if not title or not content:
        return jsonify({"error": "Title and content are required"}), 400

    now = datetime.now().strftime("%d %b %Y, %I:%M %p")

    with get_db() as db:
        cursor = db.execute(
            "UPDATE notes SET title=?, content=?, updated_at=? WHERE id=?",
            (title, content, now, note_id)
        )

    if cursor.rowcount == 0:
        return jsonify({"error": "Note not found"}), 404

    return jsonify({"message": "Note updated successfully"})

@app.route("/api/notes/<int:note_id>", methods=["DELETE"])
def delete_note(note_id):
    with get_db() as db:
        cursor = db.execute(
            "DELETE FROM notes WHERE id=?",
            (note_id,)
        )

    if cursor.rowcount == 0:
        return jsonify({"error": "Note not found"}), 404

    return jsonify({"message": "Note deleted successfully"})

if __name__ == "__main__":
    initialize_database()
    print("Quick Note Application Started!")
    app.run(debug=True)
