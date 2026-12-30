# Installs the Miku status line for this user only: her fonts, Windows Terminal's settings and the Claude Code mod that draws her.
# Instala la status line de Miku, solo para este usuario: sus fuentes, en Windows Terminal, y el mod de Claude Code que la dibuja.
#
#   powershell -ExecutionPolicy Bypass -File instalar.ps1                    install or update          instalar o actualizar
#   powershell -ExecutionPolicy Bypass -File instalar.ps1 -Model classic     the other Miku (or diva)   -Modelo clasica, la otra Miku (o diva)
#   powershell -ExecutionPolicy Bypass -File instalar.ps1 -Lines 3           classic only: 3, 4 or 5    -Lineas, solo la clasica: 3, 4 o 5
#   powershell -ExecutionPolicy Bypass -File instalar.ps1 -Language en       en or es; default, Windows' own     -Idioma, el de Windows si no se dice
#   powershell -ExecutionPolicy Bypass -File instalar.ps1 -Check             only see if it can be done          -Comprobar, sin cambiar nada
#   powershell -ExecutionPolicy Bypass -File instalar.ps1 -Uninstall         take her away                       -Quitar
#
# It runs from any folder, a USB stick included: it copies itself to %USERPROFILE%\.claude\miku, which is where Claude Code reads her from, so don't
# delete or move that one. No administrator rights. It does not change your terminal's font: hers go behind it and are only used for the characters
# yours does not have (from U+40000 on). Afterwards, restart Claude Code or type /reload-plugins in the open sessions.
#
# Vale desde cualquier carpeta, tambien desde un USB: ella sola se coloca en %USERPROFILE%\.claude\miku, de donde la lee Claude, asi que esa no hay
# que borrarla ni moverla. No necesita permisos de administrador. No cambia la letra del terminal: las suyas van detras de la que haya y solo se usan
# para los caracteres que esa no tiene. Despues hay que reiniciar Claude, o escribir /reload-plugins en las sesiones abiertas.
#
# Instala las fuentes de las dos y deja puesta una: la que se pida o, si no, la que hubiera; despues se cambia con /miku diva y /miku clasica. Las de la
# clasica ocupan unos 75 MB y las de la nueva, unos 620: la tienen de pie, bailando y colgada de la mano, a 30 imagenes por segundo.
# Las pestanas ya abiertas de Windows Terminal solo pueden cargar una fuente nueva por arranque. Si ya lo han hecho, este guion no toca nada y pide
# cerrar el terminal y volver a abrirlo. Mientras tanto, una version nueva puede esperar al lado, en una carpeta que se llame igual y acabe en -nueva:
# al instalarla ocupa el sitio de la que habia y esa si se borra.
param([Alias('Lines')][ValidateSet(3, 4, 5)][int]$Lineas = 4, [Alias('Model')][ValidateSet('clasica', 'classic', 'diva')][string]$Modelo, [Alias('Language')][ValidateSet('es', 'en')][string]$Idioma,
  [Alias('Uninstall')][switch]$Quitar, [Alias('Check')][switch]$Comprobar, [Alias('Settings')][string[]]$Ajustes)
$ErrorActionPreference = 'Stop'
if ($Modelo -eq 'classic') { $Modelo = 'clasica' }
# En que idioma habla, esto y ella: el que se pida o el de Windows.
if (-not $Idioma) { $Idioma = if ((Get-UICulture).TwoLetterISOLanguageName -in 'es', 'ca', 'gl', 'eu') { 'es' } else { 'en' } }
function Di([string]$Es, [string]$En) { if ($Idioma -eq 'es') { $Es } else { $En } }

# Los ajustes de todos los Windows Terminal que haya: el normal, el Preview, el Canary y el que va sin paquete.
if (-not $Ajustes) {
  $Ajustes = @("$env:LOCALAPPDATA\Packages\Microsoft.WindowsTerminal*_8wekyb3d8bbwe\LocalState\settings.json",
    "$env:LOCALAPPDATA\Microsoft\Windows Terminal\settings.json") | Where-Object { Test-Path $_ } | ForEach-Object { (Get-Item $_).FullName }
}

