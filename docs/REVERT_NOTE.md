# Revert of the last edit

I reverted commit `1f3d517` ("Keep pieces' spawn rotation fixed, speed up falling, drop landing outlines") with a new revert commit, `595cf82`. Nothing was deleted or force-pushed, so `1f3d517` is still in the history and can be restored. It was pushed to `claude/tetris-sprite-block-attacks-a85b2t`.

The game is back to the state of `ef4b491`:
- pieces can turn 90° while falling (`pieces.tumbleChancePerStep`, 6% per step),
- the fall step is 650 ms at level 1 (`pieces.baseStepMs`) and 140 ms at the fastest (`pieces.minStepMs`),
- the faint landing outlines are shown again.

The 14 tests pass after the revert.

To bring the changes back, run `git revert 595cf82`.

`docs/BUILD_REPORT.md` is also back to its earlier text, because the revert undid my "Revision 2" section there too.
