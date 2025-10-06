import React, { useEffect, useState, useRef } from "react";

/* ===========================
   Styles (injected)
   =========================== */
const injectedCSS = `
:root{--accent:#2b6cb0;--muted:#6b7280;--bg:#f7fafc;--card:#ffffff;--text:#0f172a;--radius:12px}
body.theme-dark{--accent:#60a5fa;--muted:#9ca3af;--bg:#0b1220;--card:#071024;--text:#e6eef8}
*{box-sizing:border-box}
html,body,#root{height:100%}
body{margin:0;font-family:Inter,Arial,sans-serif;background:var(--bg);color:var(--text);-webkit-font-smoothing:antialiased}
.container{max-width:1100px;margin:0 auto;padding:24px}
.header{display:flex;align-items:center;justify-content:space-between;padding:16px 0}
.brand{display:flex;gap:12px;align-items:center}
.logo{width:48px;height:48px;border-radius:10px;background:var(--accent);display:grid;place-items:center;color:#fff;font-weight:700}
.nav{display:flex;gap:12px}
.nav a{color:var(--muted);text-decoration:none;padding:8px;border-radius:8px}
.nav a:hover{color:var(--accent);background:rgba(43,108,176,0.06)}
.btn{padding:8px 14px;border-radius:10px;border:0;cursor:pointer;font-weight:600}
.btn-primary{background:var(--accent);color:#fff}
.btn-ghost{background:transparent;border:1px solid rgba(15,23,42,0.06)}
.card{background:var(--card);border-radius:var(--radius);padding:18px;box-shadow:0 6px 18px rgba(2,6,23,0.06)}
.hero{display:grid;grid-template-columns:1fr 420px;gap:24px;align-items:center;padding:32px 0}
.features{display:grid;grid-template-columns:repeat(3,1fr);gap:14px;margin:28px 0}
.courses-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:16px}
.course{padding:16px;border-radius:12px;background:var(--card);box-shadow:0 6px 18px rgba(2,6,23,0.03)}
.input, textarea{width:100%;padding:10px;border-radius:8px;border:1px solid #e6e9ee;background:transparent;color:var(--text)}
.footer{margin-top:28px;padding:18px 0;color:var(--muted);text-align:center}
.workspace{margin-top:20px}
.upload-area{border:2px dashed rgba(0,0,0,0.08);padding:18px;border-radius:12px;text-align:center;background:linear-gradient(180deg, rgba(255,255,255,0.02), transparent)}
.file-list{margin-top:12px}
.file-row{display:flex;justify-content:space-between;align-items:center;padding:10px;border-radius:8px;border:1px solid rgba(0,0,0,0.04);margin-bottom:8px;background:var(--card)}
.small{font-size:13px;color:var(--muted)}
.theme-toggle{display:flex;align-items:center;gap:8px;cursor:pointer;padding:8px;border-radius:999px;border:1px solid rgba(0,0,0,0.06)}
@media (max-width:900px){.hero{grid-template-columns:1fr}.features{grid-template-columns:repeat(2,1fr)}.courses-grid{grid-template-columns:repeat(2,1fr)}}
@media (max-width:600px){.features{grid-template-columns:1fr}.courses-grid{grid-template-columns:1fr}}
`;

/* ===========================
   IndexedDB helpers
   DB: edu_workspace
   Store: files (keyPath id)
   Each entry: { id, name, type, size, createdAt, blob, meta }
   =========================== */
function openDB() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open("edu_workspace", 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains("files")) {
        db.createObjectStore("files", { keyPath: "id", autoIncrement: true });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function addFileToDB(file, meta = {}) {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction("files", "readwrite");
    const store = tx.objectStore("files");
    const entry = {
      name: file.name,
      type: file.type,
      size: file.size,
      createdAt: new Date().toISOString(),
      blob: file,
      meta,
    };
    const req = store.add(entry);
    req.onsuccess = () => resolve({ id: req.result, ...entry });
    req.onerror = () => reject(req.error);
  });
}

async function listFilesFromDB() {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction("files", "readonly");
    const store = tx.objectStore("files");
    const req = store.getAll();
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function getFileFromDB(id) {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction("files", "readonly");
    const store = tx.objectStore("files");
    const req = store.get(id);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function deleteFileFromDB(id) {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction("files", "readwrite");
    const store = tx.objectStore("files");
    const req = store.delete(id);
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error);
  });
}

