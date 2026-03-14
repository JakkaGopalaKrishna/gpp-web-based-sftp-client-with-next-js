import { NextRequest, NextResponse } from 'next/server'
import { getSftpClient } from '@/lib/sftp'

export async function POST(request: NextRequest) {
  const formData = await request.formData()
  const path = formData.get('path') as string
  const file = formData.get('file') as File

  if (!path || !file) {
    return NextResponse.json({ error: 'Path and file are required' }, { status: 400 })
  }

  if (file.size > 100 * 1024 * 1024) {
    return NextResponse.json({ error: 'File too large' }, { status: 413 })
  }

  try {
    const client = await getSftpClient()
    const sftp = await new Promise<any>((resolve, reject) => {
      client.sftp((err: any, sftp: any) => {
        if (err) reject(err)
        else resolve(sftp)
      })
    })

    const fullPath = `${path}/${file.name}`
    const writeStream = sftp.createWriteStream(fullPath)
    const buffer = await file.arrayBuffer()
    writeStream.write(Buffer.from(buffer))
    writeStream.end()

    await new Promise<void>((resolve, reject) => {
      writeStream.on('close', resolve)
      writeStream.on('error', reject)
    })

    return NextResponse.json({ message: 'File uploaded successfully', filePath: fullPath }, { status: 201 })
  } catch (error: any) {
    console.error(error)
    return NextResponse.json({ error: 'Upload failed' }, { status: 500 })
  }
}