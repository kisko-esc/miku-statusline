// Como entiende lo que se ejecuta en el terminal, lo que se le pide con /miku y las fechas.
import { expect, test } from 'claude-code/testing'
import { hoy, saludo } from './fechas'
import type { Gesto } from './frames'
import { deHerramienta } from './hechos'
import { cualIdioma, fijaIdioma } from './idioma'
import { ayudaDiva, entiende } from './orden'

const ORDENES: Partial<Record<Gesto, string[]>> = {
  buscar: ['ls', 'ls -la /var', 'cd web && git status', 'git log --oneline | head', 'cat a.txt | wc -l', 'Get-Content a.txt', 'rg hola src', 'cd /x; grep -rn a .'],
  probar: ['npm test', 'npm run test:unit', 'pytest -q', 'python -m pytest tests', 'npx tsc --noEmit', 'npx vitest run', 'node_modules/.bin/eslint .', 'cargo test', 'php artisan test', 'claude plugin validate .', 'cd web && timeout 60 pytest'],
  instalar: ['npm install', 'npm i -D vite', 'pip install requests', 'python -m pip install x', 'sudo apt-get update && sudo apt-get install -y nginx', 'winget install Git.Git', 'git clone https://a.es/b', 'git pull', 'docker compose up -d', 'composer install'],
  llamar: ['ssh web uptime', 'ssh web "npm install && pytest"', 'ssh.exe -p 22 root@a.es ls', 'scp a.txt web:/tmp', 'rsync -a a b', 'mysql -u root -e "select 1"', 'cat a.sql | ssh web mysql'],
  cohete: ['git push', 'git -C web push origin main', 'git add . && git commit -m "x" && git push', 'gh pr create --fill', 'docker push a/b', './deploy.sh', 'npm publish', 'kubectl apply -f a.yml'],
  navegar: ['curl -s https://a.es', 'wget a.es/b.zip', 'Invoke-WebRequest https://a.es', 'ping -n 1 a.es'],
  comando: ['make', 'python a.py', 'node a.js', 'mkdir x', 'echo "npm install"', 'rm -rf x', 'python catalogo.py', 'git commit -m "push"'],
}
for (const [gesto, ordenes] of Object.entries(ORDENES))
  test(`las ordenes de ${gesto}`, () => {
    for (const texto of ordenes!) for (const herramienta of ['Bash', 'PowerShell']) expect([texto, deHerramienta(herramienta, texto)]).toEqual([texto, gesto])
  })

test('una orden enorme no la entretiene', () => {
  const t = performance.now()
  for (const x of ['a '.repeat(100_000), 'git -c '.repeat(20_000), 'A=1 '.repeat(30_000), '; sudo '.repeat(20_000)]) deHerramienta('Bash', x)
  expect(performance.now() - t < 1500).toBe(true)
})

test('lo que se le pide', () => {
  const que = (t: string) => {
    const p = entiende(t)
    return p.que === 'gesto' ? p.gesto : p.que
  }
  for (const [t, es] of [
    ['', 'ayuda'], ['  ', 'ayuda'], ['ayuda', 'ayuda'], ['baila', 'baile'], ['Baila!', 'baile'], ['bailar', 'baile'], ['té', 'te'], ['te', 'te'], ['un té', 'te'], ['toma un te', 'te'], ['saluda', 'saludar'],
    ['pasea', 'pasea'], ['sal', 'pasea'], ['date un paseo', 'pasea'], ['quieta', 'quieta'], ['libre', 'libre'], ['duerme', 'dormir'], ['a dormir', 'dormir'], ['lee un libro', 'leer'], ['juega', 'jugar'], ['música', 'musica'],
    ['uvas', 'uvas'], ['cumpleaños', 'cumple'], ['cumple', 'cumple'], ['foto', 'foto'], ['un beso', 'beso'], ['programa en COBOL', 'nada'], ['telefono', 'nada'],
  ] as const)
    expect([t, que(t)]).toEqual([t, es])
})

