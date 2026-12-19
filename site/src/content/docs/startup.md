---
title: "Startup"
description: "Start Mapcraft correctly"
---

## Manual

### Map Selection

In **Choose a world**, search by name and select your world. If it’s missing, use **Change folder** to select the Minecraft folder that contains `saves`, then click **Refresh**.

> **TODO capture** World picker with the Minecraft folder, search field and world list.

Mapcraft installs the packs when you open the world. If prompted, enter your Minecraft username to detect only your own `/mapcraft` commands, or choose **Detect all**.

### Map Option

In **Settings → General**, check the target Minecraft Java version (26.3 or 26.4). You can also change the language, colour mode and folder paths here.

### In-game configuration

Open the same world in Minecraft using the target version. If you already had the world open, run `/reload`.

To get the editor cursor, enter this command in chat with commands enabled.

```mcfunction
/function mapcraft-editor:tools/cursor
```
