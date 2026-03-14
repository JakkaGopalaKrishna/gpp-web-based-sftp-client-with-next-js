# Web-Based SFTP Client

A secure, browser-based SFTP file manager built with **Next.js**, **Node.js**, and **Docker Compose**. This project demonstrates a production-ready approach to safely interact with an SFTP server from a web browser by keeping all SSH/SFTP credentials and operations on the server-side.

---

## 🚀 Key Features

- **Secure SFTP proxy API** (no credentials ever exposed to the browser)
- **Streaming downloads** that avoid buffering large files in server memory
- **Upload progress bar** via `XMLHttpRequest` (required for real-time progress updates)
- **Directory navigation** (tree view + breadcrumb navigation)
- **File preview panel** for text and image files
- **File operations**: list, download, upload, delete, rename/move
- **Docker Compose setup** includes a local test SFTP server (atmoz/sftp)

---

## 🧱 Architecture Overview

### Frontend (Next.js + React)

- Renders directory tree and file listing
- Uses client-side fetching + React Suspense for smooth UX
- Builds a preview panel (text + images) and status indicators

### Backend (Next.js Route Handlers)

- Implements API endpoints under `/api/sftp/*`
- Manages `ssh2` SFTP client connection (singleton pattern)
- Streams file contents from/to SFTP to avoid memory spikes
- Enforces limits (100MB upload cap) and sanitizes inputs

### Docker Compose

- `sftp`: `atmoz/sftp` test server configured with a fixed user
- `app`: Next.js application running inside a container

---

## 🧩 Environment Variables

Copy `.env.example` to `.env.local` and update as needed.

```env
SFTP_HOST=sftp
SFTP_PORT=22
SFTP_USER=testuser
SFTP_PASSWORD=testpass
NEXT_PUBLIC_API_BASE_URL=http://localhost:3000
```

> Note: `NEXT_PUBLIC_API_BASE_URL` is used by the frontend to build API URLs.

---

## 🐳 Running the Project

```bash
docker-compose up --build
```

Then open:

- App: http://localhost:3000

The `app` service will wait for the `sftp` service to become healthy before starting.

---

## 🔧 API Endpoints

All API endpoints live under `/api/sftp`.

### ✅ List directory contents

- **GET** `/api/sftp/list?path=/upload`

Response: `200` with an array of items:

```json
[
  {
    "name": "example.txt",
    "type": "-",
    "size": 1234,
    "modifyTime": 1680000000000,
    "rights": {"user": "rw-", "group": "r--", "other": "r--"}
  }
]
```

### ✅ Download file (streamed)

- **GET** `/api/sftp/download?path=/upload/example.txt`

Headers:
- `Content-Type: application/octet-stream`
- `Content-Disposition: attachment; filename="example.txt"`
- `Content-Length: <size>`

### ✅ Upload file (multipart/form-data)

- **POST** `/api/sftp/upload`

Form fields:
- `path` (string): destination directory (e.g., `/upload`)
- `file` (file): file to upload

Limits:
- Max upload size: 100MB (responds `413` if exceeded)

### ✅ Delete file or empty directory

- **DELETE** `/api/sftp/delete?path=/upload/example.txt`

### ✅ Rename / move file or directory

- **PATCH** `/api/sftp/rename`

Body:

```json
{ "fromPath": "/upload/old.txt", "toPath": "/upload/new.txt" }
```

---

## 🧪 Testing & Validation

### Verify the SFTP server is running

```bash
docker-compose ps
```

### Test list API

```bash
curl "http://localhost:3000/api/sftp/list?path=/upload"
```

### Test download API

```bash
curl -OJ "http://localhost:3000/api/sftp/download?path=/upload/test-download.txt"
```

### Test upload API

```bash
curl -F "path=/upload" -F "file=@./local-file.txt" http://localhost:3000/api/sftp/upload
```

---

## 📦 Submission Files

- `docker-compose.yml`
- `Dockerfile`
- `.env.example`
- `submission.json`
- `src/` or `app/` (application source)
- `README.md`

---

If you want additional functionality (like drag-and-drop, directory creation, auth, or token-based API access), just ask and I can help extend this setup.
