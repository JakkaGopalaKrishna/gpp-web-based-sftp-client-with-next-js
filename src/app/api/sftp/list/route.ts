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

    const list = await new Promise<any[]>((resolve, reject) => {
      sftp.readdir(path, (err: any, list: any[]) => {
        if (err) reject(err)
        else resolve(list)
      })
    })

    const files = list.map(item => ({
      name: item.filename,
      type: item.longname[0] === 'd' ? 'd' : item.longname[0] === 'l' ? 'l' : '-',
      size: item.attrs.size,
      modifyTime: item.attrs.mtime * 1000,
      rights: {
        user: item.longname.slice(1, 4),
        group: item.longname.slice(4, 7),
        other: item.longname.slice(7, 10),
      }
    }))

    return NextResponse.json(files)
  } catch (error: any) {
    console.error(error)
    if (error.code === 'ENOENT') {
      return NextResponse.json({ error: 'Directory not found' }, { status: 404 })
    }
    if (error.code === 'EACCES') {
      return NextResponse.json({ error: 'Permission denied' }, { status: 403 })
    }
    return NextResponse.json({ error: 'Failed to list directory' }, { status: 500 })
  }
}