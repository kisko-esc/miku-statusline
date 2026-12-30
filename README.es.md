<p align="right"><a href="README.md">English</a> · <b>Español</b></p>

<h1 align="center">Miku Status Line</h1>

<p align="center">Hatsune Miku vive en la línea de estado de Claude Code y hace con gestos lo que esté haciendo Claude.<br>Para Windows Terminal, en español y en inglés.</p>

<p align="center"><img src="media/work-es.webp" width="840" alt="Una sesión de Claude Code. En la línea de estado, Miku piensa mientras Claude piensa, mira con una lupa mientras lee, teclea mientras edita, vigila un matraz mientras pasan las pruebas y al final lo celebra."></p>

<p align="center">
<a href="../../releases/latest"><b>Descargar</b></a> &nbsp;·&nbsp;
<a href="#instalación">Instalación</a> &nbsp;·&nbsp;
<a href="#habla-con-ella">Órdenes</a> &nbsp;·&nbsp;
<a href="#todas-sus-reacciones">Todas sus reacciones</a> &nbsp;·&nbsp;
<a href="#los-18-bailes">Bailes</a> &nbsp;·&nbsp;
<a href="#cómo-funciona">Cómo funciona</a>
</p>

Cuando Claude piensa, ella piensa. Cuando escribe código, teclea; cuando pasa las pruebas, vigila el matraz; y cuando termina, lo celebra. Si Claude necesita tu permiso o tiene una pregunta, levanta la mano. Y cuando no hay nada que hacer, se toma un té, lee, se peina o se da una vuelta por la ventana.

También puedes jugar con ella: acaríciale la cabeza, pídele un baile o cógela y suéltala donde quieras.

<p align="center"><img src="media/hand-es.webp" width="840" alt="Miku salta de la línea de estado y baila la Macarena. El puntero la coge de la mano, ella se balancea, cae de pie en la línea de encima del prompt, vuelve a bailar y al final la sueltan otra vez en su sitio."></p>

A su lado, la línea de estado te va contando:

| Se ve | Qué dice |
|---|---|
| `tu@tu-pc:~/mi-app` | quién eres y dónde estás |
| `⎇ main \| Opus 5.6 ⚡ · medium · auto` | la rama de Git, el modelo, el nivel de esfuerzo y el modo de permisos |
| `7d 23% · $0.17` | lo que llevas gastado de la semana, si tienes una suscripción, y lo que ha costado esta sesión |
| `ctx 10% (42k/1000k)` | lo lleno que está el contexto |

## Instalación

