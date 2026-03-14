'use client'

import { useState, useEffect, Suspense } from 'react'

type FileItem = {
  name: string
  type: 'd' | '-' | 'l'
  size: number
  modifyTime: number
  rights: {
    user: string
    group: string
    other: string
  }
}

export default function Home() {
  const [currentPath, setCurrentPath] = useState('/upload')
  const [files, setFiles] = useState<FileItem[]>([])
  const [loading, setLoading] = useState(false)
  const [selectedFile, setSelectedFile] = useState<FileItem | null>(null)
  const [uploadProgress, setUploadProgress] = useState(0)
  const [previewContent, setPreviewContent] = useState('')

  useEffect(() => {
    loadFiles(currentPath)
  }, [currentPath])

  useEffect(() => {
    if (selectedFile && selectedFile.type === '-' && selectedFile.name.endsWith('.txt')) {
      fetch(`/api/sftp/download?path=${encodeURIComponent(`${currentPath}/${selectedFile.name}`)}&inline=yes`)
        .then(r => r.text())
        .then(setPreviewContent)
        .catch(() => setPreviewContent('Error loading preview'))
    } else {
      setPreviewContent('')
    }
  }, [selectedFile, currentPath])

  const loadFiles = async (path: string) => {
    setLoading(true)
    try {
      const res = await fetch(`/api/sftp/list?path=${encodeURIComponent(path)}`)
      if (res.ok) {
        const data = await res.json()
        setFiles(data)
      } else {
        alert('Error loading files')
      }
    } catch (error) {
      console.error(error)
      alert('Error loading files')
    }
    setLoading(false)
  }

  const handleFileClick = (file: FileItem) => {
    if (file.type === 'd') {
      setCurrentPath(`${currentPath}/${file.name}`)
    } else {
      setSelectedFile(file)
    }
  }

  const handleUpload = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const formData = new FormData(event.currentTarget)
    formData.set('path', currentPath)

    const xhr = new XMLHttpRequest()
    xhr.open('POST', '/api/sftp/upload')
    xhr.upload.addEventListener('progress', (e) => {
      if (e.lengthComputable) {
        setUploadProgress((e.loaded / e.total) * 100)
      }
    })
    xhr.addEventListener('load', () => {
      if (xhr.status === 201) {
        loadFiles(currentPath)
        setUploadProgress(0)
      } else {
        alert('Upload failed')
      }
    })
    xhr.send(formData)
  }

  const breadcrumbs = currentPath.split('/').filter(Boolean)

  return (
    <div className="flex h-screen">
      <div className="w-1/4 p-4 border-r" data-test-id="directory-tree">
        <h2>Directories</h2>
        <ul>
          {files.filter(f => f.type === 'd').map(f => (
            <li key={f.name} onClick={() => handleFileClick(f)} className="cursor-pointer">
              {f.name}
            </li>
          ))}
        </ul>
      </div>
      <div className="flex-1 flex flex-col">
        <div className="p-4 border-b" data-test-id="breadcrumbs">
          <button onClick={() => setCurrentPath('/upload')}>Home</button>
          {breadcrumbs.map((crumb, i) => (
            <span key={i}> / <button onClick={() => setCurrentPath('/' + breadcrumbs.slice(0, i+1).join('/'))}>{crumb}</button></span>
          ))}
        </div>
        <div className="flex-1 p-4" data-test-id="file-list-view">
          <form onSubmit={handleUpload}>
            <input type="file" name="file" required />
            <button type="submit">Upload</button>
            {uploadProgress > 0 && <progress value={uploadProgress} max="100" data-test-id="upload-progress-bar"></progress>}
          </form>
          <Suspense fallback={<div>Loading...</div>}>
            {loading ? <div>Loading...</div> : (
              <ul>
                {files.map(f => (
                  <li key={f.name} onClick={() => handleFileClick(f)} className="cursor-pointer" data-test-id={f.type === 'd' ? 'dir-item' : 'file-item'}>
                    {f.type === 'd' ? '[DIR]' : '[FILE]'} {f.name}
                  </li>
                ))}
              </ul>
            )}
          </Suspense>
        </div>
      </div>
      <div className="w-1/4 p-4 border-l" data-test-id="preview-panel">
        {selectedFile && (
          <div>
            <h3>{selectedFile.name}</h3>
            <p>Size: {selectedFile.size}</p>
            <p>Modified: {new Date(selectedFile.modifyTime).toLocaleString()}</p>
            <button className="border-1 border-blue" onClick={() => window.open(`/api/sftp/download?path=${encodeURIComponent(`${currentPath}/${selectedFile.name}`)}`)}>Download ⬇️</button>
            <br></br>
            <button  className="border-1 border-red"
            onClick={async () => {
              if (confirm('Delete?')) {
                const res = await fetch(`/api/sftp/delete?path=${encodeURIComponent(`${currentPath}/${selectedFile.name}`)}`, { method: 'DELETE' })
                if (res.ok) {
                  loadFiles(currentPath)
                  setSelectedFile(null)
                }
              }
            }}>Delete 🗑️</button>
            {previewContent && <pre data-test-id="preview-text">{previewContent}</pre>}
            {selectedFile.name.match(/\.(png|jpg|jpeg|gif)$/i) && <img src={`/api/sftp/download?path=${encodeURIComponent(`${currentPath}/${selectedFile.name}`)}&inline=yes`} alt={selectedFile.name} data-test-id="preview-image" />}
            {!previewContent && !selectedFile.name.match(/\.(png|jpg|jpeg|gif)$/i) && <div data-test-id="preview-unsupported">Unsupported file type. <button onClick={() => window.open(`/api/sftp/download?path=${encodeURIComponent(`${currentPath}/${selectedFile.name}`)}`)}>Download</button></div>}
          </div>
        )}
      </div>
    </div>
  )
}