$sitio = Join-Path $env:USERPROFILE '.claude\miku'       # donde vive; si esto se ejecuta desde otra carpeta, lo primero es copiarla ahi
$aqui = $PSScriptRoot.TrimEnd('\')
$mod = Join-Path $PSScriptRoot 'mod'
$activa = Join-Path $sitio 'mod\fuente-activa'          # el mod solo dibuja a Miku si es la suya
$modelos = Join-Path $sitio 'mod\modelos.json'          # y con esto sabe cambiar de una a otra
# Lo suyo, para no llevarse nada mas de la carpeta desde la que se ejecute.
$suyo = 'miku-*.ttf', 'instalar.ps1'
# De cada una: como se llaman sus fuentes (y detras, un codigo que cambia con el dibujo), los archivos y el nombre que llevan en Windows.
$cuales = @(@{ Modelo = 'clasica'; Nombre = 'Miku Status Line'; Archivo = 'MikuStatusLine'; Lineas = $Lineas; Ttf = "miku-$Lineas", "miku-$Lineas-cursiva", 'miku-fuera', 'miku-fuera-cursiva'
  Familia = [regex]::Match(((Get-Content -LiteralPath (Join-Path $mod 'hooks\frames.ts') -TotalCount 8) -join ' '), "`"$Lineas`": `"([^`"]+)`"").Groups[1].Value })
# La nueva solo cuenta si trae su dibujo: el de las pruebas lleva el codigo 0000.
$suyas = [regex]::Match([IO.File]::ReadAllText((Join-Path $mod 'hooks\diva\frames.ts')), 'FUENTES = ["''](?<todas>(?<una>\w[^"'',]*) (?!0000)[0-9a-f]{4}(, \k<una> \w+ [0-9a-f]{4})+)["''].*\r?\n// Sus archivos[^:]*:(?<ttf>( [\w-]+\.ttf)+)').Groups
if ($suyas['todas'].Success) {
  $cuales += @{ Modelo = 'diva'; Nombre = $suyas['una'].Value; Archivo = 'MikuDiva'; Lineas = 4; Ttf = $suyas['ttf'].Value.Trim() -replace '\.ttf' -split ' '; Familia = $suyas['todas'].Value }
}
$destino = Join-Path $env:LOCALAPPDATA 'Microsoft\Windows\Fonts'
$clave = 'HKCU:\Software\Microsoft\Windows NT\CurrentVersion\Fonts'

Add-Type @'
using System; using System.Runtime.InteropServices;
public static class MikuFuente {
  [DllImport("gdi32.dll", CharSet = CharSet.Unicode)] public static extern int AddFontResourceW(string f);
  [DllImport("gdi32.dll", CharSet = CharSet.Unicode)] public static extern bool RemoveFontResourceW(string f);
  [DllImport("user32.dll")] static extern IntPtr SendMessageTimeoutW(IntPtr h, uint m, IntPtr w, IntPtr l, uint f, uint t, out IntPtr r);
  [DllImport("gdi32.dll", CharSet = CharSet.Unicode)] static extern int AddFontResourceExW(string f, uint como, IntPtr r);
  [DllImport("gdi32.dll", CharSet = CharSet.Unicode)] static extern bool RemoveFontResourceExW(string f, uint como, IntPtr r);
  // Si Windows la admite: se carga solo para este proceso.
  public static bool Vale(string f) { bool vale = AddFontResourceExW(f, 0x10, IntPtr.Zero) > 0; if (vale) RemoveFontResourceExW(f, 0x10, IntPtr.Zero); return vale; }
  public static void Avisar() { IntPtr r; SendMessageTimeoutW((IntPtr)0xffff, 0x1D, IntPtr.Zero, IntPtr.Zero, 2, 1000, out r); }
  // Las mismas consultas que hace Windows Terminal: si existe una fuente, si tiene cursiva propia y si Windows las acepta. Con una que no, deja de pintar.
  [ComImport, Guid("b859ee5a-d838-4b5b-a2e8-1adc7d93db48"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
  interface Fabrica { void GetSystemFontCollection(out Coleccion c, [MarshalAs(UnmanagedType.Bool)] bool comprobar); }
  [ComImport, Guid("a84cee02-3eea-4eee-a827-87c1a02a0fcc"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
  interface Coleccion { [PreserveSig] uint GetFontFamilyCount(); void GetFontFamily(uint i, out Familia f);
    void FindFamilyName([MarshalAs(UnmanagedType.LPWStr)] string n, out uint i, [MarshalAs(UnmanagedType.Bool)] out bool hay); }
  [ComImport, Guid("da20d8ef-812a-4c43-9802-62ec4abd7add"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
  interface Familia { void GetFontCollection(out IntPtr c); [PreserveSig] uint GetFontCount(); void GetFont(uint i, out IntPtr l); void GetFamilyNames(out IntPtr n);
    void GetFirstMatchingFont(int peso, int ancho, int estilo, out Letra l); }
  [ComImport, Guid("acd16696-8c14-4f5d-877e-fe3fc1d32737"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
  interface Letra { void GetFontFamily(out IntPtr f); [PreserveSig] int GetWeight(); [PreserveSig] int GetStretch(); [PreserveSig] int GetStyle(); [PreserveSig] int IsSymbolFont();
    void GetFaceNames(out IntPtr n); void GetInformationalStrings(int i, out IntPtr n, out int hay); [PreserveSig] int GetSimulations(); [PreserveSig] void GetMetrics(IntPtr m);
    void HasCharacter(uint c, out int hay); [PreserveSig] int CreateFontFace(out IntPtr cara); }
  [DllImport("dwrite.dll", PreserveSig = false)] static extern void DWriteCreateFactory(int tipo, ref Guid iid, out Fabrica f);
  public static bool Hay(string familia, bool cursiva) {
    Fabrica f; Coleccion c; uint i; bool hay; Familia de; Letra l; IntPtr cara; Guid g = typeof(Fabrica).GUID;
    DWriteCreateFactory(0, ref g, out f); f.GetSystemFontCollection(out c, true); c.FindFamilyName(familia, out i, out hay);
    if (!hay) return false;
    c.GetFontFamily(i, out de);
    foreach (int estilo in cursiva ? new[] { 0, 2 } : new[] { 0 }) {
      de.GetFirstMatchingFont(400, 5, estilo, out l);
      if (l.GetStyle() != estilo || l.CreateFontFace(out cara) != 0) return false;
      Marshal.Release(cara);
    }
    return true;
  }
}
'@

# Cambia un texto de unos ajustes (los del terminal), guardando antes una copia. Falso si no lo encuentra. Con -Mira solo ve si se puede.
function Edit-Ajustes([string]$Fichero, [string]$Busca, [string]$Pone, [switch]$Mira) {
  $t = [IO.File]::ReadAllText($Fichero)
  $r = [regex]$Busca
  if (-not $r.IsMatch($t)) { return $false }
  $nuevo = $r.Replace($t, $Pone.Replace('$', '$$'))
  if ($nuevo -eq $t) { return $true }
  # Si quedara mal formado, falla aqui y no se guarda. Los comentarios y las comas de mas, que el terminal admite, no cuentan.
  [void]($nuevo -replace '("(?:[^"\\]|\\.)*")|//[^\r\n]*|/\*[\s\S]*?\*/', '$1' -replace ',(?=\s*[}\]])' | ConvertFrom-Json)
  if ($Mira) { return $true }
  Copy-Item $Fichero "$Fichero.bak-miku-$(Get-Date -Format yyyyMMdd-HHmmss)"
  [IO.File]::WriteAllText($Fichero, $nuevo, (New-Object Text.UTF8Encoding $false))
  return $true
}

# Donde esta el archivo de una fuente: en esta carpeta o, los de la nueva, donde los deja su generador. Mejor aqui: Claude guarda una copia de mod.
function Get-Origen([string]$Ttf) {
  $PSScriptRoot, (Join-Path $mod 'hooks\diva') | ForEach-Object { Join-Path $_ "$Ttf.ttf" } | Where-Object { [IO.File]::Exists($_) } | Select-Object -First 1
}

# Quita las versiones instaladas de una de las dos, menos los archivos que se indiquen.
function Remove-Fuente($De, [string[]]$Menos) {
  $k = Get-Item $clave
  $k.Property | Where-Object { $_ -like "$($De.Nombre)*" -and $k.GetValue($_) -notin $Menos } | ForEach-Object { Remove-ItemProperty $clave -Name $_ }
  Get-ChildItem $destino -Filter "$($De.Archivo)-*.ttf" -ErrorAction SilentlyContinue | Where-Object { $_.FullName -notin $Menos } | ForEach-Object {
    [void][MikuFuente]::RemoveFontResourceW($_.FullName)
    try { Remove-Item $_.FullName -Force } catch { Di "En uso, se puede borrar tras reiniciar: $($_.TargetObject)" "In use; it can be deleted after a restart: $($_.TargetObject)" }
  }
  [MikuFuente]::Avisar()
}

if (-not (Get-Command claude -ErrorAction SilentlyContinue)) { Di 'No he cambiado nada: antes hay que instalar Claude Code.' 'Nothing changed: install Claude Code first.'; exit 1 }
if ($sitio -ne $aqui -and -not $Quitar) { Di 'Compruebo las fuentes. Desde un USB puede tardar un minuto...' 'Checking the fonts. From a USB stick it can take a minute...' }
if (-not (Test-Path $clave)) { [void](New-Item $clave -Force) }
$una = "(?:$(($cuales.Nombre | ForEach-Object { [regex]::Escape($_) }) -join '|'))[^`",]*"
$enLista = "$una(?:,\s*$una)*"                          # las fuentes de cualquiera de las dos, con cualquier codigo, en los ajustes

if ($Quitar) {
  Remove-Item $activa, $modelos -Force -ErrorAction SilentlyContinue
  foreach ($f in $Ajustes) {
    if (Edit-Ajustes $f ('"defaults": \{ "font": \{ "face": "Cascadia Mono, ' + $enLista + '" \} \}') '"defaults": {}') { Di "Ajustes como estaban: $f" "Settings as they were: $f" }
    elseif (Edit-Ajustes $f (',\s*' + $enLista) '') { Di "Fuente quitada de la lista: $f" "Font taken off the list: $f" }
  }
  $cuales | ForEach-Object { Remove-Fuente $_ }
  Di 'Fuentes desinstaladas.' 'Fonts uninstalled.'
  claude plugin uninstall statusline@miku --scope user
  claude plugin marketplace remove miku
  exit 0
}

if (-not $Ajustes) {
  Di 'No he cambiado nada: no encuentro los ajustes de Windows Terminal.' "Nothing changed: I can't find the Windows Terminal settings."
  Di 'Si está instalado, ábrelo una vez y repite esto.' 'If it is installed, open it once and run this again.'
  exit 1
}

# 1. Las fuentes: una para su cajon, que depende del tamano, y otra para cuando sale de el; la nueva tiene cuatro mas, de cuando la dejan
#    en la raya. Casi todas son dos archivos, porque en uno no caben todos los dibujos: el terminal usa la normal o la cursiva segun el
#    estilo del texto.
$linea = if (Test-Path $activa) { ([IO.File]::ReadAllText($activa) -split "`n")[0].Trim() } else { '' }      # la que esta puesta
if (-not $Modelo) { $Modelo = if ($cuales[1] -and $linea -match "^(\d+ $([regex]::Escape($cuales[1].Nombre)) |(instalando|cambia) diva)") { 'diva' } else { 'clasica' } }
if ($cuales[0].Ttf | Where-Object { -not (Get-Origen $_) }) {
  Di 'No he cambiado nada: aquí no están las fuentes. Vienen en el Miku.zip de la página de Releases, no con el código.' 'Nothing changed: the fonts are not here. They come in the Miku.zip of the Releases page, not with the source code.'
  exit 1
}
$cuales = @($cuales | Where-Object { $_.Modelo -eq 'clasica' -or -not ($_.Ttf | Where-Object { -not (Get-Origen $_) }) })
$va = $cuales | Where-Object { $_.Modelo -eq $Modelo }
if (-not $va) { Di 'No he cambiado nada: a la nueva le faltan sus fuentes o su dibujo.' 'Nothing changed: the new Miku is missing her fonts or her drawings.'; exit 1 }
if ($va.Lineas -ne $Lineas) { Di 'No he cambiado nada: la nueva solo tiene 4 líneas. Para otro tamaño, añade -Modelo clasica.' 'Nothing changed: the new Miku only comes in 4 lines. For another size, add -Model classic.'; exit 1 }
$familia = $va.Familia
$fuentes = foreach ($c in $cuales) {
  $familias = @($c.Familia -split ',\s*')
  $cada = @($c.Ttf -replace '-cursiva$' | Select-Object -Unique)
  if ($familias.Count -ne $cada.Count) { throw "frames.ts no dice como se llaman las fuentes de $($c.Modelo)." }
  foreach ($t in $c.Ttf) {
    $origen = Get-Origen $t
    if (-not $origen) { throw "Falta la fuente $t.ttf" }
    $codigo = (Get-FileHash -LiteralPath $origen -Algorithm SHA256).Hash.Substring(0, 8).ToLower()
    $suya = $familias[[array]::IndexOf($cada, ($t -replace '-cursiva$'))]
    $cursiva = $t -like '*-cursiva'
    [pscustomobject]@{ De = $c.Modelo; Familia = $suya; Cursiva = $cursiva; Origen = $origen; Ttf = Join-Path $destino "$($c.Archivo)-$codigo.ttf"; Nombre = "$suya$(if ($cursiva) { ' Italic' }) (TrueType)" }
  }
}
# Que haya sitio: para las fuentes, en la carpeta de Windows, y para todo lo demas, si hay que copiarlo a donde vive (menos lo que ocupe lo que ya hay).
$pesan = [long]($fuentes | Where-Object { -not (Test-Path $_.Ttf) } | ForEach-Object { ([IO.FileInfo]$_.Origen).Length } | Measure-Object -Sum).Sum
if ($sitio -ne $aqui) {
  $van = @(Get-ChildItem -LiteralPath $PSScriptRoot -File | Where-Object { $n = $_.Name; $suyo | Where-Object { $n -like $_ } }) + @(Get-ChildItem -LiteralPath $mod -File -Recurse)
  $pesan += [long]($van | ForEach-Object { $ya = [IO.FileInfo](Join-Path $sitio $_.FullName.Substring($aqui.Length + 1)); $_.Length - $(if ($ya.Exists) { $ya.Length } else { 0 }) } | Measure-Object -Sum).Sum
}
$libre = (New-Object IO.DriveInfo ([IO.Path]::GetPathRoot($destino))).AvailableFreeSpace
if ($pesan -gt 0 -and $libre -lt $pesan + 1GB) {
  Di "No he cambiado nada: en el disco quedan $([math]::Round($libre / 1MB)) MB y Miku necesita $([math]::Round($pesan / 1MB)). Hace falta que después quede al menos 1 GB libre." "Nothing changed: the disk has $([math]::Round($libre / 1MB)) MB left and Miku needs $([math]::Round($pesan / 1MB)). At least 1 GB has to stay free afterwards."
  exit 1
}
# Y que Windows las admita, antes de tocar nada.
$malas = @($fuentes | Where-Object { -not [MikuFuente]::Vale($_.Origen) })
if ($malas) {
  Di "No he cambiado nada: Windows no admite $($malas.Count) de las fuentes, como $(Split-Path -Leaf $malas[0].Origen)." "Nothing changed: Windows rejects $($malas.Count) of the fonts, such as $(Split-Path -Leaf $malas[0].Origen)."
  exit 1
}
$ttf = @(($fuentes | Where-Object { $_.De -eq $Modelo }).Ttf)
# Si un terminal arranco antes de instalarse la fuente que usa ahora, ya gasto su cambio: otro mas saldria con rombos y un aviso.
$wt = @(Get-Process WindowsTerminal -ErrorAction SilentlyContinue | Where-Object { $_.Path })
$desde = $Ajustes | ForEach-Object { if ([IO.File]::ReadAllText($_) -match $enLista) { $Matches[0] -split ',\s*' } } | ForEach-Object { (Get-Item $clave).GetValue("$_ (TrueType)") } |
  Where-Object { $_ -and $_ -notin $ttf -and (Test-Path $_) } | ForEach-Object { (Get-Item $_).CreationTime } | Sort-Object | Select-Object -Last 1
if ($desde -and ($wt | Where-Object { $_.StartTime -lt $desde })) {
  Di 'No he cambiado nada: Windows Terminal ya cargó una fuente nueva desde que se abrió y no admite otra.' 'Nothing changed: Windows Terminal has already loaded a new font since it was opened and will not take another.'
  Di 'Cierra todas sus ventanas, vuelve a abrirlo y repite esto.' 'Close all its windows, open it again and run this once more.'
  exit 1
}
# Y los que arrancaron sin alguna de estas la cargaran al volver a abrirlos.
$llega = $fuentes.Ttf | ForEach-Object { if (Test-Path $_) { (Get-Item $_).CreationTime } else { Get-Date } } | Sort-Object | Select-Object -Last 1
$tarde = @($wt | Where-Object { $_.StartTime -lt $llega })
# La letra va detras de la que tenga para todos los perfiles o, si no ha elegido ninguna, de la suya de siempre.
$cara = "`"face`": `"Cascadia Mono, $familia`""
$casos = @(
  @($enLista, $familia),                                                                                 # ya estaba
  @('"defaults"\s*:\s*\{\s*\}', "`"defaults`": { `"font`": { $cara } }"),                                # nada elegido
  @('(?<="defaults"\s*:\s*\{[^{}]*"font"\s*:\s*\{[^{}]*"face"\s*:\s*"[^"]+)(?=")', ", $familia"),        # otra letra
  @('(?<="defaults"\s*:\s*\{[^{}]*"font"\s*:\s*\{)(?=[^{}]*\})', " $cara,"),                             # solo el tamano
  @('(?<="defaults"\s*:\s*\{)(?=[^{}]*\})', " `"font`": { $cara },")                                     # otras cosas
)
foreach ($f in $Ajustes) { [void]($casos | Where-Object { Edit-Ajustes $f $_[0] $_[1] -Mira } | Select-Object -First 1) }   # si alguno no se entiende, mejor ahora
if ($Comprobar) { Di 'Todo bien: se puede instalar.' 'All good: it can be installed.'; exit 0 }
if ($sitio -ne $aqui) {
  $PSBoundParameters['Modelo'], $PSBoundParameters['Idioma'] = $Modelo, $Idioma
  Di "La copio a $sitio..." "Copying her to $sitio..."
  $como = '/R:3', '/W:1', '/NFL', '/NDL', '/NJH', '/NJS', '/NP'
  robocopy $mod (Join-Path $sitio 'mod') /XF fuente-activa modelos.json /E @como | Out-Null
  if ($LASTEXITCODE -lt 8) { robocopy "$aqui$(if ($aqui -match ':$') { '\' })" $sitio @suyo @como | Out-Null }
  if ($LASTEXITCODE -ge 8) { throw (Di "No he podido copiarla a $sitio" "Could not copy her to $sitio") }
  & (Join-Path $sitio 'instalar.ps1') @PSBoundParameters
  if ($LASTEXITCODE) { exit $LASTEXITCODE }
  if ($aqui -eq "$sitio-nueva") { Remove-Item $PSScriptRoot -Recurse -Force }
  else { Di "Ya no hace falta la carpeta desde la que la has instalado ($aqui). La que no hay que borrar ni mover es $sitio" "You no longer need the folder you installed her from ($aqui). The one not to delete or move is $sitio" }
  exit 0
}
# Lo que se baja de Internet llega marcado; y de una version antigua sobran unos archivos.
Get-ChildItem -LiteralPath $PSScriptRoot -File -Recurse | Unblock-File -ErrorAction SilentlyContinue
Get-ChildItem -LiteralPath $PSScriptRoot -File | Where-Object { $_.Name -match '^(miku-[345]-fuera\.ttf|frames-[345]\.txt)$' } | Remove-Item -Force -ErrorAction SilentlyContinue
[void](New-Item -ItemType Directory -Force $destino)
foreach ($x in $fuentes) {
  if (-not (Test-Path $x.Ttf)) { Copy-Item $x.Origen $x.Ttf }
  Set-ItemProperty $clave -Name $x.Nombre -Value $x.Ttf
  if ([MikuFuente]::AddFontResourceW($x.Ttf) -lt 1) { throw (Di "Windows no acepta la fuente $($x.Ttf)" "Windows rejects the font $($x.Ttf)") }
}
[MikuFuente]::Avisar()
# Antes de tocar el terminal, comprobar que Windows ya la ofrece a los programas.
foreach ($x in $fuentes.Familia | Select-Object -Unique) {
  $cursiva = [bool]($fuentes | Where-Object { $_.Familia -eq $x -and $_.Cursiva })
  for ($i = 0; $i -lt 20 -and -not [MikuFuente]::Hay($x, $cursiva); $i++) { Start-Sleep -Milliseconds 500 }
  if (-not [MikuFuente]::Hay($x, $cursiva)) { throw (Di "La fuente $x está copiada pero Windows aún no la ofrece; no toco los ajustes del terminal." "The font $x is copied but Windows does not offer it yet; the terminal settings stay as they are.") }
}
Di "Fuentes instaladas: $($cuales.Familia -join '; ')" "Fonts installed: $($cuales.Familia -join '; ')"

# Las sesiones abiertas dejan de dibujarla mientras se cambia la letra; las que tengan el mod de antes tardan 5 segundos en enterarse.
if ($linea -and $linea -ne "$($va.Lineas) $familia") {
  [IO.File]::WriteAllText($activa, "instalando $Modelo`n")
  Start-Sleep -Seconds 6
}

# 2. Cada Windows Terminal, que recarga sus ajustes solo. Y el dibujo que corresponde a esta fuente.
foreach ($f in $Ajustes) {
  if ($casos | Where-Object { Edit-Ajustes $f $_[0] $_[1] } | Select-Object -First 1) { Di "Al día: $f" "Up to date: $f" }
  $t = [IO.File]::ReadAllText($f)
  if ($t -notmatch $enLista -or $t -match ('"face"\s*:\s*"(?![^"]*' + $una + ')[^"]*"')) {
    Di "En $f hay perfiles con su propia letra. Para ver ahí a Miku, añade al final de su `"face`": , $familia" "Some profiles in $f have a font of their own. To see Miku there, add this at the end of their `"face`": , $familia"
  }
}
$dibujos = Join-Path $mod 'hooks\imagenes.ts'
[IO.File]::WriteAllText($dibujos, [regex]::Replace([IO.File]::ReadAllText($dibujos), "(?<='./imagenes)\d(?=')", "$Lineas"))
$sabe = [ordered]@{ idioma = $Idioma; ajustes = @($Ajustes | Where-Object { [IO.File]::ReadAllText($_) -match $enLista }) }
foreach ($c in $cuales) { $sabe[$c.Modelo] = @{ activa = "$($c.Lineas) $($c.Familia)"; fuentes = @(($fuentes | Where-Object { $_.De -eq $c.Modelo }).Ttf) } }
[IO.File]::WriteAllText($modelos, ($sabe | ConvertTo-Json -Depth 4))
Start-Sleep -Seconds 1                                   # lo que tarda el terminal en cargar la letra
[IO.File]::WriteAllText($activa, "$($va.Lineas) $familia`n")
$cuales | ForEach-Object { Remove-Fuente $_ $fuentes.Ttf }

# 3. El mod; Claude lo lee de esta misma carpeta
claude plugin marketplace add $mod
claude plugin install statusline@miku --scope user
Di '(Si Claude avisa de que un mod puede aprobar o cambiar lo que hacen las herramientas: este solo mira cuál se usa, para que Miku haga lo mismo.)' '(If Claude warns that a mod can approve or change what tools do: this one only looks at which tool is running, so that Miku can do the same.)'
$version = (claude --version) -replace '\s.*'
if ([version]$version -lt [version]'2.1.358') { Di "Tu Claude Code es el $version y esto está probado con el 2.1.358. Si no aparece, ejecuta: claude update" "Your Claude Code is $version and this was tested with 2.1.358. If she does not show up, run: claude update" }
$terminal = try { Get-AppxPackage Microsoft.WindowsTerminal | ForEach-Object { [version]$_.Version } | Sort-Object | Select-Object -Last 1 } catch { }
if ($terminal -and $terminal -lt [version]'1.25') { Di "Tu Windows Terminal es el $terminal y esto está probado con el 1.25. Si salieran rombos o huecos, actualízalo desde Microsoft Store." "Your Windows Terminal is $terminal and this was tested with 1.25. If you see diamonds or gaps, update it from the Microsoft Store." }

# 4. Una status line anterior deja de verse, pero Claude la seguiria lanzando con cada mensaje
$deClaude = Join-Path $(if ($env:CLAUDE_CONFIG_DIR) { $env:CLAUDE_CONFIG_DIR } else { "$env:USERPROFILE\.claude" }) 'settings.json'
if ((Test-Path $deClaude) -and ([IO.File]::ReadAllText($deClaude) | ConvertFrom-Json).statusLine) {
  Di "Ya tenías otra status line: Miku la tapa. Para que no se siga ejecutando, quita `"statusLine`" de $deClaude" "You already had another status line and Miku covers it. To stop it from running, remove `"statusLine`" from $deClaude"
}
Di 'Listo. En las sesiones de Claude que tengas abiertas, escribe /reload-plugins. Y con /miku ayuda te cuenta lo que sabe hacer.' 'Done. In the Claude sessions you have open, type /reload-plugins. And /miku help tells you what she can do.'
if ($cuales.Count -gt 1) { Di 'Están las dos: con /miku diva y /miku clásica se cambia de una a otra.' 'Both are installed: /miku diva and /miku classic switch between them.' }
if ($tarde -and $cuales.Count -gt 1) { Di 'Antes del primer cambio, cierra del todo Windows Terminal y vuelve a abrirlo: el que está abierto aún no conoce las fuentes nuevas.' 'Before the first switch, close Windows Terminal completely and open it again: the one now open does not know the new fonts yet.' }
