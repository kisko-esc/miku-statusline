<p align="right"><b>English</b> · <a href="README.es.md">Español</a></p>

<h1 align="center">Miku Status Line</h1>

<p align="center">Hatsune Miku lives in your Claude Code status line and acts out whatever Claude is doing.<br>For Windows Terminal, in English and Spanish.</p>

<p align="center"><img src="media/work-en.webp" width="840" alt="A Claude Code session. In the status line, Miku thinks while Claude thinks, looks through a magnifying glass while it reads, types while it edits, watches a flask while the tests run and celebrates at the end."></p>

<p align="center">
<a href="../../releases/latest"><b>Download</b></a> &nbsp;·&nbsp;
<a href="#install">Install</a> &nbsp;·&nbsp;
<a href="#talk-to-her">Commands</a> &nbsp;·&nbsp;
<a href="#every-reaction">Every reaction</a> &nbsp;·&nbsp;
<a href="#the-18-dances">Dances</a> &nbsp;·&nbsp;
<a href="#how-it-works">How it works</a>
</p>

When Claude thinks, she thinks. When it writes code, she types; when it runs your tests, she watches the flask; when it is done, she celebrates. If Claude needs your permission or has a question, she raises her hand. And when there is nothing to do, she has tea, reads, brushes her hair or goes for a walk around the window.

You can also play with her: pat her head, ask her for a dance, or pick her up and drop her wherever you like.

<p align="center"><img src="media/hand-en.webp" width="840" alt="Miku jumps out of the status line and dances the Macarena. The pointer picks her up by the hand, she swings, lands on the line above the prompt, dances again and is finally dropped back into her spot."></p>

Next to her, the status line keeps you up to date:

| You see | It tells you |
|---|---|
| `you@your-pc:~/my-app` | who and where you are |
| `⎇ main \| Opus 5.6 ⚡ · medium · auto` | the Git branch, the model, the effort level and the permission mode |
| `7d 23% · $0.17` | your weekly usage, if you have a subscription, and what this session has cost |
| `ctx 10% (42k/1000k)` | how full the context is |

## Install

