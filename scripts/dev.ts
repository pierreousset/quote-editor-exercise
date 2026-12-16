// Lance l'API locale et le serveur Vite dans le même terminal.
// Ctrl+C arrête les deux.

import { spawn, type ChildProcess } from 'node:child_process'

const run = (name: string, command: string, args: string[]) => {
  const child = spawn(command, args, {
    stdio: ['ignore', 'pipe', 'pipe'],
    shell: process.platform === 'win32',
  })
  const prefix = `[${name}] `
  const forward = (stream: NodeJS.WritableStream) => (data: Buffer) => {
    for (const line of data.toString().split('\n')) {
      if (line.trim()) stream.write(prefix + line + '\n')
    }
  }
  child.stdout?.on('data', forward(process.stdout))
  child.stderr?.on('data', forward(process.stderr))
  return child
}

const children: ChildProcess[] = [
  run('api', process.execPath, ['server/index.ts']),
  run('web', 'yarn', ['-s', 'start']),
]

const stop = (code = 0) => {
  for (const child of children) child.kill()
  process.exit(code)
}

for (const child of children) {
  child.on('exit', (code) => stop(code ?? 0))
}
process.on('SIGINT', () => stop())
process.on('SIGTERM', () => stop())
