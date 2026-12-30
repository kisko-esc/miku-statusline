// Lo que se sabe de la sesion y de la persona. A pantalla completa miku.ts corre donde se la dibuja (dibuja.tsx) y esto es lo unico
// que le llega: por eso son solo datos, y lo que pasa una vez lleva un numero, para saber si es nuevo.
import type { Piezas, Sabido } from '../types'
import type { Gesto } from './frames'

export type Hechos = Sabido<Gesto>
export const NADA: Hechos = {
  turno: false, modo: 'requesting', usos: [], ultimo: [0, 'comando'], agentes: 0, espera: '', compacta: false,
  suceso: [0, ''], recoge: [0, false], escribe: [0, 0], ventana: [0, 0], ancho: 0, leyendo: false, quieta: false,
}

// Y lo que dice ella cuando se la dibuja a pantalla completa: que piezas le hacen falta para salir, si alguna no ha llegado,
// y cuantas veces la han acariciado. La diva, ademas: en que columna se la puede coger, si la llevan cogida y cuantas filas ha crecido el prompt.
export type Dice = { piezas: Piezas; fallos: number; mimos: number; sitio?: number; cogida?: boolean; crece?: number }

const HERRAMIENTAS: [RegExp, Gesto][] = [
  [/^(AskUserQuestion|ExitPlanMode)$/, 'preguntar'],
  [/^(Agent|Task|Workflow|SendMessage|ListAgents|OtherAgentsCheck)$/, 'dirigir'],
  [/^(Edit|MultiEdit|Write|NotebookEdit|Artifact|SendFile|SendUserFile)$/, 'editar'],
  [/^WebSearch$/, 'navegar'],
  [/^(Read|Grep|Glob|LSP|Skill|\w*Search\w*|List\w+|ReadMcp\w+|GitStatusCheck|Artifact\w+)$/, 'buscar'],
  [/^(Task\w+|TodoWrite|EnterPlanMode|Cron\w+|ScheduleWakeup|\w*Goal|MarkChapter|ReportFindings)$/, 'anotar'],
  [/^(mcp__.+|WebFetch|RemoteTrigger|\w*Mcp\w*)$/, 'navegar'],
]

// Las ordenes del terminal se conocen por su texto. La primera que encaja gana; las que se escriben dentro de otra, como lo que
// se ejecuta en otro equipo, van detras de ella.
const AL_PRINCIPIO = String.raw`(?:^|[;&|(]\s*|\b(?:sudo|time|timeout \S+|xargs|then|do)\s+)(?:\w+=\S*\s+)*`
const orden = (que: string) => new RegExp(AL_PRINCIPIO + `(?:${que})(?=$|[\\s;|&)])`, 'im')
const ORDENES: [RegExp, Gesto][] = [
  [orden(String.raw`(?:ssh|scp|sftp|rsync|plink|pscp|mysql|mariadb|psql|sqlcmd|redis-cli|Enter-PSSession|New-PSSession|Invoke-Command)(?:\.exe)?`), 'llamar'],
  [orden(String.raw`git(?:\s+-\S+(?:\s+\S+)?)*\s+push|(?:docker|podman)\s+push|(?:npm|pnpm|yarn)\s+publish|gh\s+(?:pr\s+(?:create|merge)|release\s+create)|(?:vercel|wrangler|netlify|firebase|fly|kubectl|helm)\s+(?:deploy|apply|upgrade|--prod)|\S*deploy\S*`), 'cohete'],
  [orden(String.raw`(?:\S*[\\/])?(?:pytest|vitest|jest|phpunit|mocha|ctest|tox|rspec|tsc|eslint|playwright)(?:\.\w+)?|(?:python3?|py|npx|bunx|uv run|poetry run)\s+(?:-\S+\s+)*(?:pytest|unittest|vitest|jest|tsc|eslint|playwright)|(?:npm|pnpm|yarn|bun|cargo|go|dotnet|mvn|make|gradle|\.\/gradlew|(?:php\s+)?artisan|claude\s+plugin)\s+(?:run\s+)?(?:test|check|validate|lint)\S*`), 'probar'],
  [orden(String.raw`(?:npm|pnpm|yarn|bun)\s+(?:i|install|add|ci|update)|(?:python3?\s+-m\s+)?(?:pip3?|pipx|uv)\s+(?:install|add|sync|pip)|(?:apt|apt-get|dnf|yum|brew|choco|winget|scoop|composer|cargo|gem|go|apk|pacman|snap)\s+(?:-\S+\s+)*(?:install|add|require|get|update|upgrade|dist-upgrade|full-upgrade|-S\w*)|git\s+(?:clone|pull|fetch)|(?:docker|podman)\s+(?:pull|build|compose\s+(?:up|build|pull))|Install-\w+`), 'instalar'],
  [orden('curl|wget|Invoke-WebRequest|Invoke-RestMethod|iwr|irm|ping|nslookup|dig|Test-NetConnection|Resolve-DnsName'), 'navegar'],
  [orden(String.raw`ls|dir|cat|type|head|tail|less|more|find|grep|rg|awk|sed\s+-n|wc|tree|stat|file|diff|jq|which|where|ps|df|du|git\s+(?:status|log|diff|show|blame|branch|grep)|Get-\w+|Select-String|Test-Path`), 'buscar'],
]

export const deHerramienta = (nombre: string, texto = ''): Gesto =>
  (/^(Bash|PowerShell|Monitor)$/.test(nombre) ? ORDENES.find(([r]) => r.test(texto.slice(0, 4000)))?.[1] : HERRAMIENTAS.find(([r]) => r.test(nombre))?.[1]) ?? 'comando'