You need Windows with [Windows Terminal](https://aka.ms/terminal), opened at least once, [Claude Code](https://claude.com/claude-code) 2.1.358 or later, and 2.8 GB of free disk space.

1. Download **[Miku.zip](../../releases/latest/download/Miku.zip)** (780 MB) and extract it: right click, *Extract All*.
2. Double-click **Install Miku** and wait until it says *Done*.
3. In Claude Code, type `/reload-plugins`.

She will be in your status line. To let her out and to use the mouse with her, switch Claude Code to full screen with `/tui fullscreen`.

If Windows says it does not recognise the file, choose *More info* and then *Run anyway*. The installer is a readable script: [`miku/instalar.ps1`](miku/instalar.ps1).

<details>
<summary><b>What the installer changes</b></summary>

- It copies Miku to `%USERPROFILE%\.claude\miku`. That is the folder Claude Code reads her from, so keep it. The one you extracted can go.
- It installs her fonts for your user only. It does not need administrator rights.
- It adds her fonts after your own in the Windows Terminal settings, and saves a copy of those settings first. Your terminal keeps its font.
- It adds the mod to Claude Code with `claude plugin`. If you already had a status line, Miku covers it.

It downloads nothing. If something is missing, it says so and leaves everything as it was.

</details>

<details>
<summary><b>Uninstall</b></summary>

Run this in PowerShell. When it finishes, you can delete the `.claude\miku` folder in your user folder.

```powershell
powershell -ExecutionPolicy Bypass -File "$HOME\.claude\miku\instalar.ps1" -Uninstall
```

</details>

<details>
<summary><b>If you can't see her</b></summary>

- **Diamonds or gaps instead of Miku:** close every Windows Terminal window and open it again. If they are still there, update Windows Terminal; this was tested with version 1.25.
- **Only the text shows up:** she needs a window of at least 60 columns by 20 rows, and she only appears in Windows Terminal. In other terminals, such as the one in VS Code, you get the information without her.
- **Nothing shows up:** update Claude Code with `claude update` and type `/reload-plugins`.

</details>

## Talk to her

| Type this | What happens |
|---|---|
| `/miku dance` | she dances. Pick one by name or number: `/miku dance macarena`, `/miku dance 5` |
| `/miku dances` | the list of dances |
| `/miku walk` | she leaves her spot and wanders around the window |
| `/miku stay` | she goes back and stays there. `/miku free` lets her go out again |
| `/miku tea`, `book`, `music`, `kiss`, `photo`, `sleep`… | she does what you ask |
| `/miku classic` | switches to the other Miku. `/miku diva` brings this one back |
| `/miku español` | she speaks Spanish. `/miku english` goes back to English |
| `/miku help` | everything she can do |

With the mouse, in full screen: move it near her and she follows it with her eyes, run it over her head to pat her, or click her to see how she takes it. When she is out, press on her and carry her around. Drop her on the line above the prompt and she stays there; drop her over her spot and she falls back in.

## Every reaction

### While Claude works

<table>
<tr>
<td align="center"><img src="media/reactions/thinking.webp" width="176" alt="Thinking"><br><sub>Thinking</sub></td>
<td align="center"><img src="media/reactions/answering-you.webp" width="176" alt="Answering you"><br><sub>Answering you</sub></td>
<td align="center"><img src="media/reactions/reading-and-searching-files.webp" width="176" alt="Reading and searching files"><br><sub>Reading and searching files</sub></td>
<td align="center"><img src="media/reactions/looking-things-up-online.webp" width="176" alt="Looking things up online"><br><sub>Looking things up online</sub></td>
</tr>
<tr>
<td align="center"><img src="media/reactions/writing-code.webp" width="176" alt="Writing code"><br><sub>Writing code</sub></td>
<td align="center"><img src="media/reactions/running-a-command.webp" width="176" alt="Running a command"><br><sub>Running a command</sub></td>
<td align="center"><img src="media/reactions/running-the-tests.webp" width="176" alt="Running the tests"><br><sub>Running the tests</sub></td>
<td align="center"><img src="media/reactions/installing-or-downloading.webp" width="176" alt="Installing or downloading"><br><sub>Installing or downloading</sub></td>
</tr>
<tr>
<td align="center"><img src="media/reactions/working-on-another-server.webp" width="176" alt="Working on another server"><br><sub>Working on another server</sub></td>
<td align="center"><img src="media/reactions/shipping-git-push-deploy.webp" width="176" alt="Shipping: git push, deploy…"><br><sub>Shipping: <code>git push</code>, deploy…</sub></td>
<td align="center"><img src="media/reactions/directing-subagents.webp" width="176" alt="Directing subagents"><br><sub>Directing subagents</sub></td>
<td align="center"><img src="media/reactions/updating-the-to-do-list.webp" width="176" alt="Updating the to-do list"><br><sub>Updating the to-do list</sub></td>
</tr>
</table>

### Between you and Claude

<table>
<tr>
<td align="center"><img src="media/reactions/you-open-a-session.webp" width="176" alt="You open a session"><br><sub>You open a session</sub></td>
<td align="center"><img src="media/reactions/you-send-a-message.webp" width="176" alt="You send a message"><br><sub>You send a message</sub></td>
<td align="center"><img src="media/reactions/claude-needs-your-permission.webp" width="176" alt="Claude needs your permission"><br><sub>Claude needs your permission</sub></td>
<td align="center"><img src="media/reactions/claude-has-a-question.webp" width="176" alt="Claude has a question"><br><sub>Claude has a question</sub></td>
</tr>
<tr>
<td align="center"><img src="media/reactions/all-done.webp" width="176" alt="All done"><br><sub>All done</sub></td>
<td align="center"><img src="media/reactions/done-after-a-long-one.webp" width="176" alt="Done, after a long one"><br><sub>Done, after a long one</sub></td>
<td align="center"><img src="media/reactions/something-went-wrong.webp" width="176" alt="Something went wrong"><br><sub>Something went wrong</sub></td>
<td align="center"><img src="media/reactions/you-interrupted-it.webp" width="176" alt="You interrupted it"><br><sub>You interrupted it</sub></td>
</tr>
<tr>
<td align="center"><img src="media/reactions/the-context-is-almost-full.webp" width="176" alt="The context is almost full"><br><sub>The context is almost full</sub></td>
<td align="center"><img src="media/reactions/compacting-the-conversation.webp" width="176" alt="Compacting the conversation"><br><sub>Compacting the conversation</sub></td>
</tr>
</table>

### With the mouse

<table>
<tr>
<td align="center"><img src="media/reactions/she-follows-the-pointer.webp" width="138" alt="She follows the pointer"><br><sub>She follows the pointer</sub></td>
<td align="center"><img src="media/reactions/you-pat-her-head.webp" width="138" alt="You pat her head"><br><sub>You pat her head</sub></td>
<td align="center"><img src="media/reactions/you-poke-her.webp" width="138" alt="You poke her"><br><sub>You poke her</sub></td>
<td align="center"><img src="media/reactions/you-tickle-her.webp" width="138" alt="You tickle her"><br><sub>You tickle her</sub></td>
<td align="center"><img src="media/reactions/you-poke-her-too-much.webp" width="138" alt="You poke her too much"><br><sub>You poke her too much</sub></td>
</tr>
</table>

### When there is nothing to do

<table>
<tr>
<td align="center"><img src="media/reactions/having-tea.webp" width="176" alt="Having tea"><br><sub>Having tea</sub></td>
<td align="center"><img src="media/reactions/reading-a-book.webp" width="176" alt="Reading a book"><br><sub>Reading a book</sub></td>
<td align="center"><img src="media/reactions/playing-a-game.webp" width="176" alt="Playing a game"><br><sub>Playing a game</sub></td>
<td align="center"><img src="media/reactions/listening-to-music.webp" width="176" alt="Listening to music"><br><sub>Listening to music</sub></td>
</tr>
<tr>
<td align="center"><img src="media/reactions/eating-a-leek.webp" width="176" alt="Eating a leek"><br><sub>Eating a leek</sub></td>
<td align="center"><img src="media/reactions/doing-her-hair.webp" width="176" alt="Doing her hair"><br><sub>Doing her hair</sub></td>
<td align="center"><img src="media/reactions/stretching.webp" width="176" alt="Stretching"><br><sub>Stretching</sub></td>
<td align="center"><img src="media/reactions/yawning.webp" width="176" alt="Yawning"><br><sub>Yawning</sub></td>
</tr>
<tr>
<td align="center"><img src="media/reactions/falling-asleep.webp" width="176" alt="Falling asleep"><br><sub>Falling asleep</sub></td>
<td align="center"><img src="media/reactions/blowing-a-bubble.webp" width="176" alt="Blowing a bubble"><br><sub>Blowing a bubble</sub></td>
<td align="center"><img src="media/reactions/blowing-a-kiss.webp" width="176" alt="Blowing a kiss"><br><sub>Blowing a kiss</sub></td>
<td align="center"><img src="media/reactions/taking-a-selfie.webp" width="176" alt="Taking a selfie"><br><sub>Taking a selfie</sub></td>
</tr>
<tr>
<td align="center"><img src="media/reactions/knocking-on-the-glass.webp" width="176" alt="Knocking on the glass"><br><sub>Knocking on the glass</sub></td>
<td align="center"><img src="media/reactions/dancing-in-place.webp" width="176" alt="Dancing in place"><br><sub>Dancing in place</sub></td>
</tr>
</table>

### On special days

<table>
<tr>
<td align="center"><img src="media/reactions/christmas.webp" width="176" alt="Christmas"><br><sub>Christmas</sub></td>
<td align="center"><img src="media/reactions/the-twelve-grapes-of-new-years-eve.webp" width="176" alt="The twelve grapes of New Year&#x27;s Eve"><br><sub>The twelve grapes of New Year's Eve</sub></td>
<td align="center"><img src="media/reactions/new-years-toast.webp" width="176" alt="New Year&#x27;s toast"><br><sub>New Year's toast</sub></td>
<td align="center"><img src="media/reactions/her-birthday-august-31.webp" width="176" alt="Her birthday, August 31"><br><sub>Her birthday, August 31</sub></td>
</tr>
</table>

### Out for a walk

In full screen, after a while with nothing to do, she jumps out of her spot and looks for something to do.

<table>
<tr>
<td align="center"><img src="media/reactions/running-to-another-spot.webp" width="240" alt="Running to another spot"><br><sub>Running to another spot</sub></td>
<td align="center"><img src="media/reactions/skipping-rope.webp" width="240" alt="Skipping rope"><br><sub>Skipping rope</sub></td>
<td align="center"><img src="media/reactions/playing-the-guitar.webp" width="240" alt="Playing the guitar"><br><sub>Playing the guitar</sub></td>
</tr>
<tr>
<td align="center"><img src="media/reactions/marching-with-a-leek.webp" width="240" alt="Marching with a leek"><br><sub>Marching with a leek</sub></td>
<td align="center"><img src="media/reactions/playing-with-sparklers.webp" width="240" alt="Playing with sparklers"><br><sub>Playing with sparklers</sub></td>
<td align="center"><img src="media/reactions/snooping-with-a-magnifying-glass.webp" width="240" alt="Snooping with a magnifying glass"><br><sub>Snooping with a magnifying glass</sub></td>
</tr>
</table>

<table>
<tr>
<td width="50%">When she is done, she runs back and jumps in, or flies home with a bunch of balloons.<br><br>If Claude gets to work in the meantime, she vanishes in a puff of smoke and pops up in her spot.</td>
<td align="center"><img src="media/reactions/flying-home-with-balloons.webp" width="130" alt="Flying home with balloons"><br><sub>Flying home with balloons</sub></td>
<td align="center"><img src="media/reactions/dropping-into-her-spot.webp" width="130" alt="And dropping into her spot"><br><sub>And dropping into her spot</sub></td>
</tr>
</table>

## The 18 dances

Ask for them with `/miku dance` and the name or the number. In full screen she steps out to dance them.

<table>
<tr>
<td align="center"><img src="media/dances/macarena.webp" width="240" alt="Macarena"><br><sub><b>1</b> · Macarena</sub></td>
<td align="center"><img src="media/dances/charleston.webp" width="240" alt="Charleston"><br><sub><b>2</b> · Charleston</sub></td>
<td align="center"><img src="media/dances/chicken-dance.webp" width="240" alt="Chicken dance"><br><sub><b>3</b> · Chicken dance</sub></td>
</tr>
<tr>
<td align="center"><img src="media/dances/twist.webp" width="240" alt="Twist"><br><sub><b>4</b> · Twist</sub></td>
<td align="center"><img src="media/dances/egyptian-walk.webp" width="240" alt="Egyptian walk"><br><sub><b>5</b> · Egyptian walk</sub></td>
<td align="center"><img src="media/dances/39-san-kyu.webp" width="240" alt="39 (San-kyū)"><br><sub><b>6</b> · 39 (San-kyū)</sub></td>
</tr>
<tr>
<td align="center"><img src="media/dances/hand-in-hand.webp" width="240" alt="Hand in Hand"><br><sub><b>7</b> · Hand in Hand</sub></td>
<td align="center"><img src="media/dances/kawaikute-gomen.webp" width="240" alt="Kawaikute Gomen"><br><sub><b>8</b> · Kawaikute Gomen</sub></td>
<td align="center"><img src="media/dances/snow-halation.webp" width="240" alt="Snow halation"><br><sub><b>9</b> · Snow halation</sub></td>
</tr>
<tr>
<td align="center"><img src="media/dances/wavefile-arms-and-knee.webp" width="240" alt="WAVEFILE: arms and knee"><br><sub><b>10</b> · WAVEFILE: arms and knee</sub></td>
<td align="center"><img src="media/dances/wavefile-steps-and-a-full-turn.webp" width="240" alt="WAVEFILE: steps and a full turn"><br><sub><b>11</b> · WAVEFILE: steps and a full turn</sub></td>
<td align="center"><img src="media/dances/wavefile-strides-and-pointing.webp" width="240" alt="WAVEFILE: strides and pointing"><br><sub><b>12</b> · WAVEFILE: strides and pointing</sub></td>
</tr>
<tr>
<td align="center"><img src="media/dances/wavefile-the-liveliest.webp" width="240" alt="WAVEFILE: the liveliest"><br><sub><b>13</b> · WAVEFILE: the liveliest</sub></td>
<td align="center"><img src="media/dances/wavefile-calm-arms-high.webp" width="240" alt="WAVEFILE: calm, arms high"><br><sub><b>14</b> · WAVEFILE: calm, arms high</sub></td>
<td align="center"><img src="media/dances/wavefile-arms-in-the-air.webp" width="240" alt="WAVEFILE: arms in the air"><br><sub><b>15</b> · WAVEFILE: arms in the air</sub></td>
</tr>
<tr>
<td align="center"><img src="media/dances/wavefile-hands-to-the-face.webp" width="240" alt="WAVEFILE: hands to the face"><br><sub><b>16</b> · WAVEFILE: hands to the face</sub></td>
<td align="center"><img src="media/dances/wavefile-hands-together-arms-wide.webp" width="240" alt="WAVEFILE: hands together, arms wide"><br><sub><b>17</b> · WAVEFILE: hands together, arms wide</sub></td>
<td align="center"><img src="media/dances/wavefile-the-short-one-side-to-side.webp" width="240" alt="WAVEFILE: the short one, side to side"><br><sub><b>18</b> · WAVEFILE: the short one, side to side</sub></td>
</tr>
</table>

## How it works

**She is made of text.** Windows Terminal can draw colour fonts, so every picture of Miku is cut into character-sized pieces and each different piece becomes a character in a font made for her. There are almost 16,000 pictures and 1.2 million characters. In the status line she takes up 13 × 4 characters.

**She listens to Claude Code.** The mod is told which tool is running, when Claude needs you and when it finishes, and picks the gesture. It launches no programs and does not use the network.

**Her dances come from people.** They are motion capture or choreographies recorded by dancers, fitted to her body. Her hair, skirt and sleeves are simulated, so they move with her instead of going through her.

**Full screen or not.** In full screen she moves at 30 pictures per second, notices the mouse and goes out. In the normal view she stays in the status line and moves at 10. In full screen, she takes about a tenth of one processor core in her spot and about a third while she is out.

This repository has the mod and the installer. The fonts are only in the [release](../../releases/latest), because they take up 940 MB. The comments in the code are in Spanish.

## Credits

This is a free, non-commercial and unofficial fan project. It is not affiliated with Crypton Future Media, SEGA, Anthropic or Microsoft. The models and the dances are the work of other people: they are all in [CREDITS.md](CREDITS.md).

Hatsune Miku © Crypton Future Media, INC. www.piapro.net
