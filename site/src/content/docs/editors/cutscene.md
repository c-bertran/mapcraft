---
title: "Cutscene"
description: "Create cutscene in a simple and professional way"
---

## Cutscene

> Create cutscenes in a simple and professional way

![](/docs/imgs/builtin/cutscene/list.png)

## Select

![](/docs/imgs/builtin/cutscene/main_select.png)

To select a cinematic, open the menu by clicking on the button at the top left of the window.

![](/docs/imgs/builtin/cutscene/menu.png)

In the drop-down list, select the cutscene you want to edit. The selected cutscene will have a grey background.

## Create

![](/docs/imgs/builtin/cutscene/create_modal.png)

To create a new cutscene, click on the button `+` at the top of the drop-down menu. This will open a modal where you just have to indicate the name you want to give it. This one will be modifiable later.

## Edit

Camera points are added to the selected cutscene.

![](/docs/imgs/builtin/cutscene/list.png)

### Add a point

`In game`

![](/docs/imgs/builtin/cutscene/add_point.png)

Hold the cursor, open the cutscene tab and click [Add]. The position of your eyes and where you look become the new point, placed one second after the last one. The software saves it at once and the game reloads to show it.

### Delete a point

`In software`

Click the delete button of its row.

### Time and transition

`In software`

Each point has a time: the number of seconds since the start of the cutscene when the camera is there. The cutscene ends at the last point.

The transition of a point shapes the move to the next one. There are 5 types [(based on Bézier curves)](https://en.wikipedia.org/wiki/Bézier_curve):

|  |  |
| --- | --- |
| linear | Constant speed `default` |
| ease | Starts slowly, accelerates sharply, then gradually slows down towards the end |
| ease-in | Starts slowly and accelerates until the end, where it stops abruptly |
| ease-out | Starts abruptly, then gradually slows down towards the end |
| ease-in-out | Starts slowly, speeds up, then slows down towards the end |

## Options

At the top of the points list:

- `on the left` the name
- `in the middle` the total time
- `on the right` the buttons:
  - edit the mcfunction run as each viewer when the cutscene starts ![](/docs/imgs/builtin/cutscene/cutscene_start.png), during it (every tick), and when it ends ![](/docs/imgs/builtin/cutscene/cutscene_end.png)
  - open the options ![](/docs/imgs/builtin/cutscene/option.png):
    - `Name` and `Description`
    - `Smooth path` the camera follows a curve through the points instead of straight lines
    - `End of the cutscene` send the player back to where it started, leave it at the last point, or teleport it to a position
  - save: the cutscene is also saved every five minutes and when you leave the page. Saving generates the files the game plays.

## Delete

Click the delete button next to the cutscene in the list.

## Playing a cutscene

Run this function as each player who watches. The list copies it when you select a cutscene.

```mcfunction
execute as @a[distance=..10] run function mapcraft:cutscene/play {id:1}
```

Players who start the same cutscene in the same tick watch the same camera. During the cutscene they are in spectator mode; at the end their game mode comes back. `function mapcraft:cutscene/stop`, run as a player, ends it for that player at once.