Hace falta Windows con [Windows Terminal](https://aka.ms/terminal), abierto al menos una vez, [Claude Code](https://claude.com/claude-code) 2.1.358 o posterior y 2,8 GB libres en el disco.

1. Descarga **[Miku.zip](../../releases/latest/download/Miku.zip)** (780 MB) y extráelo: botón derecho, *Extraer todo*.
2. Haz doble clic en **Instalar Miku** y espera a que diga *Hecho*.
3. En Claude Code, escribe `/reload-plugins`.

Ya estará en tu línea de estado. Para que pueda salir y para usar el ratón con ella, pon Claude Code a pantalla completa con `/tui fullscreen`.

Si Windows dice que no reconoce el archivo, elige *Más información* y luego *Ejecutar de todas formas*. El instalador es un script que se puede leer: [`miku/instalar.ps1`](miku/instalar.ps1).

<details>
<summary><b>Qué cambia el instalador</b></summary>

- Copia a Miku en `%USERPROFILE%\.claude\miku`. De esa carpeta la lee Claude Code, así que no la borres. La que extrajiste sí se puede borrar.
- Instala sus fuentes solo para tu usuario. No necesita permisos de administrador.
- Añade sus fuentes detrás de la tuya en los ajustes de Windows Terminal, y antes guarda una copia de esos ajustes. El terminal sigue con su letra.
- Añade el mod a Claude Code con `claude plugin`. Si ya tenías una línea de estado, Miku la tapa.

No descarga nada. Si falta algo, lo dice y lo deja todo como estaba.

</details>

<details>
<summary><b>Desinstalarla</b></summary>

Ejecuta esto en PowerShell. Cuando acabe, puedes borrar la carpeta `.claude\miku` de tu carpeta de usuario.

```powershell
powershell -ExecutionPolicy Bypass -File "$HOME\.claude\miku\instalar.ps1" -Uninstall
```

</details>

<details>
<summary><b>Si no la ves</b></summary>

- **Salen rombos o huecos en lugar de Miku:** cierra todas las ventanas de Windows Terminal y vuelve a abrirlo. Si siguen ahí, actualiza Windows Terminal; esto se ha probado con la versión 1.25.
- **Solo sale el texto:** necesita una ventana de al menos 60 columnas por 20 filas, y solo aparece en Windows Terminal. En otros terminales, como el de VS Code, sale la información sin ella.
- **No sale nada:** actualiza Claude Code con `claude update` y escribe `/reload-plugins`.

</details>

## Habla con ella

| Escribe | Qué pasa |
|---|---|
| `/miku baila` | baila. Elige cuál por el nombre o el número: `/miku baila macarena`, `/miku baila 5` |
| `/miku bailes` | la lista de bailes |
| `/miku paseo` | sale de su sitio y se da una vuelta por la ventana |
| `/miku quieta` | vuelve y se queda. `/miku libre` la deja salir otra vez |
| `/miku té`, `libro`, `música`, `beso`, `foto`, `duerme`… | hace lo que le pides |
| `/miku clásica` | cambia a la otra Miku. `/miku diva` vuelve a esta |
| `/miku english` | habla en inglés. `/miku español` vuelve al español |
| `/miku ayuda` | todo lo que sabe hacer |

Con el ratón, a pantalla completa: acércalo y lo sigue con la mirada, pásaselo por la cabeza para acariciarla o púlsala a ver cómo se lo toma. Cuando está fuera, mantén pulsado sobre ella y llévala de un lado a otro. Si la sueltas en la línea de encima del prompt, se queda ahí; si la sueltas sobre su hueco, cae dentro.

## Todas sus reacciones

### Mientras Claude trabaja

<table>
<tr>
<td align="center"><img src="media/reactions/thinking.webp" width="176" alt="Piensa"><br><sub>Piensa</sub></td>
<td align="center"><img src="media/reactions/answering-you.webp" width="176" alt="Te contesta"><br><sub>Te contesta</sub></td>
<td align="center"><img src="media/reactions/reading-and-searching-files.webp" width="176" alt="Lee y busca en los archivos"><br><sub>Lee y busca en los archivos</sub></td>
<td align="center"><img src="media/reactions/looking-things-up-online.webp" width="176" alt="Consulta Internet"><br><sub>Consulta Internet</sub></td>
</tr>
<tr>
<td align="center"><img src="media/reactions/writing-code.webp" width="176" alt="Escribe código"><br><sub>Escribe código</sub></td>
<td align="center"><img src="media/reactions/running-a-command.webp" width="176" alt="Ejecuta un comando"><br><sub>Ejecuta un comando</sub></td>
<td align="center"><img src="media/reactions/running-the-tests.webp" width="176" alt="Pasa las pruebas"><br><sub>Pasa las pruebas</sub></td>
<td align="center"><img src="media/reactions/installing-or-downloading.webp" width="176" alt="Instala o descarga algo"><br><sub>Instala o descarga algo</sub></td>
</tr>
<tr>
<td align="center"><img src="media/reactions/working-on-another-server.webp" width="176" alt="Trabaja en otro servidor"><br><sub>Trabaja en otro servidor</sub></td>
<td align="center"><img src="media/reactions/shipping-git-push-deploy.webp" width="176" alt="Publica: git push, deploy…"><br><sub>Publica: <code>git push</code>, deploy…</sub></td>
<td align="center"><img src="media/reactions/directing-subagents.webp" width="176" alt="Reparte trabajo entre agentes"><br><sub>Reparte trabajo entre agentes</sub></td>
<td align="center"><img src="media/reactions/updating-the-to-do-list.webp" width="176" alt="Apunta las tareas"><br><sub>Apunta las tareas</sub></td>
</tr>
</table>

### Entre Claude y tú

<table>
<tr>
<td align="center"><img src="media/reactions/you-open-a-session.webp" width="176" alt="Abres una sesión"><br><sub>Abres una sesión</sub></td>
<td align="center"><img src="media/reactions/you-send-a-message.webp" width="176" alt="Le escribes a Claude"><br><sub>Le escribes a Claude</sub></td>
<td align="center"><img src="media/reactions/claude-needs-your-permission.webp" width="176" alt="Claude espera tu permiso"><br><sub>Claude espera tu permiso</sub></td>
<td align="center"><img src="media/reactions/claude-has-a-question.webp" width="176" alt="Claude te pregunta algo"><br><sub>Claude te pregunta algo</sub></td>
</tr>
<tr>
<td align="center"><img src="media/reactions/all-done.webp" width="176" alt="Ha terminado"><br><sub>Ha terminado</sub></td>
<td align="center"><img src="media/reactions/done-after-a-long-one.webp" width="176" alt="Ha terminado algo largo"><br><sub>Ha terminado algo largo</sub></td>
<td align="center"><img src="media/reactions/something-went-wrong.webp" width="176" alt="Algo ha salido mal"><br><sub>Algo ha salido mal</sub></td>
<td align="center"><img src="media/reactions/you-interrupted-it.webp" width="176" alt="Lo has interrumpido"><br><sub>Lo has interrumpido</sub></td>
</tr>
<tr>
<td align="center"><img src="media/reactions/the-context-is-almost-full.webp" width="176" alt="El contexto está casi lleno"><br><sub>El contexto está casi lleno</sub></td>
<td align="center"><img src="media/reactions/compacting-the-conversation.webp" width="176" alt="Compacta la conversación"><br><sub>Compacta la conversación</sub></td>
</tr>
</table>

### Con el ratón

<table>
<tr>
<td align="center"><img src="media/reactions/she-follows-the-pointer.webp" width="138" alt="Sigue el puntero con la vista"><br><sub>Sigue el puntero con la vista</sub></td>
<td align="center"><img src="media/reactions/you-pat-her-head.webp" width="138" alt="Le acaricias la cabeza"><br><sub>Le acaricias la cabeza</sub></td>
<td align="center"><img src="media/reactions/you-poke-her.webp" width="138" alt="Le das un toque"><br><sub>Le das un toque</sub></td>
<td align="center"><img src="media/reactions/you-tickle-her.webp" width="138" alt="Le haces cosquillas"><br><sub>Le haces cosquillas</sub></td>
<td align="center"><img src="media/reactions/you-poke-her-too-much.webp" width="138" alt="Le das demasiados toques"><br><sub>Le das demasiados toques</sub></td>
</tr>
</table>

### Cuando no hay nada que hacer

<table>
<tr>
<td align="center"><img src="media/reactions/having-tea.webp" width="176" alt="Toma té"><br><sub>Toma té</sub></td>
<td align="center"><img src="media/reactions/reading-a-book.webp" width="176" alt="Lee"><br><sub>Lee</sub></td>
<td align="center"><img src="media/reactions/playing-a-game.webp" width="176" alt="Juega"><br><sub>Juega</sub></td>
<td align="center"><img src="media/reactions/listening-to-music.webp" width="176" alt="Escucha música"><br><sub>Escucha música</sub></td>
</tr>
<tr>
<td align="center"><img src="media/reactions/eating-a-leek.webp" width="176" alt="Come puerro"><br><sub>Come puerro</sub></td>
<td align="center"><img src="media/reactions/doing-her-hair.webp" width="176" alt="Se peina"><br><sub>Se peina</sub></td>
<td align="center"><img src="media/reactions/stretching.webp" width="176" alt="Se estira"><br><sub>Se estira</sub></td>
<td align="center"><img src="media/reactions/yawning.webp" width="176" alt="Bosteza"><br><sub>Bosteza</sub></td>
</tr>
<tr>
<td align="center"><img src="media/reactions/falling-asleep.webp" width="176" alt="Se duerme"><br><sub>Se duerme</sub></td>
<td align="center"><img src="media/reactions/blowing-a-bubble.webp" width="176" alt="Hace una pompa"><br><sub>Hace una pompa</sub></td>
<td align="center"><img src="media/reactions/blowing-a-kiss.webp" width="176" alt="Manda un beso"><br><sub>Manda un beso</sub></td>
<td align="center"><img src="media/reactions/taking-a-selfie.webp" width="176" alt="Se hace una foto"><br><sub>Se hace una foto</sub></td>
</tr>
<tr>
<td align="center"><img src="media/reactions/knocking-on-the-glass.webp" width="176" alt="Llama al cristal"><br><sub>Llama al cristal</sub></td>
<td align="center"><img src="media/reactions/dancing-in-place.webp" width="176" alt="Baila en su sitio"><br><sub>Baila en su sitio</sub></td>
</tr>
</table>

### En días señalados

<table>
<tr>
<td align="center"><img src="media/reactions/christmas.webp" width="176" alt="Navidad"><br><sub>Navidad</sub></td>
<td align="center"><img src="media/reactions/the-twelve-grapes-of-new-years-eve.webp" width="176" alt="Las doce uvas de Nochevieja"><br><sub>Las doce uvas de Nochevieja</sub></td>
<td align="center"><img src="media/reactions/new-years-toast.webp" width="176" alt="Brindis de Año Nuevo"><br><sub>Brindis de Año Nuevo</sub></td>
<td align="center"><img src="media/reactions/her-birthday-august-31.webp" width="176" alt="Su cumpleaños, el 31 de agosto"><br><sub>Su cumpleaños, el 31 de agosto</sub></td>
</tr>
</table>

### De paseo

A pantalla completa, cuando lleva un rato sin nada que hacer, salta de su sitio y se busca algo.

<table>
<tr>
<td align="center"><img src="media/reactions/running-to-another-spot.webp" width="240" alt="Va corriendo a otro sitio"><br><sub>Va corriendo a otro sitio</sub></td>
<td align="center"><img src="media/reactions/skipping-rope.webp" width="240" alt="Salta a la comba"><br><sub>Salta a la comba</sub></td>
<td align="center"><img src="media/reactions/playing-the-guitar.webp" width="240" alt="Toca la guitarra"><br><sub>Toca la guitarra</sub></td>
</tr>
<tr>
<td align="center"><img src="media/reactions/marching-with-a-leek.webp" width="240" alt="Desfila con el puerro"><br><sub>Desfila con el puerro</sub></td>
<td align="center"><img src="media/reactions/playing-with-sparklers.webp" width="240" alt="Juega con bengalas"><br><sub>Juega con bengalas</sub></td>
<td align="center"><img src="media/reactions/snooping-with-a-magnifying-glass.webp" width="240" alt="Curiosea con la lupa"><br><sub>Curiosea con la lupa</sub></td>
</tr>
</table>

<table>
<tr>
<td width="50%">Cuando acaba, vuelve corriendo y salta dentro, o se va a casa volando con un manojo de globos.<br><br>Si mientras tanto Claude se pone a trabajar, desaparece en una nube de humo y se asoma a su sitio.</td>
<td align="center"><img src="media/reactions/flying-home-with-balloons.webp" width="130" alt="Vuelve volando con globos"><br><sub>Vuelve volando con globos</sub></td>
<td align="center"><img src="media/reactions/dropping-into-her-spot.webp" width="130" alt="Y se deja caer en su hueco"><br><sub>Y se deja caer en su hueco</sub></td>
</tr>
</table>

## Los 18 bailes

Pídeselos con `/miku baila` y el nombre o el número. A pantalla completa sale de su sitio para bailarlos.

<table>
<tr>
<td align="center"><img src="media/dances/macarena.webp" width="240" alt="Macarena"><br><sub><b>1</b> · Macarena</sub></td>
<td align="center"><img src="media/dances/charleston.webp" width="240" alt="Charlestón"><br><sub><b>2</b> · Charlestón</sub></td>
<td align="center"><img src="media/dances/chicken-dance.webp" width="240" alt="Baile del pollo"><br><sub><b>3</b> · Baile del pollo</sub></td>
</tr>
<tr>
<td align="center"><img src="media/dances/twist.webp" width="240" alt="Twist"><br><sub><b>4</b> · Twist</sub></td>
<td align="center"><img src="media/dances/egyptian-walk.webp" width="240" alt="Paso egipcio"><br><sub><b>5</b> · Paso egipcio</sub></td>
<td align="center"><img src="media/dances/39-san-kyu.webp" width="240" alt="39 (San-kyū)"><br><sub><b>6</b> · 39 (San-kyū)</sub></td>
</tr>
<tr>
<td align="center"><img src="media/dances/hand-in-hand.webp" width="240" alt="Hand in Hand"><br><sub><b>7</b> · Hand in Hand</sub></td>
<td align="center"><img src="media/dances/kawaikute-gomen.webp" width="240" alt="Kawaikute Gomen"><br><sub><b>8</b> · Kawaikute Gomen</sub></td>
<td align="center"><img src="media/dances/snow-halation.webp" width="240" alt="Snow halation"><br><sub><b>9</b> · Snow halation</sub></td>
</tr>
<tr>
<td align="center"><img src="media/dances/wavefile-arms-and-knee.webp" width="240" alt="WAVEFILE: brazos y rodilla"><br><sub><b>10</b> · WAVEFILE: brazos y rodilla</sub></td>
<td align="center"><img src="media/dances/wavefile-steps-and-a-full-turn.webp" width="240" alt="WAVEFILE: pasos y vuelta entera"><br><sub><b>11</b> · WAVEFILE: pasos y vuelta entera</sub></td>
<td align="center"><img src="media/dances/wavefile-strides-and-pointing.webp" width="240" alt="WAVEFILE: zancadas señalando"><br><sub><b>12</b> · WAVEFILE: zancadas señalando</sub></td>
</tr>
<tr>
<td align="center"><img src="media/dances/wavefile-the-liveliest.webp" width="240" alt="WAVEFILE: el más movido"><br><sub><b>13</b> · WAVEFILE: el más movido</sub></td>
<td align="center"><img src="media/dances/wavefile-calm-arms-high.webp" width="240" alt="WAVEFILE: tranquilo, brazos en alto"><br><sub><b>14</b> · WAVEFILE: tranquilo, brazos en alto</sub></td>
<td align="center"><img src="media/dances/wavefile-arms-in-the-air.webp" width="240" alt="WAVEFILE: brazos al aire"><br><sub><b>15</b> · WAVEFILE: brazos al aire</sub></td>
</tr>
<tr>
<td align="center"><img src="media/dances/wavefile-hands-to-the-face.webp" width="240" alt="WAVEFILE: manos a la cara"><br><sub><b>16</b> · WAVEFILE: manos a la cara</sub></td>
<td align="center"><img src="media/dances/wavefile-hands-together-arms-wide.webp" width="240" alt="WAVEFILE: manos juntas y brazos abiertos"><br><sub><b>17</b> · WAVEFILE: manos juntas y brazos abiertos</sub></td>
<td align="center"><img src="media/dances/wavefile-the-short-one-side-to-side.webp" width="240" alt="WAVEFILE: el corto, de lado a lado"><br><sub><b>18</b> · WAVEFILE: el corto, de lado a lado</sub></td>
</tr>
</table>

## Cómo funciona

**Está hecha de texto.** Windows Terminal sabe dibujar fuentes de colores, así que cada imagen de Miku se corta en trozos del tamaño de una letra y cada trozo distinto pasa a ser una letra de una fuente hecha para ella. Son casi 16.000 imágenes y 1,2 millones de letras. En la línea de estado ocupa 13 × 4 caracteres.

**Escucha a Claude Code.** El mod sabe qué herramienta se está usando, cuándo te necesita Claude y cuándo termina, y con eso elige el gesto. No ejecuta programas ni usa la red.

**Sus bailes son de personas.** Son capturas de movimiento o coreografías grabadas por bailarines, adaptadas a su cuerpo. El pelo, la falda y las mangas están simulados: se mueven con ella y no la atraviesan.

**A pantalla completa o no.** A pantalla completa se mueve a 30 imágenes por segundo, nota el ratón y sale de su sitio. En la vista normal se queda en la línea de estado y se mueve a 10. A pantalla completa gasta más o menos una décima parte de un núcleo del procesador en su sitio, y un tercio cuando está fuera.

En este repositorio están el mod y el instalador. Las fuentes solo están en la [descarga](../../releases/latest), porque ocupan 940 MB.

## Créditos

Este es un proyecto de fans: gratuito, sin ánimo de lucro y no oficial. No tiene relación con Crypton Future Media, SEGA, Anthropic ni Microsoft. Los modelos y los bailes son obra de otras personas: están todas en [CREDITS.md](CREDITS.md).

Hatsune Miku © Crypton Future Media, INC. www.piapro.net
