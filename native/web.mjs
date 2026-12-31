// Builds the website as plain files and puts them into www/ for the installed apps.
import { execSync } from 'node:child_process'
import { cpSync, rmSync } from 'node:fs'

const root = new URL('../', import.meta.url), www = new URL('www/', import.meta.url)
execSync('npm run build', { cwd: root, stdio: 'inherit', env: { ...process.env, APP_BUILD: '1' } })
rmSync(www, { recursive: true, force: true })
cpSync(new URL('out/', root), www, { recursive: true })