test('en ingles entiende lo mismo', () => {
  const que = (t: string) => {
    const p = entiende(t)
    return p.que === 'gesto' ? p.gesto : p.que
  }
  for (const [t, es] of [
    ['help', 'ayuda'], ['dance', 'baile'], ['Dance!', 'baile'], ['wave', 'saludar'], ['say hello', 'saludar'], ['go to sleep', 'dormir'], ['have some tea', 'te'], ['read a book', 'leer'], ['play', 'jugar'], ['play some music', 'musica'],
    ['eat', 'comer'], ['comb your hair', 'peinar'], ['stretch', 'estirar'], ['yawn', 'bostezar'], ['bubble gum', 'pompa'], ['a kiss', 'beso'], ['take a photo', 'foto'], ['knock on the glass', 'cristal'], ['happy birthday', 'cumple'],
    ['walk', 'pasea'], ['go for a walk', 'pasea'], ['go out', 'pasea'], ['stay', 'quieta'], ['stop', 'quieta'], ['go back', 'quieta'], ['free', 'libre'], ['dance the egyptian walk', 'baile'], ['write some COBOL', 'nada'], ['telephone', 'nada'],
  ] as const)
    expect([t, que(t)]).toEqual([t, es])
})

test('todo lo que dice la ayuda lo entiende, y en los dos idiomas dice lo mismo', () => {
  const dice = (['es', 'en'] as const).map(i => {
    fijaIdioma(i)
    const lineas = ayudaDiva().split('\n').filter(l => l.startsWith('  /miku ')).map(l => l.slice(8))
    return lineas.flatMap(l => (l.includes(' · ') ? l.split(' · ') : [l.split('  ')[0]!])).map(x => {
      const p = entiende(x)
      return p.que === 'gesto' ? p.gesto : p.que
    })
  })
  fijaIdioma('es')
  expect(dice[0]!.length).toBe(23)
  expect(dice[0]!.includes('nada')).toBe(false)
  expect(dice[1]).toEqual(dice[0])
})

test('en que idioma se le pide que hable', () => {
  for (const [t, es] of [['english', 'en'], ['English!', 'en'], ['speak english', 'en'], ['en inglés', 'en'], ['español', 'es'], ['habla en español', 'es'], ['in Spanish', 'es'], ['', undefined], ['baila', undefined], ['english breakfast', undefined]] as const)
    expect([t, cualIdioma(t)]).toEqual([t, es])
})

test('saluda en ingles', () => {
  fijaIdioma('en')
  const di = (...f: [number, number, number, number, number?]) => saludo(hoy(new Date(...f)))
  const son = [di(2027, 2, 9, 3), di(2027, 2, 9, 9), di(2027, 2, 9, 15), di(2027, 2, 9, 22), di(2026, 11, 28, 9), di(2026, 11, 31, 9), di(2027, 0, 1, 9), di(2027, 7, 31, 9)]
  fijaIdioma('es')
  expect(son).toEqual(["it's so late!", 'good morning!', 'good afternoon!', 'good evening!', 'happy holidays!', "happy New Year's Eve!", 'happy 2027!', "it's my birthday!"])
})

test('saluda segun la hora y el dia', () => {
  const di = (...f: [number, number, number, number, number?]) => saludo(hoy(new Date(...f)))
  expect([di(2027, 2, 9, 3), di(2027, 2, 9, 9), di(2027, 2, 9, 15), di(2027, 2, 9, 22)]).toEqual(['¡qué tarde es!', '¡buenos días!', '¡buenas tardes!', '¡buenas noches!'])
  expect([di(2026, 11, 28, 9), di(2026, 11, 31, 9), di(2027, 0, 1, 9), di(2027, 7, 31, 9)]).toEqual(['¡felices fiestas!', '¡feliz Nochevieja!', '¡feliz 2027!', '¡hoy es mi cumple!'])
  const uvas = (...f: [number, number, number, number, number]) => hoy(new Date(...f)).uvas
  expect([uvas(2026, 11, 31, 23, 57), uvas(2026, 11, 31, 23, 58), uvas(2027, 0, 1, 0, 0), uvas(2027, 0, 1, 0, 1)]).toEqual([false, true, true, false])
})
