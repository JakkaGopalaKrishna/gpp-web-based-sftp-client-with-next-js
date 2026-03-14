import { Client } from 'ssh2'

let sftpClient: Client | null = null

export function getSftpClient(): Promise<Client> {
  if (sftpClient) {
    return Promise.resolve(sftpClient)
  }

  return new Promise((resolve, reject) => {
    const client = new Client()
    client.on('ready', () => {
      sftpClient = client
      resolve(client)
    }).on('error', (err: any) => {
      sftpClient = null
      reject(err)
    }).connect({
      host: process.env.SFTP_HOST!,
      port: parseInt(process.env.SFTP_PORT || '22'),
      username: process.env.SFTP_USER!,
      password: process.env.SFTP_PASSWORD!,
    })
  })
}

export function closeSftpClient() {
  if (sftpClient) {
    sftpClient.end()
    sftpClient = null
  }
}