/* ===========================
   Sample data
   =========================== */
const sampleCourses = [
  { id: 1, title: "Intro to Web Development", length: "6 weeks", level: "Beginner", students: 1243 },
  { id: 2, title: "JavaScript Essentials", length: "4 weeks", level: "Beginner-Intermediate", students: 987 },
  { id: 3, title: "React for Beginners", length: "5 weeks", level: "Intermediate", students: 645 },
  { id: 4, title: "Data Structures in C", length: "8 weeks", level: "Intermediate", students: 332 },
  { id: 5, title: "Python for Data Science", length: "7 weeks", level: "Intermediate", students: 780 },
  { id: 6, title: "UI/UX Basics", length: "3 weeks", level: "Beginner", students: 254 },
];

/* ===========================
   Inject styles helper
   =========================== */
function injectStyles() {
  if (typeof document === "undefined") return;
  if (document.getElementById("edu-styles")) return;
  const style = document.createElement("style");
  style.id = "edu-styles";
  style.innerHTML = injectedCSS;
  document.head.appendChild(style);
}

/* ===========================
   File System Access: save workspace to chosen folder
   - Supports nested path if file.meta.path is present (e.g., "src/App.jsx")
   - Uses createWritable() to write blobs
   =========================== */
async function saveWorkspaceToDirectory(workspaceFiles, getFileFromDBFn) {
  if (!workspaceFiles || workspaceFiles.length === 0) {
    alert("No files in workspace to save.");
    return;
  }

  if (!window.showDirectoryPicker) {
    alert(
      "Your browser doesn't support saving folders directly. Use Chrome or Edge (latest). " +
      "Fallback: download files individually from the workspace list or use the server option."
    );
    return;
  }

  try {
    // Prompt the user to pick (or create) a directory
    const dirHandle = await window.showDirectoryPicker({ id: "edu-workspace-save", mode: "readwrite" });
    // Optionally create a timestamped subfolder to avoid overwriting
    const projectSubfolderName = `edu-workspace-${new Date().toISOString().replace(/[:.]/g, "-")}`;
    const projectDirHandle = await dirHandle.getDirectoryHandle(projectSubfolderName, { create: true });

    // For each file, create nested directories if meta.path exists, then write the file
    for (const meta of workspaceFiles) {
      try {
        const rec = await getFileFromDBFn(meta.id);
        if (!rec || !rec.blob) {
          console.warn("Record missing blob for", meta);
          continue;
        }

        // Determine remote path (supports nested 'meta.path')
        const remotePath = (meta.meta && meta.meta.path) ? meta.meta.path : rec.name;
        const parts = remotePath.split("/").filter(Boolean);

        // Walk/create subdirectories
        let curHandle = projectDirHandle;
        for (let i = 0; i < parts.length - 1; i++) {
          const part = parts[i];
          curHandle = await curHandle.getDirectoryHandle(part, { create: true });
        }

        const filename = parts[parts.length - 1];
        const fileHandle = await curHandle.getFileHandle(filename, { create: true });
        const writable = await fileHandle.createWritable();
        // If rec.blob is a File/Blob, write it directly
        await writable.write(rec.blob);
        await writable.close();
      } catch (innerErr) {
        console.error("Failed to write file:", meta, innerErr);
        // continue writing other files
      }
    }

    alert(`Workspace saved into folder "${projectSubfolderName}". You can open that folder in VS Code.`);
  } catch (err) {
    if (err.name === "AbortError") {
      // user cancelled picker
      console.info("Directory picker cancelled by user.");
      return;
    }
    console.error("Saving workspace failed:", err);
    alert("Saving workspace failed. See console for details.");
  }
}

/* ===========================
   Main App component
   =========================== */
