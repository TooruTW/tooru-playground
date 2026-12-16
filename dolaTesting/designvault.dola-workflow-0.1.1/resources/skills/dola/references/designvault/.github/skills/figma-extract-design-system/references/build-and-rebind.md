# Build and Rebind

## Build components

- Clone a representative source frame for each variant, convert it with `figma.createComponentFromNode`, then combine with `figma.combineAsVariants`. Cloning keeps the exact padding, radius, fonts, fills, and nested icon color overrides; rebuilding from scratch drifts.
- Single-node source (for example an icon frame): clone it, convert the clone, and size it to match its peers with `rescale`, which scales stroke weight too; `resize` does not.
- Rename key layers to one name per role in every variant (for example `label`, `icon`).
- Place the set in free space inside the components section; check existing children bounds first.
- Text property (`addComponentProperty(..., 'TEXT', ...)`): the default is shared by all variants, so use a generic default (for example `狀態`).
- Instance swap property (`INSTANCE_SWAP`): binding it resets every variant's nested instance to one shared default. Ask the user which they want:
  - per-variant default icons and no swap property (a swapped icon resets when the variant changes), or
  - one swap property (a swapped icon survives variant changes, but every variant starts with the same icon)
- Test with a temporary instance (set text, swap icon, switch variants), then remove it.

## Rebind screens

Work in small batches: one screen per `figma_execute` call when screens are large or have many nodes to replace, several screens per call when each has only a few. For each source node:

1. Record `absoluteBoundingBox`, parent, and index. Skip nodes inside other instances and list them.
2. Create an instance of the matching variant and `insertChild` it at the same index. Copy `layoutAlign`, `layoutGrow`, `constraints`; copy `x`/`y` only when the parent has no auto layout or the node is absolutely positioned. When the source is an icon at a different size from the component, `rescale` the instance and copy stroke colors from the source.
3. Set the variant first, then swap the nested icon, then set the text. With per-variant default icons, setting the variant after a swap resets the swap.
4. Apply confirmed decisions and source fixes (replace deleted main components, unify near-identical values).
5. Remove the source node and compare the new bounding box. Report any change over 0.5px with the reason.

After each batch, count remaining raw nodes in the affected screens and screenshot the affected regions (a table or row, not the whole screen, so details stay readable).
