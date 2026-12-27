# Teaching this lesson

Two sessions of 45 minutes with a 10-minute break. No server, no accounts: every laptop runs everything itself.

## The links

They work once the site is published.

| Who | Link |
|---|---|
| Students, a few days before | https://fec-datacenter.github.io/SmaRTT-and-Reps-Lecture/prep/ |
| Students, a few days before | https://fec-datacenter.github.io/SmaRTT-and-Reps-Lecture/check/ (tests their laptop in 15 seconds) |
| Students, in class | https://fec-datacenter.github.io/SmaRTT-and-Reps-Lecture/class/ |
| Teachers only | https://fec-datacenter.github.io/SmaRTT-and-Reps-Lecture/teach/ |

Never show the teacher link to students. It is not secret, only unadvertised.

## The words

Say a word aloud to open its block. It also opens everything before it, so latecomers need only the current word.

| Session 1 | Word | Session 2 | Word |
|---|---|---|---|
| Join | none | Recall | pepper |
| The case | river | Two clocks | castle |
| One road, every road | candle | Four cases, one vote | orange |
| The card game (*Be REPS*) | silver | Two safety nets | winter |
| Silence | garden | Reopen the case | forest |
| Cliffhanger | rocket | Exit | button |

After two wrong tries, students can open the next block anyway. To change the words, edit `app/src/data/words.ts` and this table.

## Two looks to choose from

Add `?look=desk` or `?look=signs` to any student link to see a visual direction. Without it you get the plain one. Pick one, and the other goes.

## Before class

1. Ask students to open `/check/` and send you the result. Lend a second laptop to anyone whose result is not "ready".
2. Open `/teach/` on your own laptop. It shows the notes, the next word and a timer.
3. Ask everyone to open `/class/` while the Wi-Fi works. After that, the page no longer needs the network.

## If something fails

| What happens | What to do |
|---|---|
| A page looks stuck | Load it again. It returns to the same block |
| "The network model stopped" | Tap *Try again*. The UE simulator's numbers still show, and the lesson works with them |
| A laptop can't run it | Share a neighbour's screen. In *The case*, keep A and B on different screens |
| The Wi-Fi is down before class | Use the local copy below |
| You are late | Follow the cuts in the teacher view: *Two safety nets*, then *Silence*, then one day of *Reopen the case* |

## A copy on your own laptop

Do this once at home. It needs Node 22 and Python 3.

```bash
cd app && npm ci && npm run build
```

Then, without internet:

```bash
python3 -m http.server 8000 --directory app/dist
```

Open http://localhost:8000/teach/. Opening the files by double-click does not work.