export default function App() {
  // theme
  const [theme, setTheme] = useState(() => (typeof document !== "undefined" && document.body.classList.contains("theme-dark") ? "dark" : "light"));

  // workspace / files
  const [workspaceFiles, setWorkspaceFiles] = useState([]);
  const fileInputRef = useRef(null);
  const dropRef = useRef(null);
  const [uploading, setUploading] = useState(false);

  // courses / other simple state
  const [query, setQuery] = useState("");
  const [favorites, setFavorites] = useState(() => JSON.parse(localStorage.getItem("edu-favorites") || "[]"));
  const [enrolled, setEnrolled] = useState(() => JSON.parse(localStorage.getItem("edu-enrolled") || "[]"));
  const [modalCourse, setModalCourse] = useState(null);
  const [contact, setContact] = useState({ name: "", email: "", message: "" });

  useEffect(() => {
    injectStyles();
    document.documentElement.style.scrollBehavior = "smooth";
    const saved = localStorage.getItem("edu-theme");
    if (saved === "dark") {
      document.body.classList.add("theme-dark");
      setTheme("dark");
    }
    // initialize DB and load workspace files
    openDB().catch((e) => console.error("IndexedDB init failed", e));
    refreshWorkspace();
    if (!localStorage.getItem("edu-messages")) localStorage.setItem("edu-messages", JSON.stringify([]));
  }, []);

  async function refreshWorkspace() {
    try {
      const files = await listFilesFromDB();
      setWorkspaceFiles(files.map((f) => ({ id: f.id, name: f.name, size: f.size, type: f.type, createdAt: f.createdAt, meta: f.meta })));
    } catch (err) {
      console.error("Failed to list workspace files:", err);
    }
  }

  function toggleTheme() {
    const next = theme === "dark" ? "light" : "dark";
    setTheme(next);
    if (next === "dark") {
      document.body.classList.add("theme-dark");
      localStorage.setItem("edu-theme", "dark");
    } else {
      document.body.classList.remove("theme-dark");
      localStorage.setItem("edu-theme", "light");
    }
  }

  // file upload handling
  async function handleFilesSelected(filesList) {
    const files = Array.from(filesList || []);
    if (files.length === 0) return;
    setUploading(true);
    try {
      for (const f of files) {
        // If you want to preserve folder structure from the file input, you'd need the File System Access API's getAsFileSystemHandle(...)
        // For simple file uploads, we store as-is; you can set meta.path if you want a custom path.
        await addFileToDB(f, { path: f.webkitRelativePath || f.name }); // webkitRelativePath empty unless using directory upload from input with webkitdirectory
      }
      await refreshWorkspace();
      alert(`Uploaded ${files.length} file(s) to workspace.`);
    } catch (err) {
      console.error(err);
      alert("Upload failed. See console for details.");
    } finally {
      setUploading(false);
    }
  }

  function onFileInputChange(e) {
    handleFilesSelected(e.target.files);
    e.target.value = ""; // reset input
  }

  // drag & drop wiring
  useEffect(() => {
    const node = dropRef.current;
    if (!node) return;
    function onDragOver(e) { e.preventDefault(); node.style.opacity = "0.95"; }
    function onDragLeave() { node.style.opacity = "1"; }
    function onDrop(e) {
      e.preventDefault();
      node.style.opacity = "1";
      const dt = e.dataTransfer;
      if (dt && dt.files && dt.files.length) handleFilesSelected(dt.files);
    }
    node.addEventListener("dragover", onDragOver);
    node.addEventListener("dragleave", onDragLeave);
    node.addEventListener("drop", onDrop);
    return () => {
      node.removeEventListener("dragover", onDragOver);
      node.removeEventListener("dragleave", onDragLeave);
      node.removeEventListener("drop", onDrop);
    };
  }, []);

  async function handleDownload(id) {
    try {
      const rec = await getFileFromDB(id);
      if (!rec) return alert("File not found");
      const url = URL.createObjectURL(rec.blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = rec.name;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch (err) {
      console.error(err);
      alert("Download failed");
    }
  }

  async function handleDelete(id) {
    if (!confirm("Delete this file from workspace?")) return;
    try {
      await deleteFileFromDB(id);
      await refreshWorkspace();
    } catch (err) {
      console.error(err);
      alert("Delete failed");
    }
  }

  // course favorites/enroll/simple handlers
  function toggleFavorite(courseId) {
    const next = favorites.includes(courseId) ? favorites.filter((id) => id !== courseId) : [...favorites, courseId];
    setFavorites(next);
    localStorage.setItem("edu-favorites", JSON.stringify(next));
  }

  function openEnrollModal(course) { setModalCourse(course); }
  function closeModal() { setModalCourse(null); }
  function enroll(courseId) {
    if (!enrolled.includes(courseId)) {
      const next = [...enrolled, courseId];
      setEnrolled(next);
      localStorage.setItem("edu-enrolled", JSON.stringify(next));
    }
    closeModal();
    alert("Enrolled (saved locally).");
  }

  function handleContactSubmit(e) {
    e.preventDefault();
    const messages = JSON.parse(localStorage.getItem("edu-messages") || "[]");
    messages.push({ ...contact, at: new Date().toISOString() });
    localStorage.setItem("edu-messages", JSON.stringify(messages));
    alert(`Thanks ${contact.name || "Learner"}! Your message is saved (frontend demo).`);
    setContact({ name: "", email: "", message: "" });
  }

  const filteredCourses = sampleCourses.filter((c) => c.title.toLowerCase().includes(query.toLowerCase()));

  return (
    <div>
      <header className="container header" role="banner">
        <div className="brand">
          <div className="logo">E</div>
          <div>
            <div style={{ fontWeight: 700 }}>EduSphere</div>
            <div style={{ fontSize: 12, color: "var(--muted)" }}>Learn — Build — Grow</div>
          </div>
        </div>

        <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
          <nav className="nav" aria-label="Main navigation">
            <a href="#home">Home</a>
            <a href="#courses">Courses</a>
            <a href="#workspace">Workspace</a>
            <a href="#contact">Contact</a>
          </nav>

          <div
            className="theme-toggle"
            role="button"
            tabIndex={0}
            onClick={() => {
              const next = theme === "dark" ? "light" : "dark";
              setTheme(next);
              if (next === "dark") { document.body.classList.add("theme-dark"); localStorage.setItem("edu-theme", "dark"); }
              else { document.body.classList.remove("theme-dark"); localStorage.setItem("edu-theme", "light"); }
            }}
            onKeyDown={(e) => (e.key === "Enter" ? null : null)}
            title="Toggle theme"
          >
            <span style={{ fontWeight: 600, color: "var(--muted)" }}>{theme === "dark" ? "Dark" : "Light"}</span>
          </div>
        </div>
      </header>

      <main className="container">
        {/* Hero */}
        <section id="home" className="hero">
          <div className="hero-left">
            <h1>Interactive learning for modern students</h1>
            <p style={{ color: "var(--muted)" }}>Build real-world skills with practical courses — project-based, mentor-guided, and affordable.</p>
            <div style={{ marginTop: 12, display: "flex", gap: 12 }}>
              <a href="#courses" className="btn btn-primary" style={{ textDecoration: "none" }}>Browse Courses</a>
              <a href="#workspace" className="btn btn-ghost" style={{ textDecoration: "none" }}>Open Workspace</a>
            </div>
          </div>

          <aside className="card">
            <h3 style={{ marginTop: 0 }}>Featured Course</h3>
            <p style={{ color: "var(--muted)", marginBottom: 12 }}>React for Beginners</p>
            <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
              <div style={{ flex: 1 }}>
                <div style={{ fontWeight: 700 }}>5 weeks</div>
                <div style={{ fontSize: 13, color: "var(--muted)" }}>Project: Build a portfolio</div>
              </div>
              <div>
                <button className="btn btn-primary" onClick={() => openEnrollModal(sampleCourses[2])}>Start</button>
              </div>
            </div>
          </aside>
        </section>

        {/* Courses */}
        <section id="courses">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
            <h2 style={{ margin: 0 }}>Popular Courses</h2>
            <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
              <input placeholder="Search courses..." value={query} onChange={(e) => setQuery(e.target.value)} className="input" style={{ width: 220 }} />
              <div className="small">Favorites: <strong>{favorites.length}</strong> • Enrolled: <strong>{enrolled.length}</strong></div>
            </div>
          </div>

          <div className="courses-grid" aria-live="polite">
            {filteredCourses.map((c) => (
              <article className="course" key={c.id}>
                <div style={{ display: "flex", justifyContent: "space-between" }}>
                  <h4>{c.title}</h4>
                  <button className="btn" onClick={() => toggleFavorite(c.id)} aria-pressed={favorites.includes(c.id)}>{favorites.includes(c.id) ? "★" : "☆"}</button>
                </div>
                <div style={{ fontSize: 13, color: "var(--muted)" }}>{c.level} • {c.length}</div>
                <p style={{ marginTop: 12 }}>Short description of what the student will build and learn in this course.</p>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: 12 }}>
                  <div style={{ fontSize: 13, color: "var(--muted)" }}>{c.students} learners</div>
                  <div style={{ display: "flex", gap: 8 }}>
                    <button className="btn btn-primary" onClick={() => openEnrollModal(c)}>Enroll</button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </section>

        {/* Workspace */}
        <section id="workspace" className="workspace">
          <h2>Workspace — Upload project files</h2>

          <div ref={dropRef} className="upload-area card" style={{ marginTop: 12 }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "center", flexDirection: "column", gap: 8 }}>
              <div style={{ fontWeight: 700 }}>Drag & drop files here</div>
              <div className="small">or</div>
              <div style={{ display: "flex", gap: 8 }}>
                <input ref={fileInputRef} type="file" multiple onChange={onFileInputChange} style={{ display: "none" }} id="fileInput" />
                <label htmlFor="fileInput" className="btn btn-primary" onClick={() => fileInputRef.current && fileInputRef.current.click()}>Choose files</label>
                <button className="btn btn-ghost" onClick={refreshWorkspace}>Refresh list</button>
                <button
                  className="btn"
                  onClick={() => saveWorkspaceToDirectory(workspaceFiles, getFileFromDB)}
                  title="Save workspace into a folder on your disk (Chrome/Edge)"
                >
                  Save workspace to folder
                </button>
              </div>
              <div className="small" style={{ marginTop: 8 }}>Files are stored locally in your browser (IndexedDB). Use Download to get them back or Save workspace to folder to write to disk.</div>
            </div>
          </div>

          <div className="file-list">
            {workspaceFiles.length === 0 ? (
              <div className="small card" style={{ marginTop: 12, padding: 12 }}>No files uploaded yet.</div>
            ) : (
              workspaceFiles.map((f) => (
                <div key={f.id} className="file-row">
                  <div>
                    <div style={{ fontWeight: 700 }}>{f.name}</div>
                    <div className="small">{(f.size / 1024).toFixed(1)} KB • {new Date(f.createdAt).toLocaleString()}</div>
                  </div>
                  <div style={{ display: "flex", gap: 8 }}>
                    <button className="btn btn-ghost" onClick={() => handleDownload(f.id)}>Download</button>
                    <button className="btn" onClick={() => handleDelete(f.id)}>Delete</button>
                  </div>
                </div>
              ))
            )}
          </div>
        </section>

        {/* Contact */}
        <section id="contact" style={{ marginTop: 20 }}>
          <h3>Contact</h3>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 360px", gap: 16, marginTop: 12 }}>
            <form className="card" onSubmit={handleContactSubmit}>
              <label style={{ display: "block", marginBottom: 8 }}>Name<input className="input" value={contact.name} onChange={(e) => setContact({ ...contact, name: e.target.value })} required /></label>
              <label style={{ display: "block", marginBottom: 8 }}>Email<input type="email" className="input" value={contact.email} onChange={(e) => setContact({ ...contact, email: e.target.value })} required /></label>
              <label style={{ display: "block", marginBottom: 8 }}>Message<textarea className="input" value={contact.message} onChange={(e) => setContact({ ...contact, message: e.target.value })} required /></label>
              <div style={{ display: "flex", justifyContent: "flex-end" }}><button type="submit" className="btn btn-primary">Send</button></div>
            </form>

            <aside className="card">
              <h4 style={{ marginTop: 0 }}>Workspace tips</h4>
              <p className="small">Use the workspace to upload project files (zips, code files, assets). Files are saved locally — they do not leave your browser unless you save them to disk or upload to a server.</p>
              <p className="small">If you want server-side uploads (to share files across machines), I can add an Express / Firebase example.</p>
            </aside>
          </div>
        </section>

        <footer className="footer">
          <div style={{ maxWidth: 800, margin: "0 auto" }}>© {new Date().getFullYear()} EduSphere — Built with ❤️ using React</div>
        </footer>
      </main>

      {/* Enroll Modal */}
      {modalCourse && (
        <div className="card" style={{ position: "fixed", inset: 0, display: "grid", placeItems: "center", background: "rgba(0,0,0,0.4)" }} onClick={closeModal}>
          <div style={{ width: 720, maxWidth: "92%", background: "var(--card)", padding: 18, borderRadius: 12 }} onClick={(e) => e.stopPropagation()}>
            <h3 style={{ marginTop: 0 }}>Enroll — {modalCourse.title}</h3>
            <p style={{ color: "var(--muted)" }}>{modalCourse.level} • {modalCourse.length}</p>
            <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, marginTop: 18 }}>
              <button className="btn btn-ghost" onClick={closeModal}>Cancel</button>
              <button className="btn btn-primary" onClick={() => enroll(modalCourse.id)}>Confirm Enroll</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
