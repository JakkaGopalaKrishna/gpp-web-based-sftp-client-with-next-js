import { NextRequest, NextResponse } from 'next/server'
import { getSftpClient } from '@/lib/sftp'

export async function DELETE(request: NextRequest) {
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

    if (stat.isDirectory()) {
      await new Promise<void>((resolve, reject) => {
        sftp.rmdir(path, (err: any) => {
          if (err) reject(err)
          else resolve()
        })
      })
    } else {
      await new Promise<void>((resolve, reject) => {
        sftp.unlink(path, (err: any) => {
          if (err) reject(err)
          else resolve()
        })
      })
    }

    return NextResponse.json({ message: 'Resource deleted successfully', path })
  } catch (error: any) {
    console.error(error)
    if (error.code === 'ENOENT') {
      return NextResponse.json({ error: 'Resource not found' }, { status: 404 })
    }
    if (error.code === 'EACCES') {
      return NextResponse.json({ error: 'Permission denied' }, { status: 403 })
    }
    return NextResponse.json({ error: 'Failed to delete resource' }, { status: 500 })
  }
}