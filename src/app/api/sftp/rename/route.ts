import { NextRequest, NextResponse } from 'next/server'
import { getSftpClient } from '@/lib/sftp'

export async function PATCH(request: NextRequest) {
  const { fromPath, toPath } = await request.json()

  if (!fromPath || !toPath) {
    return NextResponse.json({ error: 'fromPath and toPath are required' }, { status: 400 })
  }

  try {
    const client = await getSftpClient()
    const sftp = await new Promise<any>((resolve, reject) => {
      client.sftp((err: any, sftp: any) => {
        if (err) reject(err)
        else resolve(sftp)
      })
    })

    await new Promise<void>((resolve, reject) => {
      sftp.rename(fromPath, toPath, (err: any) => {
        if (err) reject(err)
        else resolve()
      })
    })

    return NextResponse.json({ message: 'Resource renamed successfully', fromPath, toPath })
  } catch (error: any) {
    console.error(error)
    if (error.code === 'ENOENT') {
      return NextResponse.json({ error: 'Source not found' }, { status: 404 })
    }
    if (error.code === 'EACCES') {
      return NextResponse.json({ error: 'Permission denied' }, { status: 403 })
    }
    return NextResponse.json({ error: 'Failed to rename resource' }, { status: 500 })
  }
}