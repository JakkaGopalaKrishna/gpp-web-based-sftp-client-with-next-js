import { NextRequest, NextResponse } from 'next/server'
import { getSftpClient } from '@/lib/sftp'

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url)
  const path = searchParams.get('path')

  if (!path) {
    return NextResponse.json({ error: 'Path parameter is required' }, { status: 400 })
  }

  try {
    const client = await getSftpClient()
    const sftp = await new Promise<any>((resolve, reject) => {
      client.sftp((err: any, sftp: any) => {
        if (err) reject(err)
        else resolve(sftp)
      })
    })

    const stat = await new Promise<any>((resolve, reject) => {
      sftp.stat(path, (err: any, stats: any) => {
        if (err) reject(err)
        else resolve(stats)
      })
    })

    const filename = path.split('/').pop() || 'file'
    const inline = searchParams.get('inline')

    const readStream = sftp.createReadStream(path)

    const response = new NextResponse(readStream as any, {
      status: 200,
      headers: {
        'Content-Type': 'application/octet-stream',
        'Content-Length': stat.size.toString(),
        ...(inline ? {} : { 'Content-Disposition': `attachment; filename="${filename}"` }),
      },
    })

    // Handle abort
    request.signal.addEventListener('abort', () => {
      readStream.destroy()
    })

    return response
  } catch (error: any) {
    console.error(error)
    if (error.code === 'ENOENT') {
      return NextResponse.json({ error: 'File not found' }, { status: 404 })
    }
    if (error.code === 'EACCES') {
      return NextResponse.json({ error: 'Permission denied' }, { status: 403 })
    }
    return NextResponse.json({ error: 'Failed to download file' }, { status: 500 })
  }
}